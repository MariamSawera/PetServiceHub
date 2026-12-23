import api from '../../../lib/axios';

export const submitContactMessage = (payload) => api.post('/api/contact', payload);
