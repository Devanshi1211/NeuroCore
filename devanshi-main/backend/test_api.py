import os
import tempfile

_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

import main
from auth import get_current_user, require_consent
from database import Base, SessionLocal, engine
from schemas import (
    ChangePasswordRequest,
    CoachQuestionRequest,
    CognitiveAssessmentItemInput,
    CognitiveAssessmentSubmit,
    DeleteAccountRequest,
    GameSessionCreate,
    IQStartRequest,
    UserLogin,
    UserProfileUpdate,
    UserRegister,
)


def run_tests():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Health check
        assert main.health_check()["status"] == "ok"
        print("1. Health check OK", flush=True)

        # 2. Register & Login + JWT verification
        reg = main.register(
            UserRegister(
                email="tester@neurotrace.ai",
                username="tester01",
                password="securepassword123",
                full_name="Test User",
                age_group="Adult (18-64)",
                consent_given=False,
            ),
            db=db,
        )
        assert reg.access_token
        # Login with case-insensitive username AND email
        login_res = main.login(
            UserLogin(username_or_email="TESTER01", password="securepassword123"),
            db=db,
        )
        login_email_res = main.login(
            UserLogin(username_or_email="Tester@NeuroTrace.ai", password="securepassword123"),
            db=db,
        )
        assert login_email_res.user.username == "tester01"

        # Missing account returns 404, wrong password returns 401
        missing_404 = False
        try:
            main.login(UserLogin(username_or_email="nonexistent_user", password="any"), db=db)
        except HTTPException as exc:
            missing_404 = exc.status_code == 404 and "Account not found" in exc.detail
        assert missing_404, "Expected 404 Account not found for missing account"

        wrong_401 = False
        try:
            main.login(UserLogin(username_or_email="tester01", password="wrong"), db=db)
        except HTTPException as exc:
            wrong_401 = exc.status_code == 401 and "Incorrect email/username or password" in exc.detail
        assert wrong_401, "Expected 401 for wrong password"

        creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=login_res.access_token)
        user = get_current_user(credentials=creds, db=db)
        assert user.username == "tester01"
        print("2. Register, Login & JWT auth OK", flush=True)

        # 3. Consent enforcement (403 when consent_given=False)
        blocked = False
        try:
            require_consent(user)
        except HTTPException as exc:
            blocked = exc.status_code == 403
        assert blocked, "Expected 403 when consent is not granted"
        print("3. Consent enforcement (403) OK", flush=True)

        # 4. Grant consent via profile update
        main.update_profile(UserProfileUpdate(consent_given=True), user=user, db=db)
        user = require_consent(user)
        assert user.consent_given is True
        print("4. Consent update OK", flush=True)

        # 5. IQ Assessment safeguards + classification bands
        iq_status = main.get_iq_status(user=user, db=db)
        assert iq_status["available"] is False
        assert iq_status["status_label"] == "Official IQ Score: Not Available"
        assert iq_status["iq_score_display"] == "Official IQ Score: Not Available"
        assert iq_status["latest_result"] is None
        assert main._classify_iq_score(65) == "Very Low"
        assert main._classify_iq_score(75) == "Low"
        assert main._classify_iq_score(85) == "Below Average"
        assert main._classify_iq_score(100) == "Average"
        assert main._classify_iq_score(115) == "Above Average"
        assert main._classify_iq_score(125) == "High"
        assert main._classify_iq_score(135) == "Very High"
        iq_start = main.start_iq_assessment(
            IQStartRequest(age_group="Adult (18-64)", assessment_code="WAIS-IV-ADULT-AUTH"),
            user=user,
            db=db,
        )
        assert iq_start["started"] is False
        assert iq_start["status_label"] == "Official IQ Assessment Not Available"
        print("5. IQ Assessment safeguards OK", flush=True)

        # 6. Submit 6 real game sessions across domains
        samples = [
            ("memory-matrix", "Easy", 82.0, 82.0, 920.0, 4, 1, 11000, 86.0),
            ("stroop-test", "Easy", 90.0, 90.0, 680.0, 9, 1, 14000, 91.0),
            ("reaction-speed", "Medium", 78.0, 100.0, 290.0, 7, 0, 15000, 89.0),
            ("pattern-detective", "Medium", 75.0, 75.0, 1450.0, 6, 2, 18000, 82.0),
            ("working-memory", "Easy", 88.0, 88.0, 810.0, 7, 1, 16000, 87.0),
            ("number-challenge", "Hard", 92.0, 92.0, 1100.0, 11, 1, 20000, 90.0),
        ]
        for slug, diff, score, acc, rt, corr, inc, comp, cons in samples:
            res = main.create_game_session(
                GameSessionCreate(
                    game_slug=slug,
                    difficulty=diff,
                    score=score,
                    accuracy=acc,
                    avg_response_time_ms=rt,
                    correct_count=corr,
                    incorrect_count=inc,
                    completion_time_ms=comp,
                    consistency_score=cons,
                    client_session_key=f"dedup-{slug}",
                ),
                user=user,
                db=db,
            )
            assert res["session"]["game_slug"] == slug
            assert res["xp_earned"] > 0
            assert "+00:00" in res["session"]["played_at"] or res["session"]["played_at"].endswith("Z")

        # 6b. Duplicate game submission must not award duplicate XP or create duplicate row
        dup_res = main.create_game_session(
            GameSessionCreate(
                game_slug="memory-matrix",
                difficulty="Easy",
                score=82.0,
                accuracy=82.0,
                avg_response_time_ms=920.0,
                correct_count=4,
                incorrect_count=1,
                completion_time_ms=11000,
                consistency_score=86.0,
                client_session_key="dedup-memory-matrix",
            ),
            user=user,
            db=db,
        )
        assert dup_res.get("duplicate") is True
        assert dup_res["xp_earned"] == 0

        # 6c. Progress summary (XP, level, streak, achievements, daily challenges)
        prog = main.get_progress_summary(user=user, db=db)
        assert prog["games_played"] == 6
        assert prog["total_xp"] > 0
        assert prog["streak_days"] >= 1
        assert prog["level"] >= 1
        unlocked_keys = {a["badge_key"] for a in prog["achievements"] if a["unlocked"]}
        assert "first-game" in unlocked_keys
        assert "memory-explorer" in unlocked_keys
        assert "pattern-finder" in unlocked_keys
        print("6. Brain Games sessions, XP, Streaks, Achievements & Dedup OK", flush=True)

        # 7. Analysis Summary (ML + Deep Learning ANN + Combined Report)
        summary = main.get_analysis_summary(user=user, db=db)
        assert summary["total_games_completed"] == 6
        assert summary["ml_analysis"]["status"] == "ready"
        assert summary["ml_analysis"]["is_experimental"] is True
        assert summary["deep_learning"]["status"] == "evaluated"
        assert summary["deep_learning"]["is_experimental"] is True
        assert summary["iq_assessment"]["available"] is False
        print("7. Analysis Summary (ML + ANN + Combined) OK", flush=True)

        # 8. Save Combined Report
        saved = main.save_combined_report(user=user, db=db)
        assert saved["saved"] is True
        print("8. Save Combined Report OK", flush=True)

        # 9. AI Brain Coach
        coach_iq = main.coach_ask(CoachQuestionRequest(question="What is my IQ score?"), user=user, db=db)
        assert "Official IQ Assessment Not Available" in coach_iq["answer"]
        coach_med = main.coach_ask(CoachQuestionRequest(question="Can you diagnose ADHD?"), user=user, db=db)
        assert "does not provide medical diagnoses" in coach_med["answer"]
        print("9. AI Brain Coach safeguards OK", flush=True)

        # 10. Dashboard Summary
        dash = main.dashboard_summary(user=user, db=db)
        assert dash["total_games_completed"] == 6
        print("10. Dashboard Summary OK", flush=True)

        # 10b. Structured 8-Domain Cognitive Assessment (Minor Parental Consent + Scoring + History)
        minor_blocked = False
        try:
            main.submit_cognitive_assessment(
                CognitiveAssessmentSubmit(
                    age=14,
                    age_group="Adolescent (13-17)",
                    parental_consent_given=False,
                    total_time_ms=60000,
                    items=[
                        CognitiveAssessmentItemInput(
                            question_id="q1",
                            domain="Logical Reasoning",
                            difficulty="Medium",
                            question_type="multiple_choice",
                            user_answer="A",
                            expected_answer="A",
                            response_time_ms=4200,
                        )
                    ],
                ),
                user=user,
                db=db,
            )
        except HTTPException as exc:
            minor_blocked = exc.status_code == 403
        assert minor_blocked, "Expected 403 for minor without parental consent"

        cog_items = [
            ("Logical Reasoning", "Medium", "multiple_choice", "A", "A", False, 5000),
            ("Abstract Reasoning", "Medium", "visual_svg", "B", "B", False, 6500),
            ("Pattern Recognition", "Medium", "multiple_choice", "37", "37", False, 4800),
            ("Verbal Reasoning", "Medium", "multiple_choice", "Wrong", "Construction", False, 5200),
            ("Numerical Reasoning", "Hard", "multiple_choice", "78", "78", False, 7100),
            ("Spatial Reasoning", "Medium", "spatial_svg", "Option A", "Option A", False, 8300),
            ("Working Memory", "Medium", "memory_recall", "2 9 M 3 K 7", "2 9 M 3 K 7", False, 4100),
            ("Processing Speed", "Hard", "speed_match", "", "6", True, 0),
        ]
        payload_items = [
            CognitiveAssessmentItemInput(
                question_id=f"test-{idx}",
                domain=dom,
                difficulty=diff,
                question_type=qtype,
                user_answer=uans,
                expected_answer=eans,
                is_unanswered=unans,
                response_time_ms=rt,
            )
            for idx, (dom, diff, qtype, uans, eans, unans, rt) in enumerate(cog_items)
        ]
        cog_rep = main.submit_cognitive_assessment(
            CognitiveAssessmentSubmit(
                age=28,
                age_group="Adult (18-64)",
                parental_consent_given=False,
                client_session_key="assess-dedup-1",
                total_time_ms=41000,
                items=payload_items,
            ),
            user=user,
            db=db,
        )
        assert cog_rep["summary"]["total_questions"] == 8
        assert cog_rep["summary"]["correct_answers"] == 6
        assert cog_rep["summary"]["incorrect_answers"] == 1
        assert cog_rep["summary"]["unanswered_questions"] == 1
        assert len(cog_rep["domain_scores"]) == 8
        assert cog_rep["iq_status"]["status_label"] == "Official IQ Score: Not Available"

        # Duplicate assessment submission returns existing record cleanly
        cog_dup = main.submit_cognitive_assessment(
            CognitiveAssessmentSubmit(
                age=28,
                age_group="Adult (18-64)",
                parental_consent_given=False,
                client_session_key="assess-dedup-1",
                total_time_ms=41000,
                items=payload_items,
            ),
            user=user,
            db=db,
        )
        assert cog_dup.get("duplicate") is True

        cog_hist = main.list_cognitive_assessment_history(user=user, db=db)
        assert len(cog_hist["assessments"]) == 1

        val_status = main.get_cognitive_assessment_validation_status(db=db)
        assert val_status["is_scientifically_validated"] is False
        assert len(val_status["stages"]) == 8
        assert val_status["pilot_sessions_recorded"] == 1
        assert len(val_status["item_statistics"]) == 8
        print("10b. 8-Domain Cognitive Assessment, Validation Pipeline & Parental Consent OK", flush=True)

        # 11. Export, Privacy Isolation & Profile Security
        reg_user_dump = reg.user.model_dump()
        assert "id" not in reg_user_dump, "UserOut must not expose internal database id"
        assert "hashed_password" not in reg_user_dump

        exported = main.export_personal_data(user=user, db=db)
        assert len(exported["game_sessions"]) == 6
        assert "id" not in exported["user"]
        assert all("id" not in s for s in exported["game_sessions"])
        assert all("id" not in a for a in exported["cognitive_assessments"])

        # Update username, full name, and avatar
        sample_avatar = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        updated_user = main.update_profile(
            UserProfileUpdate(full_name="Updated Tester", username="tester_updated", avatar_url=sample_avatar),
            user=user,
            db=db,
        )
        assert updated_user.username == "tester_updated"
        assert updated_user.full_name == "Updated Tester"
        assert updated_user.avatar_url == sample_avatar

        # Change password & verify old JWT is invalidated
        wrong_pw_blocked = False
        try:
            main.change_password(
                ChangePasswordRequest(current_password="wrongpassword", new_password="newsecurepassword456"),
                user=user,
                db=db,
            )
        except HTTPException as exc:
            wrong_pw_blocked = exc.status_code == 400
        assert wrong_pw_blocked, "Wrong current password must be rejected"

        pw_res = main.change_password(
            ChangePasswordRequest(current_password="securepassword123", new_password="newsecurepassword456"),
            user=user,
            db=db,
        )
        old_token_revoked = False
        try:
            get_current_user(credentials=creds, db=db)
        except HTTPException as exc:
            old_token_revoked = exc.status_code == 401
        assert old_token_revoked, "Old JWT must be invalidated after password change"
        new_creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=pw_res.access_token)
        user = get_current_user(credentials=new_creds, db=db)

        # Two-user isolation check & username collision guard
        reg2 = main.register(
            UserRegister(
                email="second@neurotrace.ai",
                username="seconduser",
                password="anotherpassword123",
                full_name="Second User",
                age_group="Adult (18-64)",
                consent_given=True,
            ),
            db=db,
        )
        user2 = get_current_user(
            credentials=HTTPAuthorizationCredentials(scheme="Bearer", credentials=reg2.access_token),
            db=db,
        )
        dup_username_blocked = False
        try:
            main.update_profile(UserProfileUpdate(username="tester_updated"), user=user2, db=db)
        except HTTPException as exc:
            dup_username_blocked = exc.status_code == 400
        assert dup_username_blocked, "Duplicate username across users must be rejected"

        user2_sessions = main.list_game_sessions(user=user2, db=db)
        user2_prog = main.get_progress_summary(user=user2, db=db)
        user2_export = main.export_personal_data(user=user2, db=db)
        assert len(user2_sessions["sessions"]) == 0
        assert user2_prog["games_played"] == 0
        assert user2_prog["total_xp"] == 0
        assert len(user2_export["game_sessions"]) == 0
        assert user2_export["user"]["email"] == "second@neurotrace.ai"

        # Logout revokes active token for user2
        main.logout_session(user=user2, db=db)
        logout_revoked = False
        try:
            get_current_user(
                credentials=HTTPAuthorizationCredentials(scheme="Bearer", credentials=reg2.access_token),
                db=db,
            )
        except HTTPException as exc:
            logout_revoked = exc.status_code == 401
        assert logout_revoked, "Logout must revoke the user's JWT"

        # Delete verification blocks invalid password, succeeds on valid DELETE + password
        bad_del_blocked = False
        try:
            main.delete_personal_data_verified(
                DeleteAccountRequest(confirm_text="DELETE", password="wrongpassword"),
                user=user,
                db=db,
            )
        except HTTPException as exc:
            bad_del_blocked = exc.status_code == 401
        assert bad_del_blocked

        deleted = main.delete_personal_data_verified(
            DeleteAccountRequest(confirm_text="DELETE", password="newsecurepassword456"),
            user=user,
            db=db,
        )
        assert deleted["deleted"] is True
        print("11. Profile Export, Password Change, Isolation, Logout & Verified Delete OK", flush=True)

        print("ALL BACKEND TESTS PASSED!")
    finally:
        db.close()
        engine.dispose()
        if os.path.exists(_tmp_db.name):
            try:
                os.remove(_tmp_db.name)
            except OSError:
                pass


if __name__ == "__main__":
    run_tests()
