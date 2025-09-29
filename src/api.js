import axios from 'axios';

// Prefer explicit production API if env not provided
const DEFAULT_BASE_URL =
  process.env.REACT_APP_API_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://api.xn--vi-sant-hya.com/api'
    : 'http://localhost:8000/api');

// Create a direct axios instance without any path modifications
const api = axios.create({
  baseURL: DEFAULT_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// Add request interceptor for authentication only (no path modification)
api.interceptors.request.use(
  config => {
    // Get token from localStorage
    const token = localStorage.getItem('token');
    
    // Only add auth header for protected routes, not for public search
    const publicRoutes = ['/users', '/medecins', '/profiles', '/annonces', '/site-stats', '/register', '/check-email', '/check-availability'];
    const isOrganizationsPublic = (config.method?.toLowerCase() === 'get') && (config.url?.startsWith('/organizations'));
    const isOrganizationsRegister = config.url === '/organizations/register' || config.url?.startsWith('/organizations/register');
    const isPublicRoute = isOrganizationsPublic || isOrganizationsRegister || publicRoutes.some(route => {
      // Check if it's a public profile view (with ID) or a public list
      if (route === '/users' || route === '/medecins' || route === '/profiles') {
        // Allow both list endpoints and individual profile endpoints to be public
        return config.url?.startsWith(route);
      }
      // Special case for registration and auth endpoints
      if (route === '/register' || route === '/check-email' || route === '/check-availability' || route === '/annonces' || route === '/site-stats') {
        return config.url?.includes(route);
      }
      return false;
    });
    
    // If token exists and it's not a public route, add it to authorization header
    if (token && !isPublicRoute) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    if (process.env.NODE_ENV !== 'production') {
      // Lightweight dev logging only
      // eslint-disable-next-line no-console
      console.log('API Request:', config.method, config.url, isPublicRoute ? '(public)' : '(auth)');
    }
    return config;
  },
  error => {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.error('API Request Error:', error);
    }
    return Promise.reject(error);
  }
);

// Add response interceptor for logging
api.interceptors.response.use(
  response => {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.log('API Response:', response.status, response.config.url);
    }
    return response;
  },
  error => {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.error('API Error:', error.message, error.config?.url);
    }
    return Promise.reject(error);
  }
);

export default api;

// Convenience helper methods
// Delete the authenticated user's professional/organization profile row
api.deleteProfessionalProfile = () => api.delete('/professional/profile');

// Delete a specific organization profile by owner/admin (id = user id)
api.deleteOrganizationProfile = (id) => api.delete(`/organizations/${encodeURIComponent(id)}`);

// Universal: delete any pro/org profile rows for a given user id (owner or admin)
api.deleteProfileById = (id) => api.delete(`/profiles/${encodeURIComponent(id)}`);

// Permanently delete the authenticated user account (irreversible)
api.deleteSelfAccount = () => api.delete('/user');

