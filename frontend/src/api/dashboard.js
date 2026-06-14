import api from './client';

export const getDashboardSummary = () =>
  api.get('/dashboard/summary').then((r) => r.data);

export const getExpiringSoon = (params) =>
  api.get('/dashboard/expiring-soon', { params }).then((r) => r.data);
