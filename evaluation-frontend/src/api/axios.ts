import axios, { type InternalAxiosRequestConfig, type AxiosResponse } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Add Authorization header
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle automatic token update from headers and 401s
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // Silent Token Refresh handling
    const newAccessToken = response.headers['x-new-access-token'] || response.headers['X-New-Access-Token'];
    const newRefreshToken = response.headers['x-new-refresh-token'] || response.headers['X-New-Refresh-Token'];

    // Fallback for previous header name if still used by some endpoints
    const fallbackToken = response.headers['x-new-token'] || response.headers['X-New-Token'];

    if (newAccessToken) {
      localStorage.setItem('access_token', newAccessToken);
      // Update global defaults for future requests
      api.defaults.headers.common['Authorization'] = `Bearer ${newAccessToken}`;
    } else if (fallbackToken) {
      localStorage.setItem('access_token', fallbackToken);
      api.defaults.headers.common['Authorization'] = `Bearer ${fallbackToken}`;
    }

    if (newRefreshToken) {
      localStorage.setItem('refresh_token', newRefreshToken);
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized errors (token expired)
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // Attempt to refresh the token
        const res = await axios.post(`${API_BASE_URL}/accounts/token/refresh/`, {
          refresh: refreshToken,
        });

        if (res.status === 200) {
          console.log(res.data);

          const { access, refresh } = res.data;

          // 1. Update localStorage
          localStorage.setItem('access_token', access);
          if (refresh) {
            localStorage.setItem('refresh_token', refresh);
          }

          // 2. Set default Authorization header for future requests
          api.defaults.headers.common['Authorization'] = `Bearer ${access}`;

          // 3. Update original request header
          originalRequest.headers.Authorization = `Bearer ${access}`;

          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh token failed, clear storage and redirect to login
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    // Handle Rate Limiting
    if (error.response?.status === 429) {
      const waitTime = error.response.headers['retry-after'] || error.response.headers['x-write-available-in'];
      const msg = waitTime
        ? `You are doing that too often. Please wait ${waitTime} seconds.`
        : 'Too many requests. Please slow down.';

      console.warn('Rate limit exceeded:', msg);
    }

    return Promise.reject(error);
  }
);

export default api;
