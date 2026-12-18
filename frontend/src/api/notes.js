import api from './axios';

export const getNotes = (workspaceId) => api.get(`/notes?workspace=${workspaceId}`);
export const createNote = (data) => api.post('/notes', data);
export const getNote = (id) => api.get(`/notes/${id}`);
export const updateNote = (id, data) => api.patch(`/notes/${id}`, data);
export const deleteNote = (id) => api.delete(`/notes/${id}`);