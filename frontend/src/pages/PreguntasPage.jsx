import { useEffect, useMemo, useState } from "react";
import { QuestionsApi } from "../api";
import "./PreguntasPage.css";

const uid = () => crypto?.randomUUID?.() ?? String(Date.now() + Math.random());

const QuestionType = {
  RATING_1_10: "rating_1_10",
  OPEN_TEXT: "open_text",
};

// ✅ report_type en MINÚSCULAS (como lo valida Laravel)
const ReportType = {
  KPI: "kpi",
  EOS: "eos",
};

const KPI = {
  FRANCO: "franco",
  LIDER: "lider",
  PROACTIVO: "proactivo",
  EFECTIVO: "efectivo",
};

const KPI_LABEL = {
  [KPI.FRANCO]: "Franco y transparente",
  [KPI.LIDER]: "Buen líder",
  [KPI.PROACTIVO]: "Proactivo",
  [KPI.EFECTIVO]: "Efectivo",
};

// ✅ mismas llaves/labels que usas en el reporte (EOS_KEYS)
const EOS_KEYS = [
  "Procesos Definidos / Claros",
  "Roles Definidos en el Equipo",
  "Toma Decisiones Objetivas",
  "Oportunidad de Crecimiento",
  "Reuniones 1 a 1",
  "Juntas de Pulso",
  "Actitud de Servicio",
];

const typeLabel = (t) =>
  t === QuestionType.RATING_1_10 ? "Calificación (1–10)" : "Respuesta abierta";

function Badge({ children }) {
  return <span className="pp-badge">{children}</span>;
}

function Modal({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div
      className="pp-modalOverlay"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pp-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pp-modalHeader">
          <div style={{ fontWeight: 950 }}>{title}</div>
          <button className="pp-btn pp-btnGhost" onClick={onClose}>
            Cerrar
          </button>
        </div>
        <div className="pp-modalBody">{children}</div>
      </div>
    </div>
  );
}

