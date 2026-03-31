import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const stored = JSON.parse(localStorage.getItem('pagebliss-auth') || '{}');
  const token = stored?.state?.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const stored = JSON.parse(localStorage.getItem('pagebliss-auth') || '{}');
        const refreshToken = stored?.state?.refreshToken;
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(
          `${import.meta.env.VITE_API_URL || '/api'}/auth/refresh`,
          { refresh_token: refreshToken }
        );

        // Update stored tokens
        const parsed = JSON.parse(localStorage.getItem('pagebliss-auth') || '{}');
        if (parsed.state) {
          parsed.state.accessToken = data.access_token;
          parsed.state.refreshToken = data.refresh_token;
          localStorage.setItem('pagebliss-auth', JSON.stringify(parsed));
        }

        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch (_) {
        localStorage.removeItem('pagebliss-auth');
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
