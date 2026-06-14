import api from './client';

export const getItems = (params) =>
  api.get('/items', { params }).then((r) => r.data);

export const getItem = (id) =>
  api.get(`/items/${id}`).then((r) => r.data);

export const createItem = (data) =>
  api.post('/items', data).then((r) => r.data);

export const updateItem = (id, data) =>
  api.put(`/items/${id}`, data).then((r) => r.data);

export const deleteItem = (id) =>
  api.delete(`/items/${id}`);
