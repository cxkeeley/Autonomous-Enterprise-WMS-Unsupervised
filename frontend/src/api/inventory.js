import api from './client';

export const getInventory = (params) =>
  api.get('/inventory', { params }).then((r) => r.data);

export const getInventoryRecord = (id) =>
  api.get(`/inventory/${id}`).then((r) => r.data);

export const createInventory = (data) =>
  api.post('/inventory', data).then((r) => r.data);

export const updateInventory = (id, data) =>
  api.put(`/inventory/${id}`, data).then((r) => r.data);

export const moveInventory = (id, data) =>
  api.post(`/inventory/${id}/move`, data).then((r) => r.data);

export const deleteInventory = (id) =>
  api.delete(`/inventory/${id}`);
