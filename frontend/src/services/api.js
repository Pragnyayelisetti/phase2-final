import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

// R4: Keep short-lived access token strictly in memory (never store long-lived refresh tokens in localStorage)
let inMemoryAccessToken = '';
let authFailureHandler = null;

export const setAccessToken = (token) => {
  inMemoryAccessToken = token || '';
  // Remove any legacy localStorage token if present from earlier sessions
  try {
    localStorage.removeItem('cp_rag_token');
  } catch {
    // ignore storage errors
  }
};

export const getAccessToken = () => inMemoryAccessToken;

export const setAuthFailureHandler = (handler) => {
  authFailureHandler = handler;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Send HttpOnly refresh-token cookie to /api/auth/*
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: attach in-memory short-lived Bearer access token
api.interceptors.request.use(
  (config) => {
    if (inMemoryAccessToken) {
      config.headers = config.headers || {};
      if (typeof config.headers.set === 'function') {
        config.headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
      } else {
        config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Single-flight refresh queue to prevent simultaneous 401s from racing refresh token rotation
let isRefreshing = false;
let refreshSubscribers = [];

const subscribeTokenRefresh = (cb) => {
  refreshSubscribers.push(cb);
};

const notifyRefreshSubscribers = (newToken, err = null) => {
  refreshSubscribers.forEach((cb) => cb(newToken, err));
  refreshSubscribers = [];
};

const AUTH_SKIP_REFRESH_PATHS = ['/api/auth/login', '/api/auth/register', '/api/auth/refresh', '/api/auth/logout'];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      AUTH_SKIP_REFRESH_PATHS.some((p) => url.includes(p))
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        subscribeTokenRefresh((newToken, refreshErr) => {
          if (refreshErr || !newToken) {
            reject(refreshErr || error);
            return;
          }
          originalRequest._retry = true;
          originalRequest.headers = originalRequest.headers || {};
          if (typeof originalRequest.headers.set === 'function') {
            originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
          } else {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          resolve(api(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshRes = await axios.post(
        `${API_BASE_URL}/api/auth/refresh`,
        {},
        { withCredentials: true }
      );
      const newToken = refreshRes.data?.access_token;
      if (!newToken) {
        throw new Error('Refresh response did not include an access token.');
      }
      setAccessToken(newToken);
      notifyRefreshSubscribers(newToken, null);
      originalRequest.headers = originalRequest.headers || {};
      if (typeof originalRequest.headers.set === 'function') {
        originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
      } else {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
      }
      return api(originalRequest);
    } catch (refreshErr) {
      setAccessToken('');
      notifyRefreshSubscribers(null, refreshErr);
      if (authFailureHandler) {
        authFailureHandler();
      }
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  }
);

export const authApi = {
  register: async (email, username, password) => {
    const res = await api.post('/api/auth/register', { email, username, password });
    return res.data;
  },
  login: async (email_or_username, password) => {
    const res = await api.post('/api/auth/login', { email_or_username, password });
    return res.data;
  },
  refresh: async () => {
    const res = await api.post('/api/auth/refresh', {});
    return res.data;
  },
  logout: async () => {
    const res = await api.post('/api/auth/logout', {});
    return res.data;
  },
  getMe: async () => {
    const res = await api.get('/api/auth/me');
    return res.data;
  },
};

export const accountApi = {
  deleteAccount: async (password, confirmation) => {
    const res = await api.delete('/api/account', {
      data: { password, confirmation },
    });
    return res.data;
  },
};

export const platformApi = {
  connectCodeforces: async (handle, apiKey = null, apiSecret = null) => {
    const payload = { handle };
    if (apiKey) payload.api_key = apiKey;
    if (apiSecret) payload.api_secret = apiSecret;
    const res = await api.post('/api/platforms/codeforces/connect', payload);
    return res.data;
  },
  getCodeforcesStatus: async () => {
    const res = await api.get('/api/platforms/codeforces/status');
    return res.data;
  },
  syncCodeforces: async () => {
    const res = await api.post('/api/platforms/codeforces/sync');
    return res.data;
  },
  connectLeetCode: async (handle) => {
    const res = await api.post('/api/platforms/leetcode/connect', { handle });
    return res.data;
  },
  syncLeetCode: async () => {
    const res = await api.post('/api/platforms/leetcode/sync');
    return res.data;
  },
  connectCodeChef: async (handle) => {
    const res = await api.post('/api/platforms/codechef/connect', { handle });
    return res.data;
  },
  syncCodeChef: async () => {
    const res = await api.post('/api/platforms/codechef/sync');
    return res.data;
  },
  connectAtCoder: async (handle) => {
    const res = await api.post('/api/platforms/atcoder/connect', { handle });
    return res.data;
  },
  getAtCoderStatus: async () => {
    const res = await api.get('/api/platforms/atcoder/status');
    return res.data;
  },
  syncAtCoder: async () => {
    const res = await api.post('/api/platforms/atcoder/sync');
    return res.data;
  },
  connectGitHub: async (repoUrl, accessToken = null) => {
    const payload = { repo_url: repoUrl };
    if (accessToken) payload.access_token = accessToken;
    const res = await api.post('/api/platforms/github/connect', payload);
    return res.data;
  },
  getGitHubStatus: async () => {
    const res = await api.get('/api/platforms/github/status');
    return res.data;
  },
  disconnectGitHub: async () => {
    const res = await api.delete('/api/platforms/github/disconnect');
    return res.data;
  },
  syncGitHub: async (background = true) => {
    const res = await api.post('/api/platforms/github/sync', null, {
      params: background ? { background: true } : {},
    });
    return res.data;
  },
  getGitHubSyncStatus: async () => {
    const res = await api.get('/api/platforms/github/sync-status');
    return res.data;
  },
  getGitHubSolutions: async (statusFilter = null) => {
    const res = await api.get('/api/platforms/github/solutions', {
      params: statusFilter ? { status: statusFilter } : {},
    });
    return res.data;
  },
  getAllStatuses: async () => {
    const res = await api.get('/api/platforms/status');
    return res.data;
  },
  getStats: async () => {
    const res = await api.get('/api/stats');
    return res.data;
  },
};


export const publicProfilesApi = {
  search: async (platform, username) => {
    const res = await api.post('/api/public-profiles/search', { platform, username });
    return res.data;
  },
};

export const submissionApi = {
  getSubmissions: async (params = {}) => {
    const res = await api.get('/api/submissions', { params });
    return res.data;
  },
  addSourceCode: async (submissionId, sourceCode, language, filename) => {
    const res = await api.post(`/api/submissions/${submissionId}/source-code`, {
      source_code: sourceCode,
      language,
      filename,
    });
    return res.data;
  },
  uploadSourceCodeFile: async (submissionId, formData) => {
    const res = await api.post(`/api/submissions/${submissionId}/upload-source-code`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },
  getSourceCode: async (submissionId, filePath = null) => {
    const params = filePath ? { file_path: filePath } : {};
    const res = await api.get(`/api/submissions/${submissionId}/source-code`, { params });
    return res.data;
  },
};

export const vectorApi = {
  indexSubmission: async (submissionId) => {
    const res = await api.post(`/api/vector/index/${submissionId}`);
    return res.data;
  },
  indexAllSubmissions: async () => {
    const res = await api.post('/api/vector/index-all');
    return res.data;
  },
  getIndexStatus: async () => {
    const res = await api.get('/api/vector/index-status');
    return res.data;
  },
  searchKnowledge: async (query, top_k = 20) => {
    const res = await api.post('/api/vector/search', { query, top_k });
    return res.data;
  },
};

export const ragApi = {
  queryKnowledge: async (query, top_k = 10, language = 'en') => {
    const res = await api.post('/api/rag/query', { query, top_k, language });
    return res.data;
  },
};

export const practicePlanApi = {
  getEligibility: async () => {
    const res = await api.get('/api/practice-plan/eligibility');
    return res.data;
  },
  getPlan: async () => {
    const res = await api.get('/api/practice-plan');
    return res.data;
  },
  getToday: async () => {
    const res = await api.get('/api/practice-plan/today');
    return res.data;
  },
  generatePlan: async (problems_per_day = 3) => {
    const res = await api.post('/api/practice-plan/generate', { problems_per_day });
    return res.data;
  },
  refreshProgress: async () => {
    const res = await api.post('/api/practice-plan/refresh-progress');
    return res.data;
  },
};

export const analyticsApi = {
  getOverview: async () => {
    const res = await api.get('/api/analytics/overview');
    return res.data;
  },
  getPlatforms: async () => {
    const res = await api.get('/api/analytics/platforms');
    return res.data;
  },
  getTopics: async () => {
    const res = await api.get('/api/analytics/topics');
    return res.data;
  },
  getDifficulty: async () => {
    const res = await api.get('/api/analytics/difficulty');
    return res.data;
  },
  getActivity: async () => {
    const res = await api.get('/api/analytics/activity');
    return res.data;
  },
  getInsights: async () => {
    const res = await api.get('/api/analytics/insights');
    return res.data;
  },
  getFullReport: async () => {
    const res = await api.get('/api/analytics/report');
    return res.data;
  },
  downloadPdfReport: async () => {
    const res = await api.get('/api/analytics/report/pdf', {
      responseType: 'blob',
    });
    return res;
  },
  getApproachesSummary: async (refresh = false) => {
    const res = await api.get('/api/analytics/approaches', {
      params: refresh ? { refresh: true } : {},
    });
    return res.data;
  },
  getAlgorithmApproach: async (algorithm, refresh = false) => {
    const res = await api.get(`/api/analytics/approaches/${encodeURIComponent(algorithm)}`, {
      params: refresh ? { refresh: true } : {},
    });
    return res.data;
  },
  getApproachExamples: async (algorithm, approach = null) => {
    const res = await api.get(`/api/analytics/approaches/${encodeURIComponent(algorithm)}/examples`, {
      params: approach ? { approach } : {},
    });
    return res.data;
  },
  getApproachSuggestions: async () => {
    const res = await api.get('/api/analytics/approaches/suggestions');
    return res.data;
  },
  getTopicMastery: async (recompute = false) => {
    const res = await api.get('/api/analytics/topic-mastery', {
      params: recompute ? { recompute: true } : {},
    });
    return res.data;
  },
  getSingleTopicMastery: async (tag) => {
    const res = await api.get(`/api/analytics/topic-mastery/${encodeURIComponent(tag)}`);
    return res.data;
  },
};

export const syncHistoryApi = {
  getHistory: async (params = {}) => {
    const res = await api.get('/api/sync/history', { params });
    return res.data;
  },
  getById: async (syncId) => {
    const res = await api.get(`/api/sync/history/${encodeURIComponent(syncId)}`);
    return res.data;
  },
  getStatus: async () => {
    const res = await api.get('/api/sync/status');
    return res.data;
  },
};

export default api;
