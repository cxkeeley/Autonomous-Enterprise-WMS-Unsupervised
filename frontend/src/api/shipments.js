import api from './client';

export const getShipments = (params) =>
  api.get('/shipments', { params }).then((r) => r.data);

export const getNextOut = (params) =>
  api.get('/shipments/next-out', { params }).then((r) => r.data);

export const createShipment = (data) =>
  api.post('/shipments', data).then((r) => r.data);

export const markShipped = (id) =>
  api.post(`/shipments/${id}/ship`).then((r) => r.data);
