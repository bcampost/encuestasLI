import api from "./api";

export const TeamHistoryApi = {
  // Obtener eventos del equipo
  async get(managerId) {
    const res = await api.get(`/team-history/${managerId}`);
    return res.data?.data || res.data || [];
  },

  // Guardar (alta/baja) de equipo
  async save(managerId, form) {
    const res = await api.post(`/team-history/${managerId}`, form);
    return res.data;
  },
};
