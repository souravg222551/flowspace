import api from './axios';

export const extractTasks = (text, today) => api.post('/planner/extract', { text, today });
export const confirmTasks = (text, tasks) => api.post('/planner/confirm', { text, tasks });
export const getPlan = (today) => api.get('/planner/plan', { params: { today } });
export const logWork = (taskId, minutes, today) => api.post('/planner/log', { taskId, minutes, today });
export const updatePlannerSettings = (data) => api.patch('/planner/settings', data);
