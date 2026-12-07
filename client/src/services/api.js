// Central Axios instance + grouped API calls.

import axios from 'axios';

// In dev, Vite proxies /api to :5000. In production set VITE_API_URL.
const baseURL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({ baseURL });

// Attach the JWT (if any) to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Detect an expired/invalid login (or a deactivated account) on a logged-in
// request and tell the app ONCE, so it can show a single "log in again" banner
// instead of a stream of error toasts. Auth endpoints (/auth/*) are excluded —
// a wrong password or the startup /auth/me check isn't an "expired session".
api.interceptors.response.use(
  (res) => res,
  (error) => {
    try {
      const status = error.response?.status;
      const url = error.config?.url || '';
      const message = error.response?.data?.message || '';
      const hadToken = !!localStorage.getItem('token');
      const deactivated = status === 403 && /deactivated/i.test(message);
      if (hadToken && !url.startsWith('/auth/') && (status === 401 || deactivated)) {
        window.dispatchEvent(new CustomEvent('mv:session-expired', { detail: { message, deactivated } }));
      }
    } catch { /* never let this break the original error */ }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  setLanguage: (lang) => api.put('/auth/language', { lang }),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (token, password) => api.put(`/auth/reset-password/${token}`, { password }),
  deleteAccount: (password) => api.delete('/auth/me', { data: { password } }),
  changePassword: (data) => api.put('/auth/change-password', data),
  setEmergencyContact: (data) => api.put('/auth/emergency-contact', data),
};

export const cityAPI = {
  list: () => api.get('/cities'),
};

export const vehicleAPI = {
  list: (params) => api.get('/vehicles', { params }),
  get: (id) => api.get(`/vehicles/${id}`),
  mine: () => api.get('/vehicles/mine'),
  create: (data) => api.post('/vehicles', data),
  update: (id, data) => api.put(`/vehicles/${id}`, data),
};

export const tripAPI = {
  request: (data) => api.post('/trips', data),
  mine: () => api.get('/trips/mine'),
  available: () => api.get('/trips/available'),
  accept: (id, data) => api.put(`/trips/${id}/accept`, data),
  updateStatus: (id, data) => api.put(`/trips/${id}/status`, data),
  cancel: (id, data) => api.put(`/trips/${id}/cancel`, data),
  rate: (id, data) => api.put(`/trips/${id}/rate`, data),
  claimPaid: (id) => api.put(`/trips/${id}/claim-paid`),
  confirmPayment: (id) => api.put(`/trips/${id}/confirm-payment`),
  sos: (id, coords) => api.put(`/trips/${id}/sos`, coords),
  shared: (token) => api.get(`/trips/share/${token}`),
  estimate: (params) => api.get('/trips/estimate', { params }),
  reviews: () => api.get('/trips/reviews'),
};

export const settingsAPI = {
  get: () => api.get('/settings'),
};

export const complaintAPI = {
  file: (data) => api.post('/complaints', data),
  mine: () => api.get('/complaints/mine'),
  // admin
  all: (status) => api.get('/admin/complaints', { params: { status } }),
  update: (id, data) => api.put(`/admin/complaints/${id}`, data),
};

// Service enquiries (wedding / corporate / tour / other). Create is public.
export const enquiryAPI = {
  create: (data) => api.post('/enquiries', data),
};

export const uploadAPI = {
  // file: a File object from an <input type="file">
  image: (file) => {
    const form = new FormData();
    form.append('image', file);
    return api.post('/uploads', form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

export const driverAPI = {
  setOnline: (isOnline) => api.put('/drivers/online', { isOnline }),
  submitDocuments: (data) => api.put('/drivers/documents', data),
  reviews: (id) => api.get(`/drivers/${id}/reviews`),
  // count=true asks the server to count this visit (the page sends it for everyone except the driver).
  profile: (id, count = false) => api.get(`/drivers/${id}/profile`, count ? { params: { count: 1 } } : undefined),
  myStats: () => api.get('/drivers/me/stats'),
};

export const pushAPI = {
  publicKey: () => api.get('/push/public-key'),
  subscribe: (subscription) => api.post('/push/subscribe', subscription),
  unsubscribe: (endpoint) => api.post('/push/unsubscribe', { endpoint }),
};

export const adminAPI = {
  stats: () => api.get('/admin/stats'),
  drivers: (status) => api.get('/admin/drivers', { params: { status } }),
  riders: () => api.get('/admin/riders'),
  setDriverStatus: (id, status) => api.put(`/admin/drivers/${id}/status`, { status }),
  setSuspension: (id, isSuspended) => api.put(`/admin/users/${id}/suspension`, { isSuspended }),
  resetPassword: (id, password) => api.put(`/admin/users/${id}/password`, password ? { password } : {}),
  vehicles: (status) => api.get('/admin/vehicles', { params: { status } }),
  setVehicleStatus: (id, status) => api.put(`/admin/vehicles/${id}/status`, { status }),
  getSettings: () => api.get('/admin/settings'),
  // Accepts { commissionPercent } and/or { fareGuide }
  updateSettings: (data) =>
    api.put('/admin/settings', typeof data === 'number' ? { commissionPercent: data } : data),
  getBackups: () => api.get('/admin/backups'),
  runBackup: () => api.post('/admin/backups/run'),
  backupDownload: (id) => api.get('/admin/backups/download', { params: { id } }),
  deletedUsers: () => api.get('/admin/deleted-users'),
  restoreUser: (id) => api.put(`/admin/users/${id}/restore`),
  deleteTrips: (ids) => api.post('/admin/trips/delete', { ids }),
  deleteEnquiry: (id) => api.delete(`/admin/enquiries/${id}`),
  deleteComplaint: (id) => api.delete(`/admin/complaints/${id}`),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  searchTrips: (params) => api.get('/admin/trips', { params }),
  tripCandidates: (id) => api.get(`/admin/trips/${id}/candidates`),
  assignTrip: (id, data) => api.put(`/admin/trips/${id}/assign`, data),
  tidyPreview: () => api.get('/admin/tidy'),
  tidyApply: (keys) => api.post('/admin/tidy', { keys }),
  testData: () => api.get('/admin/test-data'),
  testDataClean: (data) => api.post('/admin/test-data/clean', data),
  bookForCaller: (data) => api.post('/admin/bookings', data),
  addVehicleForDriver: (id, data) => api.post(`/admin/drivers/${id}/vehicles`, data),
  needsHelp: () => api.get('/admin/needs-help'),
  ackNeedsHelp: (tripId, rule, note) => api.put(`/admin/trips/${tripId}/help-ack`, { rule, note }),
  announcements: () => api.get('/admin/announcements'),
  createAnnouncement: (data) => api.post('/admin/announcements', data),
  updateAnnouncement: (id, data) => api.put(`/admin/announcements/${id}`, data),
  deleteAnnouncement: (id) => api.delete(`/admin/announcements/${id}`),
  enquiries: (params) => api.get('/admin/enquiries', { params }),
  updateEnquiry: (id, data) => api.put(`/admin/enquiries/${id}`, data),
  editVehicle: (id, data) => api.put(`/admin/vehicles/${id}`, data),
  searchUsers: (q) => api.get('/admin/users/search', { params: { q } }),
  userOverview: (id) => api.get(`/admin/users/${id}`),
  editProfile: (id, data) => api.put(`/admin/users/${id}/profile`, data),
  funnel: (days) => api.get('/admin/funnel', { params: { days } }),
};

// Anonymous counts for the admin funnel. Never throws.
export const placesAPI = {
  suggest: (q, { city, kind, signal } = {}) => api.get('/places', { params: { q, city, kind }, signal }),
};

export const eventAPI = { send: (name) => api.post('/events', { name }).catch(() => {}) };

export default api;
