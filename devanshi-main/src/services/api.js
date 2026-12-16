const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? '' : 'http://127.0.0.1:8000');

export const simulateDelay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

export function getStoredToken() {
  return localStorage.getItem('neurotrace_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('neurotrace_token', token);
  } else {
    localStorage.removeItem('neurotrace_token');
  }
}

function extractFriendlyError(errData, status) {
  if (status >= 500) {
    return 'Unable to connect. Please try again.';
  }
  const detail = errData?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const firstMsg = detail[0]?.msg;
    if (typeof firstMsg === 'string' && firstMsg.trim()) {
      return firstMsg.replace(/^Value error,\s*/i, '').trim();
    }
  }
  if (status === 401) {
    return 'Please sign in to continue.';
  }
  if (status === 403) {
    return 'Please allow privacy consent in your settings to continue.';
  }
  return 'Something went wrong. Please try again.';
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    const err = new Error('Unable to connect. Please try again.');
    err.status = 0;
    throw err;
  }

  if (!response.ok) {
    let errData = null;
    try {
      errData = await response.json();
    } catch {
      // ignore non-JSON error responses
    }
    const err = new Error(extractFriendlyError(errData, response.status));
    err.status = response.status;
    throw err;
  }

  return response.json();
}
