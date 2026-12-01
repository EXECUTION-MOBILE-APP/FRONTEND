// Typed-ish endpoint helpers mapping 1:1 to the existing Execution Portal REST API.
// These reuse the live backend — no new endpoints, no new database.
import { api, upload } from './client';

const qs = (o = {}) => {
  const p = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return p.length ? '?' + p.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&') : '';
};

export const AuthAPI = {
  login: (username, password, role) => api('/auth/login', { method: 'POST', auth: false, body: { username, password, role } }),
  me: () => api('/auth/me'),
  updateProfile: (body) => api('/auth/profile', { method: 'PUT', body }),
};

export const DashboardAPI = {
  get: () => api('/dashboard'),
};

export const ProjectsAPI = {
  meta: () => api('/projects/meta'),
  list: () => api('/projects'),
  get: (id) => api(`/projects/${id}`),
  updateStatus: (id, status) => api(`/projects/${id}/status`, { method: 'PATCH', body: { status } }),
  comment: (id, text) => api(`/projects/${id}/comments`, { method: 'POST', body: { text } }),
  create: (body) => api('/projects', { method: 'POST', body }),
  update: (id, body) => api(`/projects/${id}`, { method: 'PUT', body }),
  // Tasks
  addTask: (id, body) => api(`/projects/${id}/tasks`, { method: 'POST', body }),
  updateTask: (id, taskId, body) => api(`/projects/${id}/tasks/${taskId}`, { method: 'PUT', body }),
  reassignTask: (id, taskId, engineerId) => api(`/projects/${id}/tasks/${taskId}/reassign`, { method: 'POST', body: { engineerId } }),
  setTaskStatus: (id, taskId, status) => api(`/projects/${id}/tasks/${taskId}/status`, { method: 'PATCH', body: { status } }),
  deleteTask: (id, taskId) => api(`/projects/${id}/tasks/${taskId}`, { method: 'DELETE' }),
};

export const ReportsAPI = {
  list: (params) => api(`/reports${qs(params)}`),
  get: (id) => api(`/reports/${id}`),
  // Daily update submit — multipart (photos + fields). `fields.payload` is JSON string of the report.
  submit: ({ fields, photos = [] }) => upload('/reports', {
    fields,
    files: photos.map((p, i) => ({ name: 'photos', uri: p.uri, type: p.type || 'image/jpeg', fileName: p.fileName || `photo_${i + 1}.jpg` })),
  }),
  setMaterial: (id, body) => api(`/reports/${id}/material`, { method: 'PATCH', body }),
};

export const MaterialsAPI = {
  list: (params) => api(`/materials${qs(params)}`),
  create: (body) => api('/materials', { method: 'POST', body }),
  markSeen: (ids) => api('/materials/seen', { method: 'PATCH', body: { ids } }),
  uploadBoq: (id, files = []) => upload(`/materials/${id}/boq`, {
    files: files.map((f, i) => ({ name: 'files', uri: f.uri, type: f.mimeType || f.type || 'application/octet-stream', fileName: f.name || `boq_${i + 1}` })),
  }),
  remove: (id) => api(`/materials/${id}`, { method: 'DELETE' }),
};

export const NotificationsAPI = {
  list: () => api('/notifications'),
  readAll: () => api('/notifications/read-all', { method: 'POST' }),
  read: (id) => api(`/notifications/${id}/read`, { method: 'POST' }),
};

export const WorkScheduleAPI = {
  list: (params) => api(`/work-schedules${qs(params)}`),
  create: (body) => api('/work-schedules', { method: 'POST', body }),
  remove: (id) => api(`/work-schedules/${id}`, { method: 'DELETE' }),
};

export const UsersAPI = {
  list: () => api('/users'),
  create: (body) => api('/users', { method: 'POST', body }),
  genPassword: () => api('/users/generate-password'),
};

export const DesignationsAPI = {
  list: () => api('/designations'),
};

// Handovers from Sales (Execution side) — Head reviews & accepts/rejects (auto-creates project).
export const HandoversAPI = {
  dashboard: () => api('/handovers/dashboard'),
  list: (params) => api(`/handovers${qs(params)}`),
  get: (id) => api(`/handovers/${id}`),
  review: (id, action, message) => api(`/handovers/${id}/review`, { method: 'POST', body: { action, message } }),
  comment: (id, message) => api(`/handovers/${id}/comments`, { method: 'POST', body: { message } }),
  notifications: () => api('/handovers/notifications'),
};

// Design requests raised to the Design team.
export const DesignRequestsAPI = {
  list: () => api('/design-requests'),
  get: (id) => api(`/design-requests/${id}`),
  create: (body) => api('/design-requests', { method: 'POST', body }),
  attach: (id, body) => api(`/design-requests/${id}/attachments`, { method: 'POST', body }),
  notifications: () => api('/design-requests/notifications'),
};
