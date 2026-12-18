import api from './axios';

export const generateTaskBreakdown = (goal) => api.post('/ai/breakdown', { goal });
