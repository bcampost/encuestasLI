import { useEffect, useMemo, useState } from "react";
import { ManagersApi, QuestionsApi, EvaluationsApi } from "../api";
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

const looksLikeEmail = (s) => {
  const v = String(s ?? "").trim();
  if (!v) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
};

export default function EvaluacionesPage() {
  const [loading, setLoading] = useState(true);

  const [managers, setManagers] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [selectedManagerId, setSelectedManagerId] = useState("");

  const selectedManager = useMemo(
    () => managers.find((m) => String(m.id) === String(selectedManagerId)) ?? null,
    [managers, selectedManagerId]
  );

  const [evaluator, setEvaluator] = useState({ name: "", email: "" });

  const [answers, setAnswers] = useState({});
  const [saving, setSaving] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [historyQuery, setHistoryQuery] = useState("");
  const [expandedHistoryIds, setExpandedHistoryIds] = useState(() => new Set());

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [mData, qData] = await Promise.all([ManagersApi.list(), QuestionsApi.list()]);

        setManagers(mData ?? []);

        // ✅ Solo activas
        const qs = (qData ?? []).filter((q) => !!q.activa);
        setQuestions(qs);
      } catch (e) {
        console.error(e);
        alert("No se pudieron cargar gerentes/preguntas.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const setRating = (qid, value) => {
    setAnswers((prev) => ({
      ...prev,
      [qid]: { ...(prev[qid] || {}), rating: value, text: prev[qid]?.text ?? "" },
    }));
  };

  const setText = (qid, value) => {
    setAnswers((prev) => ({
      ...prev,
      [qid]: { ...(prev[qid] || {}), text: value, rating: prev[qid]?.rating ?? null },
    }));
  };

  // ✅ CANDADO: faltantes + "canSubmit" real
  const missing = useMemo(() => {
    const missingIds = [];

    if (!selectedManagerId) {
      return {
        canSubmit: false,
        missingCount: questions.length,
        missingIds,
        reason: "Selecciona un gerente.",
      };
    }

    for (const q of questions) {
      const a = answers[q.id];

      if (q.tipo === "rating_1_10") {
        if (!a || a.rating == null) missingIds.push(q.id);
      }

      if (q.tipo === "open_text") {
        if (!a || !String(a.text ?? "").trim()) missingIds.push(q.id);
      }
    }

    const canSubmit = missingIds.length === 0 && questions.length > 0;

    return {
      canSubmit,
      missingCount: missingIds.length,
      missingIds,
      reason: !questions.length
        ? "No hay preguntas activas."
        : missingIds.length
        ? `Faltan ${missingIds.length} respuesta(s).`
        : "",
    };
  }, [selectedManagerId, questions, answers]);

  const submit = async () => {
    // ✅ Candado doble (UI + lógica)
    if (!missing.canSubmit) {
      return alert(missing.reason || "Responde todas las preguntas antes de guardar.");
    }

    const emailTrim = evaluator.email.trim();
    if (!looksLikeEmail(emailTrim)) {
      return alert("Correo inválido. Déjalo vacío o usa correo@empresa.com");
    }

    setSaving(true);
    try {
      const payload = {
        manager_id: selectedManagerId,
        evaluator_name: evaluator.name.trim() || null,
        evaluator_email: emailTrim || null,
        answers: questions.map((q) => ({
          question_id: q.id,
          rating: q.tipo === "rating_1_10" ? answers[q.id]?.rating ?? null : null,
          text: q.tipo === "open_text" ? (answers[q.id]?.text ?? "") : null,
        })),
      };

      await EvaluationsApi.create(payload);

      alert("✅ Evaluación guardada correctamente.");
      setAnswers({});
      setEvaluator({ name: "", email: "" });
    } catch (e) {
      console.error(e);
      const msg = e?.response?.data?.message || "No se pudo guardar la evaluación.";
      alert(msg);
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async () => {
    if (!selectedManagerId) return alert("Selecciona un gerente primero.");
    try {
      const data = await EvaluationsApi.list({ manager_id: selectedManagerId });
      setHistory(data ?? []);
      setHistoryQuery("");
      setExpandedHistoryIds(new Set());
      setHistoryOpen(true);
    } catch (e) {
      console.error(e);
      alert("No se pudo cargar el historial.");
    }
  };

  const deleteEval = async (id) => {
    if (!confirm("¿Eliminar esta evaluación?")) return;
    try {
      await EvaluationsApi.remove(id);
      setHistory((prev) => prev.filter((x) => x.id !== id));
    } catch (e) {
      console.error(e);
      alert("No se pudo eliminar.");
    }
  };

  const toggleExpandedHistory = (id) => {
    setExpandedHistoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return history;

    return history.filter((ev) => {
      const parts = [];
      parts.push(String(ev.id ?? ""));
      parts.push(String(ev.status ?? ""));
      parts.push(String(ev.evaluator_name ?? ""));
      parts.push(String(ev.evaluator_email ?? ""));
      parts.push(String(ev.submitted_at ?? ""));

      for (const a of ev.answers ?? []) {
        parts.push(String(a.question?.titulo ?? ""));
        parts.push(String(a.rating ?? ""));
        parts.push(String(a.text ?? ""));
      }

      return parts.join(" ").toLowerCase().includes(q);
    });
  }, [history, historyQuery]);

  return (
    <>
      <div className="pp-header">
        <div>
          <div className="pp-title">Evaluaciones</div>
          <div className="pp-subtitle">Selecciona un gerente y responde todas las preguntas activas.</div>
          <div className="pp-badges">
            <Badge>Gerentes: {managers.length}</Badge>
            <Badge>Preguntas activas: {questions.length}</Badge>
            {missing.canSubmit ? <Badge>✅ Completa</Badge> : <Badge>🔒 Incompleta</Badge>}
            {!missing.canSubmit && selectedManagerId ? <Badge>Faltan: {missing.missingCount}</Badge> : null}
            {loading ? <Badge>Cargando…</Badge> : null}
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="pp-btn pp-btnGhost" onClick={openHistory}>
            Ver historial
          </button>

          {/* ✅ Botón bloqueado + tooltip */}
          <button
            className="pp-btn"
            onClick={submit}
            disabled={!missing.canSubmit || saving}
            title={!missing.canSubmit ? (missing.reason || "Responde todas las preguntas.") : ""}
          >
            {saving ? "Guardando..." : missing.canSubmit ? "Guardar evaluación" : `🔒 Completa respuestas (${missing.missingCount})`}
          </button>
        </div>
      </div>

      {/* ✅ Aviso arriba cuando está incompleta */}
      {!missing.canSubmit && selectedManagerId && questions.length > 0 ? (
        <div className="pp-empty">
          🔒 No se puede enviar: {missing.reason}
        </div>
      ) : null}

      <div className="pp-grid2">
        <div className="pp-panel">
          <div className="pp-sectionTitle">Gerente</div>
          <select
            className="pp-select"
            value={selectedManagerId}
            onChange={(e) => {
              setSelectedManagerId(e.target.value);
              setAnswers({});
            }}
          >
            <option value="">— Selecciona —</option>
            {managers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </select>
          <div className="pp-help">La evaluación es únicamente por gerente.</div>
        </div>

        <div className="pp-panel">
          <div className="pp-sectionTitle">Evaluador (opcional)</div>
          <div className="pp-grid2" style={{ marginBottom: 0 }}>
            <input
              className="pp-input"
              placeholder="Nombre del evaluador"
              value={evaluator.name}
              onChange={(e) => setEvaluator((p) => ({ ...p, name: e.target.value }))}
            />
            <input
              className="pp-input"
              placeholder="Correo del evaluador"
              value={evaluator.email}
              onChange={(e) => setEvaluator((p) => ({ ...p, email: e.target.value }))}
            />
          </div>
        </div>
      </div>

      {!selectedManagerId ? (
        <div className="pp-empty">Selecciona un gerente para comenzar.</div>
      ) : questions.length === 0 ? (
        <div className="pp-empty">No hay preguntas activas. Activa/crea preguntas primero.</div>
      ) : (
        <div className="pp-list">
          {questions.map((q, idx) => {
            const isMissing = missing.missingIds.includes(q.id);
            return (
              <div
                key={q.id}
                className="pp-card"
                style={
                  isMissing
                    ? { outline: "2px solid rgba(239,68,68,0.35)", outlineOffset: "2px" }
                    : undefined
                }
              >
                <div className="pp-cardTop">
                  <div>
                    <div className="pp-cardTitle">
                      {idx + 1}. {q.titulo} {isMissing ? <span style={{ opacity: 0.7 }}> (pendiente)</span> : null}
                    </div>

                    <div className="pp-cardMeta">
                      <Badge>{q.tipo === "rating_1_10" ? "1–10" : "Abierta"}</Badge>
                      {isMissing ? <Badge>🔒 Sin responder</Badge> : <Badge>✅ Lista</Badge>}
                    </div>
                  </div>
                </div>

                {q.tipo === "rating_1_10" ? (
                  <div className="pp-field">
                    <div className="pp-fieldLabel">Calificación</div>

                    <div className="pp-ratingRow">
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                        const selected = answers[q.id]?.rating === n;
                        return (
                          <button
                            key={n}
                            type="button"
                            className={`pp-rateBtn ${selected ? "is-selected" : ""}`}
                            onClick={() => setRating(q.id, n)}
                            aria-pressed={selected}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="pp-field">
                    <div className="pp-fieldLabel">Respuesta</div>
                    <textarea
                      className="pp-textarea"
                      placeholder="Escribe tu respuesta..."
                      value={answers[q.id]?.text ?? ""}
                      onChange={(e) => setText(q.id, e.target.value)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={historyOpen}
        title={`Historial de evaluaciones ${selectedManager ? `— ${selectedManager.nombre}` : ""}`}
        onClose={() => setHistoryOpen(false)}
      >
        {history.length === 0 ? (
          <div className="pp-empty">No hay evaluaciones guardadas para este gerente.</div>
        ) : (
          <>
            <div className="pp-historyToolbar">
              <input
                className="pp-input pp-historySearch"
                placeholder="Buscar en historial (pregunta, fecha, evaluador...)"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
              />
              <span className="pp-pill">Total: {filteredHistory.length}</span>
            </div>

            <div className="pp-historyList">
              {filteredHistory.map((ev) => {
                const isOpen = expandedHistoryIds.has(ev.id);
                const ans = ev.answers ?? [];

                return (
                  <div key={ev.id} className="pp-historyItem">
                    <div className="pp-historyHeader">
                      <div>
                        <div className="pp-historyTitle">
                          Evaluación #{ev.id} —{" "}
                          {ev.submitted_at ? new Date(ev.submitted_at).toLocaleString() : "Sin fecha"}
                        </div>
                        <div className="pp-historyMeta">
                          <Badge>{ev.status}</Badge>
                          <span className="pp-pill">Respuestas: {ans.length}</span>
                          {ev.evaluator_name ? <Badge>{ev.evaluator_name}</Badge> : null}
                          {ev.evaluator_email ? <Badge>{ev.evaluator_email}</Badge> : null}
                        </div>
                      </div>

                      <div className="pp-historyActions">
                        <button className="pp-btn pp-btnGhost" onClick={() => toggleExpandedHistory(ev.id)}>
                          {isOpen ? "Ocultar" : "Ver respuestas"}
                        </button>

                        <button className="pp-btn pp-btnDanger" onClick={() => deleteEval(ev.id)}>
                          Eliminar
                        </button>
                      </div>
                    </div>

                    {isOpen ? (
                      <div className="pp-historyBody">
                        {ans.length === 0 ? (
                          <div className="pp-empty">Sin respuestas.</div>
                        ) : (
                          ans.map((a) => (
                            <div key={a.id} className="pp-answerRow">
                              <div>
                                <div className="pp-answerQ">{a.question?.titulo ?? "Pregunta"}</div>
                                {a.question?.tipo !== "rating_1_10" && String(a.text ?? "").trim() ? (
                                  <div className="pp-answerText">{a.text}</div>
                                ) : null}
                              </div>

                              <div className="pp-answerV">
                                {a.question?.tipo === "rating_1_10" ? (a.rating ?? "—") : "Texto"}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
