import api from './axios';

export const getResources = (workspaceId, params = {}) => {
  const query = new URLSearchParams({ workspace: workspaceId, ...params });
  return api.get(`/resources?${query}`);
};
export const getFolders = (workspaceId) => api.get(`/resources/folders?workspace=${workspaceId}`);
export const uploadFile = (formData) => api.post('/resources/file', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
});
export const saveLink = (data) => api.post('/resources/link', data);
export const saveSnippet = (data) => api.post('/resources/snippet', data);
export const updateResource = (id, data) => api.patch(`/resources/${id}`, data);
export const deleteResource = (id) => api.delete(`/resources/${id}`);