import axios from "axios";

// ✅ Ajusta si tu backend está en otro host/puerto
const api = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  headers: { "Content-Type": "application/json" },
});

// Helpers para tu backend (a veces devuelve {data: ...})
const unwrap = (res) => res?.data?.data ?? res?.data ?? null;

export const QuestionsApi = {
  async list() {
    const res = await api.get("/questions");
    return unwrap(res) ?? [];
  },
  async create(payload) {
    const res = await api.post("/questions", payload);
    return unwrap(res);
  },
  async update(id, payload) {
    const res = await api.put(`/questions/${id}`, payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await api.delete(`/questions/${id}`);
    return unwrap(res);
  },
};

export const AreasApi = {
  async list() {
    const res = await api.get("/areas");
    return unwrap(res) ?? [];
  },
  async create(payload) {
    const res = await api.post("/areas", payload);
    return unwrap(res);
  },
  async update(id, payload) {
    const res = await api.put(`/areas/${id}`, payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await api.delete(`/areas/${id}`);
    return unwrap(res);
  },
};

export const ManagersApi = {
  async list() {
    const res = await api.get("/managers");
    return unwrap(res) ?? [];
  },
  async create(payload) {
    const res = await api.post("/managers", payload);
    return unwrap(res);
  },
  async update(id, payload) {
    const res = await api.put(`/managers/${id}`, payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await api.delete(`/managers/${id}`);
    return unwrap(res);
  },
};

export const EvaluationsApi = {
  async list(params = {}) {
    const res = await api.get("/evaluations", { params });
    return unwrap(res) ?? [];
  },
  async create(payload) {
    const res = await api.post("/evaluations", payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await api.delete(`/evaluations/${id}`);
    return unwrap(res);
  },
};

export const RocksApi = {
  async list(params = {}) {
    const res = await api.get("/rocks", { params });
    return unwrap(res) ?? [];
  },
  async create(payload) {
    const res = await api.post("/rocks", payload);
    return unwrap(res);
  },
  async update(id, payload) {
    const res = await api.put(`/rocks/${id}`, payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await api.delete(`/rocks/${id}`);
    return unwrap(res);
  },
};

// ✅ AQUÍ queda TeamHistoryApi (SIN carpeta src/api/)
export const TeamHistoryApi = {
  async get(managerId) {
    const res = await api.get(`/team-history/${managerId}`);
    return unwrap(res);
  },

  async upsertByManager(managerId, payload) {
    const res = await api.put(`/team-history/${managerId}`, payload);
    return unwrap(res);
  },
};

export default api;
