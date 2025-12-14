import api from './api';

export const getAllMessages = () => api.get('/messages');
export const createMessage = (messageData) => api.post('/messages', messageData);
export const updateMessage = (id_user, id, messageData) => api.put(`/messages/${id}/${id_user}`, messageData);
export const deleteMessage = (id) => api.delete(`/messages/${id}`);
export const getMessagesByUserId = (id_user) => api.get(`/messages/${id_user}`);
