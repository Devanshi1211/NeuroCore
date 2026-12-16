import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHero from '../components/PageHero/PageHero';
import Container from '../components/Container/Container';
import Footer from '../components/Footer/Footer';
import { useAuth } from '../context/AuthContext';
import { apiRequest, getStoredToken } from '../services/api';
import { GAME_CATALOG, clearLocalCognitiveData, getLocalSessions } from '../services/cognitiveService';
import { getLocalCognitiveAssessments } from '../services/cognitiveAssessmentEngine';
import { fetchProgressSummary } from '../services/gamificationService';
import './Profile.css';

const AGE_GROUPS = [
  { value: 'Child (6-12)', label: 'Children: 6–12' },
  { value: 'Adolescent (13-17)', label: 'Teenagers: 13–17' },
  { value: 'Adult (18-64)', label: 'Adults: 18–64' },
  { value: 'Older Adult (65+)', label: 'Older Adults: 65+' },
];

function formatGameName(slug) {
  return (
    GAME_CATALOG.find((g) => g.slug === slug)?.name ||
    String(slug || '')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

function formatDateShort(iso) {
  if (!iso) return 'Current session';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getInitials(name, username) {
  const src = (name || username || 'U').trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

function resizeImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      reject(new Error('Please choose a JPG, PNG, or WebP image.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxDim = 220;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function Profile() {
  const navigate = useNavigate();
  const {
    user,
    backendOnline,
    login,
    register,
    logout,
    changePassword,
    deleteAccount,
    updateProfile,
  } = useAuth();

  const isAuthenticated = !user.is_local_only && Boolean(getStoredToken());

  // Guest authentication form
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({
    email: '',
    username: '',
    password: '',
    full_name: '',
    age_group: 'Adult (18-64)',
    consent_given: true,
  });
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authFeedback, setAuthFeedback] = useState({ text: '', isError: false });

  // Inline Edit Profile drawer (Full name, Username, Picture)
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({
    full_name: user.full_name || '',
    username: user.username || '',
    avatar_url: user.avatar_url || '',
    age_group: user.age_group || 'Adult (18-64)',
  });
  const [profileFeedback, setProfileFeedback] = useState({ text: '', isError: false });
  const [savingProfile, setSavingProfile] = useState(false);

  // Account Settings active accordion: 'details' | 'password' | 'privacy' | null
  const [activeSetting, setActiveSetting] = useState(null);

  // Change Password form (never prefilled)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordFeedback, setPasswordFeedback] = useState({ text: '', isError: false });
  const [savingPassword, setSavingPassword] = useState(false);

  // Privacy Settings
  const [draftConsent, setDraftConsent] = useState(Boolean(user.consent_given));
  const [draftPrivacyPrefs, setDraftPrivacyPrefs] = useState({
    store_game_history: user.privacy_settings?.store_game_history ?? true,
    allow_ml_analysis: user.privacy_settings?.allow_ml_analysis ?? true,
    allow_ai_coach: user.privacy_settings?.allow_ai_coach ?? true,
  });
  const [privacySaveFeedback, setPrivacySaveFeedback] = useState({ text: '', isError: false });
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  // Brain Progress & Game History
  const [sessions, setSessions] = useState([]);
  const [progress, setProgress] = useState(null);
  const [showAllGames, setShowAllGames] = useState(false);

  // Privacy & Data Controls
  const [showInlineConsent, setShowInlineConsent] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [dataFeedback, setDataFeedback] = useState({ text: '', isError: false });
  const [deletingData, setDeletingData] = useState(false);

  useEffect(() => {
    setProfileDraft({
      full_name: user.full_name || '',
      username: user.username || '',
      avatar_url: user.avatar_url || '',
      age_group: user.age_group || 'Adult (18-64)',
    });
    setDraftConsent(Boolean(user.consent_given));
    setDraftPrivacyPrefs({
      store_game_history: user.privacy_settings?.store_game_history ?? true,
      allow_ml_analysis: user.privacy_settings?.allow_ml_analysis ?? true,
      allow_ai_coach: user.privacy_settings?.allow_ai_coach ?? true,
    });
  }, [user]);

  const loadAccountActivity = useCallback(async () => {
    const localSessions = getLocalSessions();
    if (isAuthenticated && backendOnline) {
      try {
        const res = await apiRequest('/api/games/sessions');
        const list = res.sessions || [];
        setSessions(list);
        const prog = await fetchProgressSummary({
          isAuthenticated: true,
          backendOnline: true,
          localSessions: list,
        });
        setProgress(prog);
        return;
      } catch {
        // fallback below if connection drops
      }
    }
    setSessions(localSessions);
    const prog = await fetchProgressSummary({
      isAuthenticated: false,
      backendOnline: false,
      localSessions,
    });
    setProgress(prog);
  }, [isAuthenticated, backendOnline]);

  useEffect(() => {
    loadAccountActivity();
  }, [loadAccountActivity]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthFeedback({ text: '', isError: false });

    const cleanUsername = authForm.username.trim();
    const cleanEmail = authForm.email.trim();
    const cleanName = authForm.full_name.trim();

    if (authMode === 'login') {
      if (!cleanUsername || !authForm.password) {
        setAuthFeedback({ text: 'Please enter all required details.', isError: true });
        return;
      }
    } else {
      if (!cleanName || !cleanEmail || !cleanUsername || !authForm.password || !authForm.age_group) {
        setAuthFeedback({ text: 'Please enter all required details.', isError: true });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setAuthFeedback({ text: 'Please enter a valid email address.', isError: true });
        return;
      }
      if (cleanUsername.length < 3) {
        setAuthFeedback({ text: 'Username must be at least 3 characters.', isError: true });
        return;
      }
      if (authForm.password.length < 6) {
        setAuthFeedback({ text: 'Password must be at least 6 characters.', isError: true });
        return;
      }
    }

    setAuthSubmitting(true);
    try {
      if (authMode === 'login') {
        await login(cleanUsername, authForm.password);
        setAuthForm((prev) => ({ ...prev, password: '' }));
        setAuthFeedback({ text: 'Welcome back!', isError: false });
        setTimeout(() => navigate('/dashboard'), 450);
      } else {
        await register({
          full_name: cleanName,
          email: cleanEmail,
          username: cleanUsername,
          password: authForm.password,
          age_group: authForm.age_group,
          consent_given: Boolean(authForm.consent_given),
        });
        setAuthForm((prev) => ({ ...prev, password: '' }));
        setAuthFeedback({ text: 'Registration successful!', isError: false });
      }
    } catch (err) {
      setAuthFeedback({ text: err.message || 'Unable to connect. Please try again.', isError: true });
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileFeedback({ text: '', isError: false });
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setProfileDraft((prev) => ({ ...prev, avatar_url: dataUrl }));
    } catch (err) {
      setProfileFeedback({ text: err.message || 'Could not load image.', isError: true });
    }
  };

  const handleSaveProfileDetails = async (e) => {
    e.preventDefault();
    setProfileFeedback({ text: '', isError: false });
    setSavingProfile(true);
    try {
      await updateProfile({
        full_name: profileDraft.full_name,
        username: profileDraft.username,
        avatar_url: profileDraft.avatar_url,
        age_group: profileDraft.age_group,
      });
      setProfileFeedback({ text: 'Your profile has been updated.', isError: false });
      setEditingProfile(false);
    } catch (err) {
      setProfileFeedback({ text: err.message || 'Could not update profile.', isError: true });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordFeedback({ text: '', isError: false });
    if (passwordForm.newPassword.length < 6) {
      setPasswordFeedback({ text: 'New password must be at least 6 characters long.', isError: true });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordFeedback({ text: 'New passwords do not match.', isError: true });
      return;
    }
    setSavingPassword(true);
    try {
      await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordFeedback({ text: 'Password updated successfully.', isError: false });
    } catch (err) {
      setPasswordFeedback({ text: err.message || 'Could not update password.', isError: true });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSavePrivacySettings = async (e) => {
    if (e) e.preventDefault();
    setPrivacySaveFeedback({ text: '', isError: false });
    setSavingPrivacy(true);
    try {
      await updateProfile({
        consent_given: draftConsent,
        privacy_settings: draftPrivacyPrefs,
      });
      setPrivacySaveFeedback({ text: 'Privacy preferences saved.', isError: false });
    } catch (err) {
      setPrivacySaveFeedback({ text: err.message || 'Could not save privacy settings.', isError: true });
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleDownloadMyData = async () => {
    setDataFeedback({ text: '', isError: false });
    try {
      let exportPayload;
      if (isAuthenticated && backendOnline) {
        exportPayload = await apiRequest('/api/profile/export');
      } else {
        exportPayload = {
          user: {
            username: user.username,
            full_name: user.full_name,
            age_group: user.age_group,
            consent_given: user.consent_given,
          },
          game_sessions: getLocalSessions().map((s) => ({
            game: formatGameName(s.game_slug),
            difficulty: s.difficulty,
            score: s.score,
            accuracy: s.accuracy,
            played_at: s.played_at,
          })),
          cognitive_assessments: getLocalCognitiveAssessments(),
        };
      }
      const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `neurotrace-my-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setDataFeedback({ text: 'Your personal data download has started.', isError: false });
    } catch (err) {
      setDataFeedback({ text: err.message || 'Unable to download your data right now.', isError: true });
    }
  };

  const handleConfirmDelete = async (e) => {
    e.preventDefault();
    setDataFeedback({ text: '', isError: false });
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setDataFeedback({ text: 'Please type DELETE to confirm permanent deletion.', isError: true });
      return;
    }
    if (isAuthenticated && !deletePassword) {
      setDataFeedback({ text: 'Please enter your current password to verify deletion.', isError: true });
      return;
    }
    setDeletingData(true);
    try {
      await deleteAccount({
        confirm_text: deleteConfirmText.trim(),
        password: deletePassword || undefined,
      });
      clearLocalCognitiveData();
      setSessions([]);
      setShowDeleteConfirm(false);
      setDeleteConfirmText('');
      setDeletePassword('');
      await loadAccountActivity();
      setDataFeedback({ text: 'Your personal data has been permanently deleted.', isError: false });
    } catch (err) {
      setDataFeedback({ text: err.message || 'Could not delete your data.', isError: true });
    } finally {
      setDeletingData(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/');
  };

  const displayName = user.full_name || user.username || 'Guest Explorer';
  const displayHandle = `@${user.username || 'guest'}`;
  const visibleSessions = showAllGames ? sessions : sessions.slice(0, 3);

  const totalXp = progress?.total_xp ?? 0;
  const currentLevel = progress?.level ?? 1;
  const levelTitle = progress?.level_title ?? 'Beginner';
  const gamesPlayed = progress?.games_played ?? sessions.length;
  const streakDays = progress?.streak_days ?? 0;

  return (
    <div className="report-page profile-page">
      <PageHero
        title="My Profile"
        subtitle="Manage your account and track your progress."
        color="#ec4899"
      />

      <section className="report-content-section">
        <Container>
          <div className="profile-stack">
            {/* 1. MY PROFILE */}
            <div className="report-card-glow active">
              <div className="rep-card">
                <div className="profile-hero-top">
                  <div className="profile-identity">
                    <div className="profile-avatar">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt={displayName} />
                      ) : (
                        <span>{getInitials(user.full_name, user.username)}</span>
                      )}
                    </div>
                    <div className="profile-name-block">
                      <h2 className="profile-full-name">{displayName}</h2>
                      <div className="profile-username-row">
                        <span className="profile-handle">{displayHandle}</span>
                        <span className={`profile-status-pill ${isAuthenticated ? '' : 'guest'}`}>
                          {isAuthenticated ? 'Signed In' : 'Guest Account'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary profile-btn-inline"
                    onClick={() => {
                      setEditingProfile((prev) => !prev);
                      setProfileFeedback({ text: '', isError: false });
                    }}
                  >
                    {editingProfile ? 'Close Editor' : 'Edit Profile'}
                  </button>
                </div>

                <div className="profile-meta-grid">
                  <div className="profile-meta-item">
                    <span className="profile-meta-label">Email Address</span>
                    <span className="profile-meta-value">
                      {isAuthenticated ? user.email : 'Not registered (Guest Account)'}
                    </span>
                  </div>
                  <div className="profile-meta-item">
                    <span className="profile-meta-label">Account Created</span>
                    <span className="profile-meta-value">
                      {isAuthenticated ? formatDateShort(user.created_at) : 'Current browser session'}
                    </span>
                  </div>
                </div>

                {editingProfile && (
                  <form className="profile-edit-panel profile-form-grid" onSubmit={handleSaveProfileDetails}>
                    <div className="profile-avatar-upload">
                      <label className="btn btn-secondary profile-btn-inline" style={{ cursor: 'pointer' }}>
                        Upload Photo
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: 'none' }}
                          onChange={handleAvatarUpload}
                        />
                      </label>
                      {profileDraft.avatar_url && (
                        <button
                          type="button"
                          className="btn btn-secondary profile-btn-inline"
                          onClick={() => setProfileDraft((prev) => ({ ...prev, avatar_url: '' }))}
                        >
                          Remove Photo
                        </button>
                      )}
                      {profileDraft.avatar_url && (
                        <span style={{ fontSize: '0.86rem', color: '#94a3b8' }}>Photo ready to save</span>
                      )}
                    </div>

                    <div className="profile-form-two">
                      <div>
                        <label className="profile-field-label" htmlFor="edit-full-name">Full Name</label>
                        <input
                          id="edit-full-name"
                          type="text"
                          value={profileDraft.full_name}
                          onChange={(e) => setProfileDraft({ ...profileDraft, full_name: e.target.value })}
                          placeholder="Your full name"
                          className="profile-input"
                        />
                      </div>
                      <div>
                        <label className="profile-field-label" htmlFor="edit-username">Username</label>
                        <input
                          id="edit-username"
                          type="text"
                          required
                          minLength={3}
                          value={profileDraft.username}
                          onChange={(e) => setProfileDraft({ ...profileDraft, username: e.target.value })}
                          placeholder="username"
                          className="profile-input"
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap' }}>
                      <button type="submit" className="cta-button profile-btn-inline" disabled={savingProfile}>
                        {savingProfile ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary profile-btn-inline"
                        onClick={() => setEditingProfile(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}

                {profileFeedback.text && (
                  <p className={`profile-feedback ${profileFeedback.isError ? 'error' : ''}`}>
                    {profileFeedback.text}
                  </p>
                )}

                {isAuthenticated && authFeedback.text && !authFeedback.isError && (
                  <p className="profile-feedback">{authFeedback.text}</p>
                )}

                {!isAuthenticated && (
                  <div className="profile-edit-panel">
                    <p className="profile-body-text" style={{ marginBottom: '1rem' }}>
                      Sign in or create an account to save your profile, XP, and game history permanently.
                    </p>

                    <div className="difficulty-pills" style={{ marginBottom: '1.25rem' }}>
                      <button
                        type="button"
                        className={`diff-pill ${authMode === 'login' ? 'active' : ''}`}
                        onClick={() => {
                          setAuthMode('login');
                          setAuthFeedback({ text: '', isError: false });
                        }}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        className={`diff-pill ${authMode === 'register' ? 'active' : ''}`}
                        onClick={() => {
                          setAuthMode('register');
                          setAuthFeedback({ text: '', isError: false });
                        }}
                      >
                        Create Account
                      </button>
                    </div>

                    <form onSubmit={handleAuthSubmit} className="profile-form-grid">
                      {authMode === 'register' && (
                        <div className="profile-form-two">
                          <div>
                            <label className="profile-field-label" htmlFor="guest-full-name">Full Name</label>
                            <input
                              id="guest-full-name"
                              type="text"
                              required
                              placeholder="Enter your name"
                              value={authForm.full_name}
                              onChange={(e) => setAuthForm({ ...authForm, full_name: e.target.value })}
                              className="profile-input"
                            />
                          </div>
                          <div>
                            <label className="profile-field-label" htmlFor="guest-email">Email Address</label>
                            <input
                              id="guest-email"
                              type="email"
                              required
                              placeholder="you@example.com"
                              value={authForm.email}
                              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                              className="profile-input"
                            />
                          </div>
                        </div>
                      )}

                      <div className="profile-form-two">
                        <div>
                          <label className="profile-field-label" htmlFor="guest-username">
                            {authMode === 'login' ? 'Email or Username' : 'Username'}
                          </label>
                          <input
                            id="guest-username"
                            type="text"
                            required
                            placeholder={authMode === 'login' ? 'Enter email or username' : 'Choose a username'}
                            value={authForm.username}
                            onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                            className="profile-input"
                          />
                        </div>
                        <div>
                          <label className="profile-field-label" htmlFor="guest-password">Password</label>
                          <input
                            id="guest-password"
                            type="password"
                            required
                            minLength={authMode === 'register' ? 6 : undefined}
                            placeholder={authMode === 'login' ? 'Enter your password' : 'At least 6 characters'}
                            value={authForm.password}
                            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                            className="profile-input"
                          />
                        </div>
                      </div>

                      {authMode === 'register' && (
                        <>
                          <div>
                            <label className="profile-field-label" htmlFor="guest-age-group">Age Group</label>
                            <select
                              id="guest-age-group"
                              value={authForm.age_group}
                              onChange={(e) => setAuthForm({ ...authForm, age_group: e.target.value })}
                              className="profile-input"
                            >
                              {AGE_GROUPS.map((ag) => (
                                <option key={ag.value} value={ag.value} style={{ background: '#0a0a12' }}>
                                  {ag.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <label className="profile-consent-row">
                            <input
                              type="checkbox"
                              checked={authForm.consent_given}
                              onChange={(e) => setAuthForm({ ...authForm, consent_given: e.target.checked })}
                            />
                            <span>Save my profile, game history, and transfer my guest progress.</span>
                          </label>
                        </>
                      )}

                      <div>
                        <button type="submit" className="cta-button profile-btn-inline" disabled={authSubmitting}>
                          {authSubmitting
                            ? authMode === 'login'
                              ? 'Signing In...'
                              : 'Creating Account...'
                            : authMode === 'login'
                            ? 'Sign In'
                            : 'Create Account'}
                        </button>
                      </div>
                    </form>

                    {authFeedback.text && (
                      <p className={`profile-feedback ${authFeedback.isError ? 'error' : ''}`}>
                        {authFeedback.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 2. MY BRAIN PROGRESS */}
            <div>
              <h2 className="profile-section-heading">My Brain Progress</h2>
              <div className="progress-stats-grid">
                <div className="progress-stat-card">
                  <span className="progress-stat-value">{totalXp} XP</span>
                  <span className="progress-stat-label">Total Points</span>
                  <span className="progress-stat-sub">Earned from brain games</span>
                </div>
                <div className="progress-stat-card">
                  <span className="progress-stat-value">Level {currentLevel}</span>
                  <span className="progress-stat-label">Current Level</span>
                  <span className="progress-stat-sub">{levelTitle}</span>
                </div>
                <div className="progress-stat-card">
                  <span className="progress-stat-value">{gamesPlayed}</span>
                  <span className="progress-stat-label">Games Played</span>
                  <span className="progress-stat-sub">Completed sessions</span>
                </div>
                <div className="progress-stat-card">
                  <span className="progress-stat-value">
                    {streakDays} {streakDays === 1 ? 'Day' : 'Days'}
                  </span>
                  <span className="progress-stat-label">Practice Streak</span>
                  <span className="progress-stat-sub">Consecutive active days</span>
                </div>
              </div>
              <p className="progress-note">
                XP, levels, and streaks track your NeuroTrace practice activity and are not official IQ scores.
              </p>
            </div>

            {/* 3. ACCOUNT SETTINGS */}
            <div>
              <h2 className="profile-section-heading">Account Settings</h2>
              <div className="report-card-glow active">
                <div className="rep-card">
                  <div className="settings-menu-list">
                    {/* Option A: Edit Personal Details */}
                    <div className={`settings-row-wrap ${activeSetting === 'details' ? 'open' : ''}`}>
                      <button
                        type="button"
                        className="settings-row-btn"
                        onClick={() => setActiveSetting(activeSetting === 'details' ? null : 'details')}
                      >
                        <div>
                          <div className="settings-row-title">Edit Personal Details</div>
                          <div className="settings-row-desc">Update your name, username, and age group.</div>
                        </div>
                        <span className="settings-chevron">
                          {activeSetting === 'details' ? 'Close' : 'Edit'}
                        </span>
                      </button>

                      {activeSetting === 'details' && (
                        <form className="settings-drawer profile-form-grid" onSubmit={handleSaveProfileDetails}>
                          <div className="profile-form-two">
                            <div>
                              <label className="profile-field-label" htmlFor="set-full-name">Full Name</label>
                              <input
                                id="set-full-name"
                                type="text"
                                value={profileDraft.full_name}
                                onChange={(e) => setProfileDraft({ ...profileDraft, full_name: e.target.value })}
                                className="profile-input"
                              />
                            </div>
                            <div>
                              <label className="profile-field-label" htmlFor="set-username">Username</label>
                              <input
                                id="set-username"
                                type="text"
                                required
                                minLength={3}
                                value={profileDraft.username}
                                onChange={(e) => setProfileDraft({ ...profileDraft, username: e.target.value })}
                                className="profile-input"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="profile-field-label" htmlFor="set-age-group">Age Group</label>
                            <select
                              id="set-age-group"
                              value={profileDraft.age_group}
                              onChange={(e) => setProfileDraft({ ...profileDraft, age_group: e.target.value })}
                              className="profile-input"
                            >
                              {AGE_GROUPS.map((ag) => (
                                <option key={ag.value} value={ag.value} style={{ background: '#0a0a12' }}>
                                  {ag.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <button type="submit" className="cta-button profile-btn-inline" disabled={savingProfile}>
                              {savingProfile ? 'Saving...' : 'Save Personal Details'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    {/* Option B: Change Password */}
                    <div className={`settings-row-wrap ${activeSetting === 'password' ? 'open' : ''}`}>
                      <button
                        type="button"
                        className="settings-row-btn"
                        onClick={() => {
                          setActiveSetting(activeSetting === 'password' ? null : 'password');
                          setPasswordFeedback({ text: '', isError: false });
                        }}
                      >
                        <div>
                          <div className="settings-row-title">Change Password</div>
                          <div className="settings-row-desc">Keep your account secure with a strong password.</div>
                        </div>
                        <span className="settings-chevron">
                          {activeSetting === 'password' ? 'Close' : 'Update'}
                        </span>
                      </button>

                      {activeSetting === 'password' && (
                        <div className="settings-drawer">
                          {!isAuthenticated ? (
                            <p className="profile-body-text" style={{ color: '#94a3b8' }}>
                              Please sign in or create an account above to set or change a password.
                            </p>
                          ) : (
                            <form className="profile-form-grid" onSubmit={handleChangePassword}>
                              <div>
                                <label className="profile-field-label" htmlFor="cur-pass">Current Password</label>
                                <input
                                  id="cur-pass"
                                  type="password"
                                  required
                                  autoComplete="current-password"
                                  placeholder="Enter your current password"
                                  value={passwordForm.currentPassword}
                                  onChange={(e) =>
                                    setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                                  }
                                  className="profile-input"
                                />
                              </div>
                              <div className="profile-form-two">
                                <div>
                                  <label className="profile-field-label" htmlFor="new-pass">New Password</label>
                                  <input
                                    id="new-pass"
                                    type="password"
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
                                    placeholder="At least 6 characters"
                                    value={passwordForm.newPassword}
                                    onChange={(e) =>
                                      setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                                    }
                                    className="profile-input"
                                  />
                                </div>
                                <div>
                                  <label className="profile-field-label" htmlFor="conf-pass">Confirm New Password</label>
                                  <input
                                    id="conf-pass"
                                    type="password"
                                    required
                                    minLength={6}
                                    autoComplete="new-password"
                                    placeholder="Re-enter new password"
                                    value={passwordForm.confirmPassword}
                                    onChange={(e) =>
                                      setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                                    }
                                    className="profile-input"
                                  />
                                </div>
                              </div>
                              <div>
                                <button
                                  type="submit"
                                  className="cta-button profile-btn-inline"
                                  disabled={savingPassword}
                                >
                                  {savingPassword ? 'Updating...' : 'Update Password'}
                                </button>
                              </div>
                              {passwordFeedback.text && (
                                <p className={`profile-feedback ${passwordFeedback.isError ? 'error' : ''}`}>
                                  {passwordFeedback.text}
                                </p>
                              )}
                            </form>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Option C: Privacy Settings */}
                    <div className={`settings-row-wrap ${activeSetting === 'privacy' ? 'open' : ''}`}>
                      <button
                        type="button"
                        className="settings-row-btn"
                        onClick={() => {
                          setActiveSetting(activeSetting === 'privacy' ? null : 'privacy');
                          setPrivacySaveFeedback({ text: '', isError: false });
                        }}
                      >
                        <div>
                          <div className="settings-row-title">Privacy Settings</div>
                          <div className="settings-row-desc">Choose how your activity and progress are saved.</div>
                        </div>
                        <span className="settings-chevron">
                          {activeSetting === 'privacy' ? 'Close' : 'Manage'}
                        </span>
                      </button>

                      {activeSetting === 'privacy' && (
                        <form className="settings-drawer profile-form-grid" onSubmit={handleSavePrivacySettings}>
                          <label className="profile-consent-row">
                            <input
                              type="checkbox"
                              checked={draftConsent}
                              onChange={(e) => setDraftConsent(e.target.checked)}
                            />
                            <span>I agree to save my brain game results and thinking assessment history.</span>
                          </label>
                          <label className="profile-consent-row">
                            <input
                              type="checkbox"
                              checked={draftPrivacyPrefs.store_game_history}
                              onChange={(e) =>
                                setDraftPrivacyPrefs({ ...draftPrivacyPrefs, store_game_history: e.target.checked })
                              }
                            />
                            <span>Keep my recent brain game history available on my dashboard.</span>
                          </label>
                          <label className="profile-consent-row">
                            <input
                              type="checkbox"
                              checked={draftPrivacyPrefs.allow_ai_coach}
                              onChange={(e) =>
                                setDraftPrivacyPrefs({ ...draftPrivacyPrefs, allow_ai_coach: e.target.checked })
                              }
                            />
                            <span>Allow AI Brain Coach to use my results to suggest activities.</span>
                          </label>
                          <div>
                            <button type="submit" className="cta-button profile-btn-inline" disabled={savingPrivacy}>
                              {savingPrivacy ? 'Saving...' : 'Save Privacy Settings'}
                            </button>
                          </div>
                          {privacySaveFeedback.text && (
                            <p className={`profile-feedback ${privacySaveFeedback.isError ? 'error' : ''}`}>
                              {privacySaveFeedback.text}
                            </p>
                          )}
                        </form>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. MY GAME HISTORY */}
            <div>
              <h2 className="profile-section-heading">My Game History</h2>
              <div className="report-card-glow active">
                <div className="rep-card">
                  {sessions.length === 0 ? (
                    <p className="profile-body-text" style={{ color: '#94a3b8' }}>
                      You have not played any brain games yet. Complete a game to see your scores here.
                    </p>
                  ) : (
                    <>
                      <div className="history-table-wrap">
                        <table className="neuro-table">
                          <thead>
                            <tr>
                              <th>Game Name</th>
                              <th>Score</th>
                              <th>Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {visibleSessions.map((s, idx) => (
                              <tr key={s.id || `${s.game_slug}-${s.played_at}-${idx}`}>
                                <td style={{ fontWeight: 600 }}>{formatGameName(s.game_slug)}</td>
                                <td className="text-green" style={{ fontWeight: 700 }}>
                                  {Math.round(s.score)}/100
                                </td>
                                <td style={{ color: '#94a3b8' }}>{formatDateShort(s.played_at)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {sessions.length > 3 && (
                        <div style={{ marginTop: '1.25rem' }}>
                          <button
                            type="button"
                            className="btn btn-secondary profile-btn-inline"
                            onClick={() => setShowAllGames((prev) => !prev)}
                          >
                            {showAllGames ? 'Show Latest 3' : `View All (${sessions.length})`}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 5. PRIVACY & DATA */}
            <div>
              <h2 className="profile-section-heading">Privacy &amp; Data</h2>
              <div className="report-card-glow active">
                <div className="rep-card">
                  <p className="profile-body-text" style={{ marginBottom: '1.25rem' }}>
                    Your information belongs to you. Download a copy, update your consent, or permanently erase your saved history anytime.
                  </p>

                  <div className="privacy-actions-grid">
                    <button
                      type="button"
                      className="btn btn-primary privacy-action-btn"
                      onClick={handleDownloadMyData}
                    >
                      Download My Data
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary privacy-action-btn"
                      onClick={() => setShowInlineConsent((prev) => !prev)}
                    >
                      Manage Privacy Consent
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary privacy-action-btn danger"
                      onClick={() => {
                        setShowDeleteConfirm((prev) => !prev);
                        setDataFeedback({ text: '', isError: false });
                      }}
                    >
                      Delete My Data
                    </button>
                  </div>

                  {showInlineConsent && (
                    <form
                      className="profile-edit-panel profile-form-grid"
                      onSubmit={handleSavePrivacySettings}
                    >
                      <label className="profile-consent-row">
                        <input
                          type="checkbox"
                          checked={draftConsent}
                          onChange={(e) => setDraftConsent(e.target.checked)}
                        />
                        <span>Allow NeuroTrace AI to save my progress and cognitive activity results.</span>
                      </label>
                      <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap' }}>
                        <button type="submit" className="cta-button profile-btn-inline" disabled={savingPrivacy}>
                          {savingPrivacy ? 'Saving...' : 'Save Consent'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary profile-btn-inline"
                          onClick={() => setShowInlineConsent(false)}
                        >
                          Done
                        </button>
                      </div>
                      {privacySaveFeedback.text && (
                        <p className={`profile-feedback ${privacySaveFeedback.isError ? 'error' : ''}`}>
                          {privacySaveFeedback.text}
                        </p>
                      )}
                    </form>
                  )}

                  {showDeleteConfirm && (
                    <form className="delete-confirm-box" onSubmit={handleConfirmDelete}>
                      <p className="profile-body-text" style={{ color: '#fecaca' }}>
                        This will permanently erase your account profile, game history, thinking assessments, XP points, and saved reports. This cannot be undone.
                      </p>
                      <div className="profile-form-two">
                        <div>
                          <label className="profile-field-label" htmlFor="del-confirm-text">
                            Type DELETE to confirm
                          </label>
                          <input
                            id="del-confirm-text"
                            type="text"
                            required
                            placeholder="DELETE"
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            className="profile-input"
                          />
                        </div>
                        {isAuthenticated && (
                          <div>
                            <label className="profile-field-label" htmlFor="del-confirm-pass">
                              Enter your password
                            </label>
                            <input
                              id="del-confirm-pass"
                              type="password"
                              required
                              autoComplete="current-password"
                              placeholder="Current password"
                              value={deletePassword}
                              onChange={(e) => setDeletePassword(e.target.value)}
                              className="profile-input"
                            />
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap' }}>
                        <button
                          type="submit"
                          className="btn btn-secondary profile-btn-inline"
                          style={{
                            borderColor: 'rgba(239, 68, 68, 0.7)',
                            background: 'rgba(239, 68, 68, 0.16)',
                            color: '#fecaca',
                          }}
                          disabled={deletingData}
                        >
                          {deletingData ? 'Deleting...' : 'Permanently Delete Data'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary profile-btn-inline"
                          onClick={() => {
                            setShowDeleteConfirm(false);
                            setDeleteConfirmText('');
                            setDeletePassword('');
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {dataFeedback.text && (
                    <p className={`profile-feedback ${dataFeedback.isError ? 'error' : ''}`}>
                      {dataFeedback.text}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* 6. SIGN OUT */}
            <div className="report-card-glow active">
              <div className="rep-card signout-bar">
                <div>
                  <div className="settings-row-title">
                    {isAuthenticated ? 'Session Security' : 'Guest Session'}
                  </div>
                  <p className="settings-row-desc" style={{ marginTop: '0.25rem' }}>
                    {isAuthenticated
                      ? 'Sign out to end your current session safely on this device.'
                      : 'Sign in above or end your guest session to return to the home page.'}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary signout-btn"
                  onClick={handleSignOut}
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  );
}