function Preview({ type }) {
  if (type === QuestionType.RATING_1_10) {
    return (
      <div className="pp-previewGrid">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <span key={n} className="pp-previewChip">
            {n}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="pp-previewHint">Respuesta abierta (ejemplo):</div>
      <div className="pp-previewTextSkeleton">
        <div className="pp-skel w70" />
        <div className="pp-skel w55" />
        <div className="pp-skel w62" />
      </div>
    </div>
  );
}

export default function PreguntasPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    titulo: "",
    tipo: QuestionType.RATING_1_10,
    activa: true,

    // ✅ por default KPI
    report_type: ReportType.KPI,
    kpi_key: KPI.FRANCO,
    eos_key: EOS_KEYS[0],
  });

  const fetchAll = async () => {
    setLoading(true);
    try {
      const data = await QuestionsApi.list();
      setItems(data);
    } catch (e) {
      console.error(e);
      alert("No se pudieron cargar preguntas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      titulo: "",
      tipo: QuestionType.RATING_1_10,
      activa: true,
      report_type: ReportType.KPI,
      kpi_key: KPI.FRANCO,
      eos_key: EOS_KEYS[0],
    });
    setModalOpen(true);
  };

  const openEdit = (q) => {
    const tipo = q.tipo ?? QuestionType.RATING_1_10;
    const rt = (q.report_type ?? ReportType.KPI).toLowerCase();

    setEditingId(q.id);
    setForm({
      titulo: q.titulo ?? "",
      tipo,
      activa: !!q.activa,

      report_type: tipo === QuestionType.OPEN_TEXT ? ReportType.EOS : rt,
      kpi_key: rt === ReportType.KPI ? (q.kpi_key ?? KPI.FRANCO) : KPI.FRANCO,
      eos_key: rt === ReportType.EOS ? (q.eos_key ?? EOS_KEYS[0]) : EOS_KEYS[0],
    });
    setModalOpen(true);
  };

  const save = async () => {
    const titulo = String(form.titulo ?? "").trim();
    if (!titulo) return alert("Escribe el título de la pregunta.");

    const tipo = form.tipo ?? QuestionType.RATING_1_10;
    const report_type =
      tipo === QuestionType.OPEN_TEXT
        ? ReportType.EOS
        : (form.report_type ?? ReportType.KPI).toLowerCase();

    const payload = {
      titulo,
      tipo,
      activa: !!form.activa,

      report_type,
      kpi_key: report_type === ReportType.KPI ? form.kpi_key : null,
      eos_key: report_type === ReportType.EOS ? form.eos_key : null,

      // categoria ya no se usa:
      categoria: null,
    };

    try {
      if (editingId) {
        const updated = await QuestionsApi.update(editingId, payload);
        setItems((prev) =>
          prev.map((x) => (String(x.id) === String(editingId) ? updated : x))
        );
      } else {
        const created = await QuestionsApi.create(payload);
        setItems((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (e) {
      console.error(e);

      // ✅ muestra el mensaje real del backend en 422
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.errors?.report_type?.[0] ||
        e?.response?.data?.errors?.kpi_key?.[0] ||
        e?.response?.data?.errors?.eos_key?.[0] ||
        "No se pudo guardar la pregunta.";

      alert(msg);
    }
  };

  const remove = async (id) => {
    const q = items.find((x) => String(x.id) === String(id));
    if (!q) return;
    if (!confirm(`¿Eliminar esta pregunta?\n\n"${q.titulo}"`)) return;

    try {
      await QuestionsApi.remove(id);
      setItems((prev) => prev.filter((x) => String(x.id) !== String(id)));
    } catch (e) {
      console.error(e);
      alert("No se pudo eliminar.");
    }
  };

  const toggleActive = async (q) => {
    try {
      const tipo = q.tipo ?? QuestionType.RATING_1_10;
      const rt = (q.report_type ?? ReportType.KPI).toLowerCase();

      const payload = {
        titulo: q.titulo,
        tipo,
        activa: !q.activa,

        report_type: tipo === QuestionType.OPEN_TEXT ? ReportType.EOS : rt,
        kpi_key: rt === ReportType.KPI ? (q.kpi_key ?? null) : null,
        eos_key: rt === ReportType.EOS ? (q.eos_key ?? null) : null,
        categoria: null,
      };

      const updated = await QuestionsApi.update(q.id, payload);
      setItems((prev) => prev.map((x) => (String(x.id) === String(q.id) ? updated : x)));
    } catch (e) {
      console.error(e);
      alert("No se pudo actualizar.");
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((x) => (filterType === "all" ? true : x.tipo === filterType))
      .filter((x) => {
        if (!q) return true;
        return String(x.titulo ?? "").toLowerCase().includes(q);
      });
  }, [items, query, filterType]);

  const total = items.length;
  const totalActivas = items.filter((x) => x.activa).length;

  return (
    <>
      <div className="pp-main">
        <div className="pp-header">
          <div>
            <div className="pp-title">Preguntas</div>
            <div className="pp-subtitle">Administra preguntas de evaluación (1–10 o abiertas).</div>
            <div className="pp-badges">
              <Badge>Total: {total}</Badge>
              <Badge>Activas: {totalActivas}</Badge>
              {loading ? <Badge>Cargando…</Badge> : null}
            </div>
          </div>

          <div>
            <button className="pp-btn pp-btnPrimary" onClick={openCreate}>
              + Nueva pregunta
            </button>
          </div>
        </div>

        <div className="pp-toolbar">
          <div className="pp-toolbarLeft">
            <input
              className="pp-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar pregunta…"
            />
            <select
              className="pp-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{ maxWidth: 220 }}
            >
              <option value="all">Todas</option>
              <option value={QuestionType.RATING_1_10}>Calificación (1–10)</option>
              <option value={QuestionType.OPEN_TEXT}>Abiertas</option>
            </select>
          </div>
          <div className="pp-toolbarRight">{filtered.length} resultados</div>
        </div>

        <div className="pp-list">
          {filtered.map((q) => (
            <div key={q.id ?? uid()} className="pp-card">
              <div className="pp-cardTop">
                <div>
                  <div className="pp-cardTitle">{q.titulo}</div>
                  <div className="pp-cardMeta">
                    <Badge>{typeLabel(q.tipo)}</Badge>
                    <Badge>{q.activa ? "Activa" : "Inactiva"}</Badge>
                    {q.report_type ? <Badge>{String(q.report_type).toUpperCase()}</Badge> : null}
                    {q.kpi_key ? <Badge>KPI: {KPI_LABEL[q.kpi_key] ?? q.kpi_key}</Badge> : null}
                    {q.eos_key ? <Badge>EOS: {q.eos_key}</Badge> : null}
                  </div>
                </div>
                <div className="pp-cardActions">
                  <button className="pp-btn pp-btnGhost" onClick={() => openEdit(q)}>
                    Editar
                  </button>
                  <button className="pp-btn pp-btnGhost" onClick={() => toggleActive(q)}>
                    {q.activa ? "Desactivar" : "Activar"}
                  </button>
                  <button className="pp-btn pp-btnDanger" onClick={() => remove(q.id)}>
                    Eliminar
                  </button>
                </div>
              </div>
            </div>
          ))}
          {!loading && filtered.length === 0 ? (
            <div className="pp-empty">No hay preguntas. Crea la primera.</div>
          ) : null}
        </div>

        <Modal
          open={modalOpen}
          title={editingId ? "Editar pregunta" : "Nueva pregunta"}
          onClose={() => setModalOpen(false)}
        >
          <div style={{ display: "grid", gap: 12 }}>
            <div className="pp-field">
              <div className="pp-fieldLabel">Título</div>
              <input
                className="pp-input"
                value={form.titulo}
                onChange={(e) => setForm((p) => ({ ...p, titulo: e.target.value }))}
                placeholder="Ej. ¿Qué tan claro es el rol en tu equipo?"
              />
            </div>

            <div className="pp-grid2">
              <div className="pp-field">
                <div className="pp-fieldLabel">Tipo</div>
                <select
                  className="pp-select"
                  value={form.tipo}
                  onChange={(e) => {
                    const nextTipo = e.target.value;

                    // si es open_text -> forzar EOS
                    const nextReportType =
                      nextTipo === QuestionType.OPEN_TEXT ? ReportType.EOS : form.report_type;

                    setForm((p) => ({
                      ...p,
                      tipo: nextTipo,
                      report_type: nextReportType,
                    }));
                  }}
                >
                  <option value={QuestionType.RATING_1_10}>Calificación (1–10)</option>
                  <option value={QuestionType.OPEN_TEXT}>Abierta (texto)</option>
                </select>
                <div className="pp-fieldHint">
                  {form.tipo === QuestionType.OPEN_TEXT
                    ? "Las preguntas abiertas se asignan a EOS."
                    : "Las preguntas 1–10 se pueden asignar a KPI o EOS."}
                </div>
              </div>

              <div className="pp-field">
                <div className="pp-fieldLabel">Asignación</div>
                <select
                  className="pp-select"
                  value={form.report_type}
                  disabled={form.tipo === QuestionType.OPEN_TEXT}
                  onChange={(e) => setForm((p) => ({ ...p, report_type: e.target.value }))}
                >
                  <option value={ReportType.KPI}>KPI</option>
                  <option value={ReportType.EOS}>EOS</option>
                </select>
                {form.tipo === QuestionType.OPEN_TEXT ? (
                  <div className="pp-fieldHint">Bloqueado en EOS por ser pregunta abierta.</div>
                ) : (
                  <div className="pp-fieldHint">Elige si alimenta KPI o EOS.</div>
                )}
              </div>
            </div>

            {/* ✅ KPI selector */}
            {form.report_type === ReportType.KPI && form.tipo !== QuestionType.OPEN_TEXT ? (
              <div className="pp-field">
                <div className="pp-fieldLabel">KPI</div>
                <select
                  className="pp-select"
                  value={form.kpi_key}
                  onChange={(e) => setForm((p) => ({ ...p, kpi_key: e.target.value }))}
                >
                  <option value={KPI.FRANCO}>Franco y transparente</option>
                  <option value={KPI.LIDER}>Buen líder</option>
                  <option value={KPI.PROACTIVO}>Proactivo</option>
                  <option value={KPI.EFECTIVO}>Efectivo</option>
                </select>
              </div>
            ) : null}

            {/* ✅ EOS selector */}
            {form.report_type === ReportType.EOS ? (
              <div className="pp-field">
                <div className="pp-fieldLabel">EOS</div>
                <select
                  className="pp-select"
                  value={form.eos_key}
                  onChange={(e) => setForm((p) => ({ ...p, eos_key: e.target.value }))}
                >
                  {EOS_KEYS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
                <div className="pp-fieldHint">
                  {form.tipo === QuestionType.OPEN_TEXT
                    ? "Las preguntas abiertas se asignan a EOS."
                    : "Si la pregunta es 1–10, también puede alimentar EOS."}
                </div>
              </div>
            ) : null}

            <div className="pp-field">
              <div className="pp-fieldLabel">Vista previa</div>
              <div className="pp-previewBox">
                <Preview type={form.tipo} />
              </div>
            </div>

            <label className="pp-check">
              <input
                type="checkbox"
                checked={form.activa}
                onChange={(e) => setForm((p) => ({ ...p, activa: e.target.checked }))}
              />
              Pregunta activa
            </label>

            <div className="pp-modalActions">
              <button className="pp-btn pp-btnGhost" onClick={() => setModalOpen(false)}>
                Cancelar
              </button>
              <button className="pp-btn pp-btnPrimary" onClick={save}>
                {editingId ? "Guardar cambios" : "Crear pregunta"}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </>
  );
}
