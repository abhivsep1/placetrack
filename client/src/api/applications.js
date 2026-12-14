import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000 });

// Turn any axios error into a readable message (+ field errors if the API sent them)
export function toErrorInfo(err) {
  if (err.response) {
    return {
      message: err.response.data?.message || `Request failed (${err.response.status})`,
      fieldErrors: Object.fromEntries((err.response.data?.errors || []).map((e) => [e.field, e.message])),
    };
  }
  if (err.request) return { message: 'Cannot reach the server. Is the API running?', fieldErrors: {} };
  return { message: err.message, fieldErrors: {} };
}

export const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'];

export const getApplications = (params) => api.get('/applications', { params }).then((r) => r.data.data);
export const getStats = () => api.get('/applications/stats').then((r) => r.data.data);
export const createApplication = (data) => api.post('/applications', data).then((r) => r.data.data);
export const updateApplication = (id, data) => api.put(`/applications/${id}`, data).then((r) => r.data.data);
export const deleteApplication = (id) => api.delete(`/applications/${id}`).then((r) => r.data);
