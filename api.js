import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000',
  withCredentials: true,
});

export const checkAuthStatus = () => api.get('/auth/status');
export const googleAuth = () => '/auth/google';
export const getUpcomingAppointments = () => api.get('/api/appointments/upcoming');
export const getAvailableSlots = (date) => api.get('/api/appointments/slots', { params: { date } });
export const bookAppointment = (data) => api.post('/api/appointments/book', data);
export const cancelAppointment = (id) => api.delete(`/api/appointments/${id}`);
export const sendAIMessage = (message, history) => api.post('/api/ai/chat', { message, history });

export default api;
