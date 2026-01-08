// frontend/src/pages/GerenciasPage.jsx

import { useEffect, useMemo, useState } from "react";
import { AreasApi, ManagersApi } from "../api";
import "../styles/pro.css";

function Badge({ children }) {
  return <span className="pp-badge">{children}</span>;
}

function Modal({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div
      className="pp-modalOverlay"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="pp-modal">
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

const Tabs = { AREAS: "areas", MANAGERS: "managers" };

const looksLikeEmail = (value) => {
  const v = (value ?? "").trim();
  if (!v) return true; // vacío permitido
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
};

const extractLaravelErrors = (err) => {
  const data = err?.response?.data;
  const errors = data?.errors;
  if (!errors || typeof errors !== "object") return null;

  const lines = [];
  for (const [field, msgs] of Object.entries(errors)) {
    if (Array.isArray(msgs)) msgs.forEach((m) => lines.push(`${field}: ${m}`));
    else lines.push(`${field}: ${String(msgs)}`);
  }
  return lines.length ? lines.join("\n") : null;
};

export default function GerenciasPage() {
  const [tab, setTab] = useState(Tabs.AREAS);

  const [areas, setAreas] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [entity, setEntity] = useState("area"); // area | manager
  const [mode, setMode] = useState("create"); // create | edit
  const [editingId, setEditingId] = useState(null);

  const [areaForm, setAreaForm] = useState({ nombre: "", activa: true });

  const [managerForm, setManagerForm] = useState({
    nombre: "",
    email: "",
    activo: true,
    area_ids: [],
  });

  const refresh = async () => {
    setLoading(true);
    try {
      const [a, m] = await Promise.all([AreasApi.list(), ManagersApi.list()]);
      setAreas(a);
      setManagers(m);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh().catch((e) => {
      console.error(e);
      alert("No se pudo cargar Gerencias.");
      setLoading(false);
    });
  }, []);

  const areaOptions = useMemo(() => areas.filter((a) => a.activa), [areas]);

  // Areas
  const openCreateArea = () => {
    setEntity("area");
    setMode("create");
    setEditingId(null);
    setAreaForm({ nombre: "", activa: true });
    setModalOpen(true);
  };

  const openEditArea = (a) => {
    setEntity("area");
    setMode("edit");
    setEditingId(a.id);
    setAreaForm({ nombre: a.nombre, activa: a.activa });
    setModalOpen(true);
  };

  const saveArea = async () => {
    const nombre = areaForm.nombre.trim();
    if (!nombre) return alert("Escribe el nombre del área.");

    try {
      if (mode === "create") await AreasApi.create({ ...areaForm, nombre });
      else await AreasApi.update(editingId, { ...areaForm, nombre });

      setModalOpen(false);
      await refresh();
    } catch (e) {
      console.error(e);
      alert("Error guardando el área.");
    }
  };

  const removeArea = async (id) => {
    const a = areas.find((x) => x.id === id);
    if (!a) return;
    if (!confirm(`¿Eliminar el área "${a.nombre}"?`)) return;

    try {
      await AreasApi.remove(id);
      await refresh();
    } catch (e) {
      console.error(e);
      alert("No se pudo eliminar. Si está asignada a un gerente, quita la asignación primero.");
    }
  };

  // Managers
  const openCreateManager = () => {
    setEntity("manager");
    setMode("create");
    setEditingId(null);
    setManagerForm({ nombre: "", email: "", activo: true, area_ids: [] });
    setModalOpen(true);
  };

  const openEditManager = (m) => {
    setEntity("manager");
    setMode("edit");
    setEditingId(m.id);
    setManagerForm({
      nombre: m.nombre ?? "",
      email: m.email ?? "",
      activo: typeof m.activo === "boolean" ? m.activo : true,
      area_ids: (m.areas ?? []).map((x) => x.id),
    });
    setModalOpen(true);
  };

  const saveManager = async () => {
    const nombre = managerForm.nombre.trim();
    const emailTrim = managerForm.email.trim();
    const email = emailTrim ? emailTrim : null;

    if (!nombre) return alert("Escribe el nombre del gerente.");
    if (managerForm.area_ids.length === 0) return alert("Asigna al menos 1 área.");
    if (!looksLikeEmail(emailTrim)) return alert("El email no es válido (o déjalo vacío).");

    const payload = { ...managerForm, nombre, email };

    try {
      if (mode === "create") await ManagersApi.create(payload);
      else await ManagersApi.update(editingId, payload);

      setModalOpen(false);
      await refresh();
    } catch (e) {
      console.error(e);
      const laravelMsg = extractLaravelErrors(e);
      alert(laravelMsg || "Error guardando el gerente.");
    }
  };

  const removeManager = async (id) => {
    const m = managers.find((x) => x.id === id);
    if (!m) return;
    if (!confirm(`¿Eliminar al gerente "${m.nombre}"?`)) return;

    try {
      await ManagersApi.remove(id);
      await refresh();
    } catch (e) {
      console.error(e);
      alert("No se pudo eliminar.");
    }
  };

  return (
    <>
      <div className="pp-header">
        <div>
          <div className="pp-title">Gerencias</div>
          <div className="pp-subtitle">
            Primero crea áreas, luego asigna áreas a gerentes (un gerente puede tener varias).
          </div>
          <div className="pp-badges">
            <Badge>Áreas: {areas.length}</Badge>
            <Badge>Gerentes: {managers.length}</Badge>
            {loading ? <Badge>Cargando…</Badge> : null}
          </div>
        </div>

        <div>
          {tab === Tabs.AREAS ? (
            <button className="pp-btn pp-btnPrimary" onClick={openCreateArea}>
              + Nueva área
            </button>
          ) : (
            <button className="pp-btn pp-btnPrimary" onClick={openCreateManager}>
              + Nuevo gerente
            </button>
          )}
        </div>
      </div>

      <div className="pp-toolbar">
        <div className="pp-toolbarLeft">
          <div className="pp-tabs">
            <button
              className={`pp-tab ${tab === Tabs.AREAS ? "is-active" : ""}`}
              onClick={() => setTab(Tabs.AREAS)}
              type="button"
            >
              Áreas
            </button>
            <button
              className={`pp-tab ${tab === Tabs.MANAGERS ? "is-active" : ""}`}
              onClick={() => setTab(Tabs.MANAGERS)}
              type="button"
            >
              Gerentes
            </button>
          </div>
        </div>
      </div>

      {tab === Tabs.AREAS ? (
        <div className="pp-grid">
          {areas.map((a) => (
            <div key={a.id} className="pp-card">
              <div className="pp-cardTop">
                <div>
                  <div className="pp-cardTitle">{a.nombre}</div>
                  <div className="pp-cardMeta">
                    {a.activa ? <Badge>Activa</Badge> : <Badge>Inactiva</Badge>}
                  </div>
                </div>

                <div className="pp-cardActions">
                  <button className="pp-btn pp-btnGhost" onClick={() => openEditArea(a)}>
                    Editar
                  </button>
                  <button className="pp-btn pp-btnDanger" onClick={() => removeArea(a.id)}>
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="pp-grid">
          {managers.map((m) => (
            <div key={m.id} className="pp-card">
              <div className="pp-cardTop">
                <div>
                  <div className="pp-cardTitle">{m.nombre}</div>
                  <div className="pp-cardMeta">
                    {typeof m.activo === "boolean" ? (
                      m.activo ? <Badge>Activo</Badge> : <Badge>Inactivo</Badge>
                    ) : null}
                    {m.email ? <Badge>{m.email}</Badge> : <Badge>Sin email</Badge>}
                  </div>

                  {Array.isArray(m.areas) && m.areas.length ? (
                    <div className="pp-cardMeta" style={{ marginTop: 8 }}>
                      <span style={{ opacity: 0.8, marginRight: 8 }}>Áreas:</span>
                      {m.areas.map((a) => (
                        <Badge key={a.id}>{a.nombre}</Badge>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="pp-cardActions">
                  <button className="pp-btn pp-btnGhost" onClick={() => openEditManager(m)}>
                    Editar
                  </button>
                  <button className="pp-btn pp-btnDanger" onClick={() => removeManager(m.id)}>
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={
          entity === "area"
            ? mode === "create"
              ? "Nueva área"
              : "Editar área"
            : mode === "create"
              ? "Nuevo gerente"
              : "Editar gerente"
        }
        onClose={() => setModalOpen(false)}
      >
        {entity === "area" ? (
          <>
            <div className="pp-field">
              <div className="pp-fieldLabel">Nombre</div>
              <input
                className="pp-input"
                value={areaForm.nombre}
                onChange={(e) => setAreaForm((p) => ({ ...p, nombre: e.target.value }))}
                placeholder="Ej. Ingeniería"
              />
            </div>

            <label className="pp-check">
              <input
                type="checkbox"
                checked={areaForm.activa}
                onChange={(e) => setAreaForm((p) => ({ ...p, activa: e.target.checked }))}
              />
              <span>Área activa</span>
            </label>

            <div className="pp-modalActions">
              <button className="pp-btn pp-btnGhost" onClick={() => setModalOpen(false)}>
                Cancelar
              </button>
              <button className="pp-btn pp-btnPrimary" onClick={saveArea}>
                Guardar
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="pp-grid2">
              <div className="pp-field">
                <div className="pp-fieldLabel">Nombre</div>
                <input
                  className="pp-input"
                  value={managerForm.nombre}
                  onChange={(e) => setManagerForm((p) => ({ ...p, nombre: e.target.value }))}
                  placeholder="Ej. Juan Pérez"
                />
              </div>

              <div className="pp-field">
                <div className="pp-fieldLabel">Email (opcional)</div>
                <input
                  className="pp-input"
                  value={managerForm.email}
                  onChange={(e) => setManagerForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="correo@empresa.com"
                />
              </div>
            </div>

            <div className="pp-field">
              <div className="pp-fieldLabel">Áreas asignadas (1 o más)</div>

              <div className="pp-chipRow">
                {areaOptions.map((a) => {
                  const selected = managerForm.area_ids.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      className={`pp-chip ${selected ? "is-selected" : ""}`}
                      onClick={() => {
                        setManagerForm((p) => {
                          const exists = p.area_ids.includes(a.id);
                          const next = exists
                            ? p.area_ids.filter((x) => x !== a.id)
                            : [...p.area_ids, a.id];
                          return { ...p, area_ids: next };
                        });
                      }}
                      title={selected ? "Quitar" : "Agregar"}
                    >
                      {selected ? "✓ " : ""}
                      {a.nombre}
                    </button>
                  );
                })}
              </div>

              <div className="pp-chipHint">
                Haz click para seleccionar/deseleccionar áreas (sin Ctrl).
              </div>
            </div>

            <label className="pp-check">
              <input
                type="checkbox"
                checked={managerForm.activo}
                onChange={(e) => setManagerForm((p) => ({ ...p, activo: e.target.checked }))}
              />
              <span>Gerente activo</span>
            </label>

            <div className="pp-modalActions">
              <button className="pp-btn pp-btnGhost" onClick={() => setModalOpen(false)}>
                Cancelar
              </button>
              <button className="pp-btn pp-btnPrimary" onClick={saveManager}>
                Guardar
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
