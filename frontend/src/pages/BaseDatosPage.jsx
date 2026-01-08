import { useEffect, useMemo, useState } from "react";
import PageLayout from "./PageLayout";
import { ManagersApi, RocksApi, TeamHistoryApi } from "../api";
import "../styles/pro.css";
import "./BaseDatosPage.css";

function Badge({ children }) {
  return <span className="pp-badge">{children}</span>;
}

function Modal({ open, title, children, onClose, className = "" }) {
  if (!open) return null;
  return (
    <div
      className="pp-modalOverlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`pp-modal ${className}`}>
        <div className="pp-modalHeader">
          <div className="pp-modalTitle">{title}</div>
          <button className="pp-btn pp-btnGhost" onClick={onClose}>
            Cerrar
          </button>
        </div>
        <div className="pp-modalBody">{children}</div>
      </div>
    </div>
  );
}

const Tabs = { ROCAS: "rocas", EQUIPO: "equipo" };
const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

const STATUS_OPTIONS = [
  { value: "cumplio", label: "Cumplió" },
  { value: "no_cumplio", label: "No cumplió" },
];

function normalizeRockForm(rock) {
  const nowY = new Date().getFullYear();
  return {
    nombre: rock?.nombre ?? "",
    anio: Number.isFinite(Number(rock?.anio)) ? Number(rock.anio) : nowY,
    quarter: rock?.quarter ?? "Q1",
    status: rock?.status ?? "cumplio",
    es_q_anterior: !!rock?.es_q_anterior,
  };
}

