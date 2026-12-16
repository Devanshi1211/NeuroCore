import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getStoredToken, setStoredToken } from '../services/api';
import { clearLocalCognitiveData, getLocalSessions } from '../services/cognitiveService';
import { getLocalCognitiveAssessments } from '../services/cognitiveAssessmentEngine';

const AuthContext = createContext(null);

const LOCAL_PROFILE_KEY = 'neurotrace_local_profile';

const DEFAULT_LOCAL_PROFILE = {
  username: 'guest',
  email: '',
  full_name: 'Guest Explorer',
  avatar_url: '',
  age_group: 'Adult (18-64)',
  consent_given: false,
  consent_timestamp: null,
  created_at: null,
  privacy_settings: {
    store_game_history: true,
    allow_ml_analysis: true,
    allow_ai_coach: true,
  },
  is_local_only: true,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_PROFILE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_LOCAL_PROFILE, ...parsed, is_local_only: true };
      }
      return DEFAULT_LOCAL_PROFILE;
    } catch {
      return DEFAULT_LOCAL_PROFILE;
    }
  });
  const [backendOnline, setBackendOnline] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      await apiRequest('/api/health');
      setBackendOnline(true);
      const token = getStoredToken();
      if (token) {
        try {
          const me = await apiRequest('/api/auth/me');
          setUser({ ...me, is_local_only: false });
        } catch {
          setStoredToken('');
          setUser(DEFAULT_LOCAL_PROFILE);
        }
      }
    } catch {
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const saveLocalProfile = (updated) => {
    const clean = { ...DEFAULT_LOCAL_PROFILE, ...updated, is_local_only: true };
    setUser(clean);
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(clean));
  };

  const syncGuestDataToAccount = async (userObj) => {
    if (!userObj?.consent_given) return;
    const localSessions = getLocalSessions();
    const localAssessments = getLocalCognitiveAssessments();
    if (localSessions.length === 0 && localAssessments.length === 0) return;

    for (const s of [...localSessions].reverse()) {
      try {
        await apiRequest('/api/games/sessions', {
          method: 'POST',
          body: JSON.stringify({
            game_slug: s.game_slug,
            difficulty: s.difficulty || 'Easy',
            score: Number(s.score || 0),
            accuracy: Number(s.accuracy || 0),
            avg_response_time_ms: Number(s.avg_response_time_ms || 0),
            correct_count: Number(s.correct_count || 0),
            incorrect_count: Number(s.incorrect_count || 0),
            completion_time_ms: Number(s.completion_time_ms || 0),
            consistency_score: Number(s.consistency_score || 0),
            client_session_key: s.client_session_key || `guest-sync-${s.id || s.played_at}`,
            metadata_json: s.metadata_json || {},
            trials: Array.isArray(s.trials) ? s.trials : [],
          }),
        });
      } catch {
        // skip malformed or duplicate local records
      }
    }

    for (const a of [...localAssessments].reverse()) {
      try {
        const age = Number(a.age || 25);
        if (age < 18 && !a.parental_consent_given) continue;
        if (!Array.isArray(a.items) || a.items.length === 0) continue;
        await apiRequest('/api/cognitive-assessment/submit', {
          method: 'POST',
          body: JSON.stringify({
            age,
            age_group: a.age_group || userObj.age_group || 'Adult (18-64)',
            parental_consent_given: Boolean(a.parental_consent_given),
            difficulty_profile: a.difficulty_profile || 'Age-Tailored',
            client_session_key: a.client_session_key || `guest-assess-${a.id || a.completed_at}`,
            total_time_ms: Number(a.summary?.total_time_ms || 0),
            items: a.items,
          }),
        });
      } catch {
        // skip un-transferable local records
      }
    }

    clearLocalCognitiveData();
  };

  const login = async (username_or_email, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username_or_email, password }),
    });
    setStoredToken(data.access_token);
    setBackendOnline(true);
    setUser({ ...data.user, is_local_only: false });
    return data.user;
  };

  const register = async (payload) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setStoredToken(data.access_token);
    setBackendOnline(true);
    setUser({ ...data.user, is_local_only: false });
    await syncGuestDataToAccount(data.user);
    return data.user;
  };

  const logout = async () => {
    const token = getStoredToken();
    if (token && backendOnline) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      } catch {
        // Ignore network errors while clearing local session
      }
    }
    setStoredToken('');
    saveLocalProfile(DEFAULT_LOCAL_PROFILE);
  };

  const changePassword = async (current_password, new_password) => {
    const data = await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    });
    setStoredToken(data.access_token);
    setUser({ ...data.user, is_local_only: false });
    return data.user;
  };

  const deleteAccount = async ({ confirm_text, password }) => {
    if (!user.is_local_only && getStoredToken() && backendOnline) {
      await apiRequest('/api/profile/delete', {
        method: 'POST',
        body: JSON.stringify({ confirm_text, password }),
      });
    }
    setStoredToken('');
    localStorage.removeItem(LOCAL_PROFILE_KEY);
    setUser(DEFAULT_LOCAL_PROFILE);
  };

  const updateProfile = async (updates) => {
    if (!user.is_local_only && getStoredToken() && backendOnline) {
      const updated = await apiRequest('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setUser({ ...updated, is_local_only: false });
      return updated;
    }
    const merged = {
      ...user,
      ...updates,
      consent_timestamp:
        updates.consent_given !== undefined
          ? updates.consent_given
            ? new Date().toISOString()
            : null
          : user.consent_timestamp,
      privacy_settings: updates.privacy_settings
        ? { ...user.privacy_settings, ...updates.privacy_settings }
        : user.privacy_settings,
    };
    saveLocalProfile(merged);
    return merged;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        backendOnline,
        loading,
        login,
        register,
        logout,
        changePassword,
        deleteAccount,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
