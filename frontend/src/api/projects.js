import api from './axios';

export const getProjects = (workspaceId) => api.get(`/projects?workspace=${workspaceId}`);
export const createProject = (data) => api.post('/projects', data);
export const updateProject = (id, data) => api.patch(`/projects/${id}`, data);
export const deleteProject = (id) => api.delete(`/projects/${id}`);
export const getProject = (id) => api.get(`/projects/${id}`);