export default function BaseDatosPage() {
  const [loading, setLoading] = useState(true);

  const [managers, setManagers] = useState([]);
  const [selectedManagerId, setSelectedManagerId] = useState("");
  const manager = useMemo(
    () => managers.find((m) => String(m.id) === String(selectedManagerId)) ?? null,
    [managers, selectedManagerId]
  );

  const [tab, setTab] = useState(Tabs.ROCAS);

  // Rocas
  const [rocas, setRocas] = useState([]);

  const [rocksManageOpen, setRocksManageOpen] = useState(false);
  const [rockModalOpen, setRockModalOpen] = useState(false);
  const [rockMode, setRockMode] = useState("create"); // create | edit
  const [editingRockId, setEditingRockId] = useState(null);
  const [rockForm, setRockForm] = useState(normalizeRockForm(null));
  const [savingRock, setSavingRock] = useState(false);

  // Equipo
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [lastHire, setLastHire] = useState(""); // YYYY-MM-DD
  const [lastExit, setLastExit] = useState(""); // YYYY-MM-DD
  const [teamEvents, setTeamEvents] = useState([]);
  const [savingTeam, setSavingTeam] = useState(false);

  // ===== LOADERS =====
  const refreshManagers = async () => {
    const m = await ManagersApi.list();
    setManagers(Array.isArray(m) ? m : []);
  };

  const refreshRocas = async (managerId) => {
    if (!managerId) {
      setRocas([]);
      return;
    }
    const list = await RocksApi.list({ manager_id: managerId });
    setRocas(Array.isArray(list) ? list : []);
  };

  const refreshTeam = async (managerId) => {
    if (!managerId) {
      setLastHire("");
      setLastExit("");
      setTeamEvents([]);
      return;
    }
    const data = await TeamHistoryApi.get(managerId);

    setLastHire(data?.last_hire_date ? String(data.last_hire_date).slice(0, 10) : "");
    setLastExit(data?.last_exit_date ? String(data.last_exit_date).slice(0, 10) : "");
    setTeamEvents(Array.isArray(data?.events) ? data.events : []);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await refreshManagers();
      } catch (e) {
        console.error(e);
        alert("No se pudieron cargar Gerencias.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await Promise.all([refreshRocas(selectedManagerId), refreshTeam(selectedManagerId)]);
      } catch (e) {
        console.error(e);
      }
    })();
  }, [selectedManagerId]);

  // ===== ROCAS MODALS =====
  const openCreateRock = () => {
    if (!selectedManagerId) return alert("Selecciona un gerente primero.");
    setRockMode("create");
    setEditingRockId(null);
    setRockForm(normalizeRockForm(null));
    setRockModalOpen(true);
  };

  const openEditRock = (rock) => {
    setRockMode("edit");
    setEditingRockId(rock?.id ?? null);
    setRockForm(normalizeRockForm(rock));
    setRockModalOpen(true);
  };

  const saveRock = async () => {
    if (!selectedManagerId) return;

    const nombre = String(rockForm.nombre ?? "").trim();
    const anio = Number(rockForm.anio);
    const quarter = rockForm.quarter;
    const status = rockForm.status;
    const es_q_anterior = !!rockForm.es_q_anterior;

    if (!nombre) return alert("Escribe la descripción/nombre de la roca.");
    if (!Number.isFinite(anio) || anio < 2000 || anio > 2100) return alert("Año inválido.");
    if (!QUARTERS.includes(quarter)) return alert("Quarter inválido.");
    if (!["cumplio", "no_cumplio"].includes(status)) return alert("Estatus inválido.");

    setSavingRock(true);
    try {
      const payload = {
        nombre,
        anio,
        quarter,
        status,
        es_q_anterior,
        manager_id: Number(selectedManagerId),
      };

      if (rockMode === "create") {
        await RocksApi.create(payload);
      } else {
        await RocksApi.update(editingRockId, payload);
      }

      setRockModalOpen(false);
      await refreshRocas(selectedManagerId);
    } catch (e) {
      console.error(e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.errors?.nombre?.[0] ||
        e?.response?.data?.errors?.anio?.[0] ||
        e?.response?.data?.errors?.quarter?.[0] ||
        e?.response?.data?.errors?.status?.[0] ||
        e?.response?.data?.errors?.es_q_anterior?.[0] ||
        "No se pudo guardar la roca.";
      alert(msg);
    } finally {
      setSavingRock(false);
    }
  };

  const removeRock = async (rock) => {
    if (!rock?.id) return;
    if (!confirm(`¿Eliminar esta roca?\n\n"${rock.nombre ?? ""}"`)) return;

    try {
      await RocksApi.remove(rock.id);
      await refreshRocas(selectedManagerId);
    } catch (e) {
      console.error(e);
      alert("No se pudo eliminar.");
    }
  };

  // ===== EQUIPO MODAL =====
  const openTeamModal = () => {
    if (!selectedManagerId) return alert("Selecciona un gerente primero.");
    setTeamModalOpen(true);
  };

  const saveTeam = async () => {
    if (!selectedManagerId) return;

    setSavingTeam(true);
    try {
      // ✅ IMPORTANTE: NO existe TeamHistoryApi.save()
      // aquí es upsertByManager (según tu ./api.js)
      const data = await TeamHistoryApi.upsertByManager(selectedManagerId, {
        last_hire_date: lastHire || null,
        last_exit_date: lastExit || null,
      });

      setLastHire(data?.last_hire_date ? String(data.last_hire_date).slice(0, 10) : "");
      setLastExit(data?.last_exit_date ? String(data.last_exit_date).slice(0, 10) : "");
      setTeamEvents(Array.isArray(data?.events) ? data.events : []);

      setTeamModalOpen(false);
    } catch (e) {
      console.error(e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.errors?.last_hire_date?.[0] ||
        e?.response?.data?.errors?.last_exit_date?.[0] ||
        "No se pudo guardar Equipo.";
      alert(msg);
    } finally {
      setSavingTeam(false);
    }
  };

  const years = useMemo(() => {
    const y = new Date().getFullYear();
    return [y - 1, y, y + 1, y + 2];
  }, []);

  return (
      <div className="pp-main">
        <div className="pp-header">
          <div>
            <div className="pp-title">Base de datos</div>
            <div className="pp-subtitle">
              Captura información adicional por gerente (ROCs por Quarter + historial de equipo).
            </div>
            <div className="pp-badges">
              <Badge>Rocas: {rocas.length}</Badge>
              <Badge>Equipo: {teamEvents.length}</Badge>
              {loading ? <Badge>Cargando…</Badge> : null}
            </div>
          </div>

          <div className="bd-topRight">
            <div className="bd-managerBox">
              <div className="bd-label">Gerente</div>
              <select
                className="pp-select bd-select"
                value={selectedManagerId}
                onChange={(e) => setSelectedManagerId(e.target.value)}
              >
                <option value="">— Selecciona un gerente —</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="pp-tabs bd-tabs">
              <button
                className={`pp-tab ${tab === Tabs.ROCAS ? "is-active" : ""}`}
                onClick={() => setTab(Tabs.ROCAS)}
              >
                Rocas
              </button>
              <button
                className={`pp-tab ${tab === Tabs.EQUIPO ? "is-active" : ""}`}
                onClick={() => setTab(Tabs.EQUIPO)}
              >
                Equipo
              </button>
            </div>
          </div>
        </div>

        {/* ===== ROCAS ===== */}
        {tab === Tabs.ROCAS ? (
          <div className="bd-card">
            <div className="bd-cardHeader">
              <div>
                <div className="bd-cardTitle">Rocas</div>
                <div className="bd-cardSub">
                  Administra rocas del gerente seleccionado (por año, quarter y estatus).
                </div>
              </div>
              <div className="bd-cardActions">
                <button className="pp-btn pp-btnGhost" onClick={() => setRocksManageOpen(true)}>
                  Editar rocas
                </button>
                <button className="pp-btn pp-btnPrimary" onClick={openCreateRock}>
                  + Agregar roca
                </button>
              </div>
            </div>

            <div className="bd-table">
              <div className="bd-tr bd-th">
                <div>Roca / Descripción</div>
                <div>Año</div>
                <div>Quarter</div>
                <div>Estatus</div>
                <div>Q anterior</div>
                <div className="bd-actionsCol">Acciones</div>
              </div>

              {rocas.map((r) => (
                <div key={r.id} className="bd-tr">
                  <div className="bd-strong">{r.nombre ?? "-"}</div>
                  <div>{r.anio ?? "-"}</div>
                  <div>{r.quarter ?? "-"}</div>
                  <div>
                    <span className={`bd-pill ${r.status === "cumplio" ? "is-ok" : "is-bad"}`}>
                      {r.status === "cumplio" ? "Cumplió" : "No cumplió"}
                    </span>
                  </div>
                  <div>{r.es_q_anterior ? "Sí" : "No"}</div>
                  <div className="bd-actionsCol">
                    <button className="pp-btn pp-btnGhost" onClick={() => openEditRock(r)}>
                      Editar
                    </button>
                    <button className="pp-btn pp-btnDanger" onClick={() => removeRock(r)}>
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}

              {!selectedManagerId ? (
                <div className="bd-empty">Selecciona un gerente para ver sus rocas.</div>
              ) : rocas.length === 0 ? (
                <div className="bd-empty">No hay rocas registradas.</div>
              ) : null}
            </div>
          </div>
        ) : (
          /* ===== EQUIPO ===== */
          <div className="bd-card">
            <div className="bd-cardHeader">
              <div>
                <div className="bd-cardTitle">Equipo</div>
                <div className="bd-cardSub">Registra últimas altas/bajas y revisa el historial.</div>
              </div>
              <div className="bd-cardActions">
                <button className="pp-btn pp-btnGhost" onClick={() => setHistoryOpen(true)}>
                  Historial
                </button>
                <button className="pp-btn pp-btnPrimary" onClick={openTeamModal}>
                  Editar equipo
                </button>
              </div>
            </div>

            {!selectedManagerId ? (
              <div className="bd-empty">Selecciona un gerente para capturar información.</div>
            ) : (
              <div className="bd-teamGrid">
                <div className="bd-kv">
                  <div className="bd-k">Última alta</div>
                  <div className="bd-v">{lastHire || "—"}</div>
                </div>
                <div className="bd-kv">
                  <div className="bd-k">Última baja</div>
                  <div className="bd-v">{lastExit || "—"}</div>
                </div>
                <div className="bd-kv">
                  <div className="bd-k">Eventos</div>
                  <div className="bd-v">{teamEvents.length}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===== MODAL: ADMIN ROCAS ===== */}
        <Modal
          open={rocksManageOpen}
          title={`Administrar rocas${manager ? ` — ${manager.nombre}` : ""}`}
          onClose={() => setRocksManageOpen(false)}
          className="bd-modalWide"
        >
          <div className="bd-modalTopActions">
            <button className="pp-btn pp-btnPrimary" onClick={openCreateRock}>
              + Agregar roca
            </button>
          </div>

          <div className="bd-table bd-tableInModal">
            <div className="bd-tr bd-th">
              <div>Roca / Descripción</div>
              <div>Año</div>
              <div>Quarter</div>
              <div>Estatus</div>
              <div>Q anterior</div>
              <div className="bd-actionsCol">Acciones</div>
            </div>

            {rocas.map((r) => (
              <div key={r.id} className="bd-tr">
                <div className="bd-strong">{r.nombre ?? "-"}</div>
                <div>{r.anio ?? "-"}</div>
                <div>{r.quarter ?? "-"}</div>
                <div>
                  <span className={`bd-pill ${r.status === "cumplio" ? "is-ok" : "is-bad"}`}>
                    {r.status === "cumplio" ? "Cumplió" : "No cumplió"}
                  </span>
                </div>
                <div>{r.es_q_anterior ? "Sí" : "No"}</div>
                <div className="bd-actionsCol">
                  <button
                    className="pp-btn pp-btnGhost"
                    onClick={() => {
                      setRocksManageOpen(false);
                      openEditRock(r);
                    }}
                  >
                    Editar
                  </button>
                  <button className="pp-btn pp-btnDanger" onClick={() => removeRock(r)}>
                    Eliminar
                  </button>
                </div>
              </div>
            ))}

            {rocas.length === 0 ? <div className="bd-empty">No hay rocas registradas.</div> : null}
          </div>
        </Modal>

        {/* ===== MODAL: FORM ROCA ===== */}
        <Modal
          open={rockModalOpen}
          title={rockMode === "create" ? "Agregar roca" : "Editar roca"}
          onClose={() => setRockModalOpen(false)}
          className="bd-modalWide"
        >
          <div className="bd-formGrid">
            <div className="pp-field bd-span2">
              <div className="pp-label">Roca / Descripción</div>
              <input
                className="pp-input"
                value={rockForm.nombre}
                onChange={(e) => setRockForm((p) => ({ ...p, nombre: e.target.value }))}
                placeholder="Ej. Roca 1 / Mejorar proceso / etc."
              />
            </div>

            <div className="pp-field">
              <div className="pp-label">Año</div>
              <select
                className="pp-select"
                value={rockForm.anio}
                onChange={(e) => setRockForm((p) => ({ ...p, anio: Number(e.target.value) }))}
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="pp-field">
              <div className="pp-label">Quarter</div>
              <select
                className="pp-select"
                value={rockForm.quarter}
                onChange={(e) => setRockForm((p) => ({ ...p, quarter: e.target.value }))}
              >
                {QUARTERS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </div>

            <div className="pp-field">
              <div className="pp-label">Estatus</div>
              <select
                className="pp-select"
                value={rockForm.status}
                onChange={(e) => setRockForm((p) => ({ ...p, status: e.target.value }))}
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="pp-field bd-check">
              <label className="bd-checkRow">
                <input
                  type="checkbox"
                  checked={!!rockForm.es_q_anterior}
                  onChange={(e) => setRockForm((p) => ({ ...p, es_q_anterior: e.target.checked }))}
                />
                <span>
                  Marcar como <b>“Q anterior”</b> (aparece en “ROCs del departamento Q anterior”)
                </span>
              </label>
            </div>
          </div>

          <div className="bd-modalFooter">
            <button className="pp-btn pp-btnGhost" onClick={() => setRockModalOpen(false)}>
              Cancelar
            </button>
            <button className="pp-btn pp-btnPrimary" disabled={savingRock} onClick={saveRock}>
              {savingRock ? "Guardando…" : "Guardar cambios"}
            </button>
          </div>
        </Modal>

        {/* ===== MODAL: EDITAR EQUIPO ===== */}
        <Modal
          open={teamModalOpen}
          title={`Editar equipo${manager ? ` — ${manager.nombre}` : ""}`}
          onClose={() => setTeamModalOpen(false)}
          className="bd-modalWide"
        >
          {!selectedManagerId ? (
            <div className="bd-empty">Selecciona un gerente.</div>
          ) : (
            <>
              <div className="bd-formGrid">
                <div className="pp-field">
                  <div className="pp-label">Última alta</div>
                  <input
                    className="pp-input"
                    type="date"
                    value={lastHire}
                    onChange={(e) => setLastHire(e.target.value)}
                  />
                </div>

                <div className="pp-field">
                  <div className="pp-label">Última baja</div>
                  <input
                    className="pp-input"
                    type="date"
                    value={lastExit}
                    onChange={(e) => setLastExit(e.target.value)}
                  />
                </div>
              </div>

              <div className="bd-modalFooter">
                <button className="pp-btn pp-btnGhost" onClick={() => setTeamModalOpen(false)}>
                  Cancelar
                </button>
                <button className="pp-btn pp-btnPrimary" disabled={savingTeam} onClick={saveTeam}>
                  {savingTeam ? "Guardando…" : "Guardar cambios"}
                </button>
              </div>
            </>
          )}
        </Modal>

        {/* ===== MODAL: HISTORIAL ===== */}
        <Modal
          open={historyOpen}
          title={`Historial de equipo${manager ? ` — ${manager.nombre}` : ""}`}
          onClose={() => setHistoryOpen(false)}
        >
          {!selectedManagerId ? (
            <div className="bd-empty">Selecciona un gerente.</div>
          ) : teamEvents.length === 0 ? (
            <div className="bd-empty">Sin historial registrado.</div>
          ) : (
            <div className="bd-historyList">
              {teamEvents.map((ev, idx) => (
                <div key={idx} className="bd-historyRow">
                  <div className="bd-historyLabel">{ev.label}</div>
                  <div className="bd-historyDate">{String(ev.date).slice(0, 10)}</div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      </div>
  );
}
