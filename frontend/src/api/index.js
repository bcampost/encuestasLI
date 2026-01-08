import axios from "axios";

const http = axios.create({
  baseURL: "http://127.0.0.1:8000/api",
  headers: { "Content-Type": "application/json" },
});

// Soporta respuestas tipo:
// { data: [...] }  ó  { data: { value: [...] } }  ó  { ... }
function unwrap(res) {
  const d = res?.data;
  if (d?.data?.value) return d.data.value;
  if (d?.data) return d.data;
  return d;
}

export const ManagersApi = {
  async list() {
    const res = await http.get("/managers");
    return unwrap(res);
  },
  async create(payload) {
    const res = await http.post("/managers", payload);
    return unwrap(res);
  },
  async update(id, payload) {
    const res = await http.put(`/managers/${id}`, payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await http.delete(`/managers/${id}`);
    return unwrap(res);
  },
};

export const QuestionsApi = {
  async list() {
    const res = await http.get("/questions");
    return unwrap(res);
  },
  async create(payload) {
    const res = await http.post("/questions", payload);
    return unwrap(res);
  },
  async update(id, payload) {
    const res = await http.put(`/questions/${id}`, payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await http.delete(`/questions/${id}`);
    return unwrap(res);
  },
};

export const EvaluationsApi = {
  async list(params = {}) {
    const res = await http.get("/evaluations", { params });
    return unwrap(res);
  },
  async create(payload) {
    const res = await http.post("/evaluations", payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await http.delete(`/evaluations/${id}`);
    return unwrap(res);
  },
};

export const RocksApi = {
  async list(params = {}) {
    const res = await http.get("/rocks", { params });
    return unwrap(res);
  },
  async create(payload) {
    const res = await http.post("/rocks", payload);
    return unwrap(res);
  },
  async update(id, payload) {
    const res = await http.put(`/rocks/${id}`, payload);
    return unwrap(res);
  },
  async remove(id) {
    const res = await http.delete(`/rocks/${id}`);
    return unwrap(res);
  },
};

// ✅ TEAM HISTORY (Equipo) — IMPORTANTE: aquí vive getByManager()
export const TeamHistoryApi = {
  async getByManager(managerId) {
    const res = await http.get(`/team-history/${managerId}`);
    return unwrap(res);
  },
  async saveByManager(managerId, payload) {
    // PUT para “upsert”
    const res = await http.put(`/team-history/${managerId}`, payload);
    return unwrap(res);
  },
};
