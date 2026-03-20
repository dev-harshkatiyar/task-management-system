import axios from 'axios';

// 1. Create a centralized Axios instance
const api = axios.create({
  // Use environment variable if available, otherwise fallback to local backend port
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json',
  }
});

// 2. Request Interceptor: Automatically attach the Access Token to headers
api.interceptors.request.use(
  (config) => {
    // Check if we are in the browser environment (Next.js executes code on the server too)
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 3. Response Interceptor: Handle 401 Unauthorized errors & Token Refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Prevent infinite loops (only retry if it's a 401 and we haven't retried this specific request yet)
    if (error.response?.status === 401 && !originalRequest._retry && originalRequest.url !== '/auth/refresh') {
      originalRequest._retry = true;
      
      try {
        if (typeof window !== 'undefined') {
          const refreshToken = localStorage.getItem('refreshToken');
          
          if (!refreshToken) {
            // No refresh token available, force logout
            localStorage.clear();
            window.location.href = '/login';
            return Promise.reject(error);
          }

          // Call the backend refresh endpoint
          const res = await axios.post(`${api.defaults.baseURL}/auth/refresh`, { token: refreshToken });
          
          if (res.data.success && res.data.data.accessToken) {
             const newAccessToken = res.data.data.accessToken;
             
             // Update the token in LocalStorage
             localStorage.setItem('accessToken', newAccessToken);
             
             // Update the header for the original failed request
             originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
             
             // Resend the original request with the new token
             return api(originalRequest);
          }
        }
      } catch (refreshError) {
        // If the refresh token itself is expired or invalid, clear everything and redirect to login
        if (typeof window !== 'undefined') {
          localStorage.clear();
          window.location.href = '/login';
        }
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;
