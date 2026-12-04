import http from './http';

export const recordService = {
  getAll: async () => (await http.get('/records')).data,
  create: async (record) => (await http.post('/records', record)).data,
  update: async (record) => { await http.put(`/records/${record.id}`, record); return record; },
  remove: async (id) => { await http.delete(`/records/${id}`); return id; }
};
