import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  EvaluationsApi,
  ManagersApi,
  QuestionsApi,
  RocksApi,
  TeamHistoryApi,
} from "../api";
import "./ReportesPage.css";

function clampPct(n) {
  const v = Number.isFinite(n) ? n : 0;
  return Math.max(0, Math.min(100, Math.round(v)));
}

function avg(values) {
  const nums = values.filter((x) => Number.isFinite(x));
  if (!nums.length) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function ratingToPct(r) {
  if (!Number.isFinite(r)) return null;
  return Math.round((r / 10) * 100);
}

const quarterOrder = { Q1: 1, Q2: 2, Q3: 3, Q4: 4 };

const EOS_KEYS = [
  "Procesos Definidos / Claros",
  "Roles Definidos en el Equipo",
  "Toma Decisiones Objetivas",
  "Oportunidad de Crecimiento",
  "Reuniones 1 a 1",
  "Juntas de Pulso",
  "Actitud de Servicio",
];

function KpiCard({ pct, title }) {
  const v = clampPct(pct);
  const isUp = v >= 70; // solo para el triangulito

  return (
    <div className="rp2-kpi">
      <div className={`rp2-kpiTri ${isUp ? "up" : "down"}`}>
        {isUp ? "▲" : "▼"}
      </div>
      <div className={`rp2-kpiPct ${isUp ? "good" : "bad"}`}>{v}%</div>
      <div className="rp2-kpiBar">{title}</div>
    </div>
  );
}

function LineChart({ points }) {
  const w = 520;
  const h = 260;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 38;

  const vals = points.map((p) => Math.max(0, Math.min(100, Number(p.value) || 0)));
  const xStep = points.length > 1 ? (w - padL - padR) / (points.length - 1) : 0;

  const xy = points.map((p, i) => {
    const x = padL + i * xStep;
    const t = vals[i] / 100;
    const y = h - padB - t * (h - padT - padB);
    return { x, y, label: p.label, value: vals[i] };
  });

  const path = xy
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  return (
    <div className="rp2-panel rp2-chartPanel">
      <div className="rp2-panelTitle">CUMPLIMIENTO DE ROCAS</div>

      <svg className="rp2-chart" viewBox={`0 0 ${w} ${h}`}>
        {[0, 20, 40, 60, 80, 100].map((g) => {
          const t = g / 100;
          const y = h - padB - t * (h - padT - padB);
          return (
            <g key={g}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} className="rp2-grid" />
              <text x={padL - 10} y={y + 4} className="rp2-axis" textAnchor="end">
                {g}
              </text>
            </g>
          );
        })}

        <path d={path} className="rp2-line" />

        {xy.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="4" className="rp2-dot" />
        ))}

        {xy.map((p, i) => (
          <text key={i} x={p.x} y={h - 10} textAnchor="middle" className="rp2-axis">
            {p.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export default function ReportesPage() {
  const { managerId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [managers, setManagers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [selectedManagerId, setSelectedManagerId] = useState(managerId || "");

  const [rocasQAnterior, setRocasQAnterior] = useState([]);
  const [rocasAll, setRocasAll] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [teamHistory, setTeamHistory] = useState([]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [m, q] = await Promise.all([ManagersApi.list(), QuestionsApi.list()]);
        setManagers(m ?? []);
        setQuestions(q ?? []);
      } catch (e) {
        console.error(e);
        alert("No se pudieron cargar datos base para reportes.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (managerId) setSelectedManagerId(managerId);
  }, [managerId]);

  useEffect(() => {
    if (!selectedManagerId) {
      setEvaluations([]);
      return;
    }
    (async () => {
      try {
        const data = await EvaluationsApi.list({ manager_id: selectedManagerId });
        setEvaluations(data ?? []);
      } catch (e) {
        console.error(e);
        setEvaluations([]);
      }
    })();
  }, [selectedManagerId]);

  useEffect(() => {
    if (!selectedManagerId) {
      setRocasQAnterior([]);
      setRocasAll([]);
      return;
    }
    (async () => {
      try {
        const [qAnterior, all] = await Promise.all([
          RocksApi.list({ manager_id: selectedManagerId, es_q_anterior: true }),
          RocksApi.list({ manager_id: selectedManagerId }),
        ]);
        setRocasQAnterior(qAnterior ?? []);
        setRocasAll(all ?? []);
      } catch (e) {
        console.error(e);
        setRocasQAnterior([]);
        setRocasAll([]);
      }
    })();
  }, [selectedManagerId]);

  useEffect(() => {
    if (!selectedManagerId) {
      setTeamHistory([]);
      return;
    }
    (async () => {
      try {
        // ✅ Soporta ambas firmas (según tu api/index.js)
        const data = TeamHistoryApi.getByManager
          ? await TeamHistoryApi.getByManager(selectedManagerId)
          : await TeamHistoryApi.get(selectedManagerId);

        const events = Array.isArray(data?.events)
          ? data.events
          : Array.isArray(data)
          ? data
          : [];

        // Ajuste: “nov-2024” como tu imagen
        const formatTeamDate = (iso) => {
          if (!iso) return "";
          const d = new Date(String(iso).slice(0, 10) + "T00:00:00");
          const m = d.toLocaleString("es-MX", { month: "short" }).replace(".", "");
          const y = d.getFullYear();
          return `${m}-${y}`;
        };

        setTeamHistory(
          events.map((x) => ({
            label: x.label,
            date: formatTeamDate(x.date),
          }))
        );
      } catch (e) {
        console.error(e);
        setTeamHistory([]);
      }
    })();
  }, [selectedManagerId]);

  const manager = useMemo(
    () => managers.find((x) => String(x.id) === String(selectedManagerId)) ?? null,
    [managers, selectedManagerId]
  );

  const managerArea = useMemo(() => {
    const areas = manager?.areas;
    if (Array.isArray(areas) && areas.length)
      return areas.map((a) => a.nombre).join(", ");
    return "ÁREA";
  }, [manager]);

  const qById = useMemo(() => {
    const map = new Map();
    for (const q of questions) map.set(q.id, q);
    return map;
  }, [questions]);

  const kpiAnswers = useMemo(() => {
    const out = { franco: [], lider: [], proactivo: [], efectivo: [], all: [] };

    for (const ev of evaluations) {
      for (const a of ev.answers || []) {
        const q = a.question || qById.get(a.question_id);
        if (!q) continue;
        if (!q.activa) continue;
        if (q.tipo !== "rating_1_10") continue;
        if (!Number.isFinite(a.rating)) continue;

        const key = q.kpi_key;
        const val = ratingToPct(a.rating);

        out.all.push(val);
        if (key === "franco") out.franco.push(val);
        if (key === "lider") out.lider.push(val);
        if (key === "proactivo") out.proactivo.push(val);
        if (key === "efectivo") out.efectivo.push(val);
      }
    }
    return out;
  }, [evaluations, qById]);

  const eosRows = useMemo(() => {
    const norm = (s) =>
      String(s ?? "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ");

    const eosDict = new Map();
    for (const label of EOS_KEYS) eosDict.set(norm(label), label);

    const alias = new Map([
      ["procesos", "Procesos Definidos / Claros"],
      ["roles", "Roles Definidos en el Equipo"],
      ["toma decisiones", "Toma Decisiones Objetivas"],
      ["crecimiento", "Oportunidad de Crecimiento"],
      ["1 a 1", "Reuniones 1 a 1"],
      ["pulso", "Juntas de Pulso"],
      ["actitud servicio", "Actitud de Servicio"],
    ]);

    const resolveEosLabel = (raw) => {
      const k = norm(raw);
      if (!k) return null;
      if (eosDict.has(k)) return eosDict.get(k);
      if (alias.has(k)) return alias.get(k);
      for (const [nk, official] of eosDict.entries()) {
        if (k.includes(nk) || nk.includes(k)) return official;
      }
      return null;
    };

    const buckets = new Map();
    for (const label of EOS_KEYS) buckets.set(label, []);

    for (const ev of evaluations) {
      for (const a of ev.answers || []) {
        const q = a.question || qById.get(a.question_id);
        if (!q) continue;
        if (!q.activa) continue;
        if (q.report_type !== "eos") continue;

        const label = resolveEosLabel(q.eos_key);
        if (!label) continue;

        if (q.tipo !== "rating_1_10") continue;
        if (!Number.isFinite(a.rating)) continue;

        buckets.get(label).push(ratingToPct(a.rating));
      }
    }

    return EOS_KEYS.map((label) => ({
      label,
      pct: clampPct(avg(buckets.get(label) || [])),
    }));
  }, [evaluations, qById]);

  const eosAvg = useMemo(() => clampPct(avg(eosRows.map((x) => x.pct))), [eosRows]);

  const rocasAvgQ1Q4 = useMemo(() => {
    // ✅ Promedio Q1-Q4 del año más reciente (si falta un trimestre, promedia los existentes)
    const grouped = new Map(); // key: "anio-Qx" => {anio, quarter, total, ok}
    let latestYear = null;

    for (const r of rocasAll) {
      const anio = Number(r.anio);
      const q = r.quarter;
      if (!anio || !q) continue;

      if (latestYear === null || anio > latestYear) latestYear = anio;

      const key = `${anio}-${q}`;
      if (!grouped.has(key)) grouped.set(key, { anio, quarter: q, total: 0, ok: 0 });

      const row = grouped.get(key);
      row.total += 1;
      if (String(r.status).toLowerCase() === "cumplio") row.ok += 1;
    }

    if (!latestYear) return 0;

    const qWanted = ["Q1", "Q2", "Q3", "Q4"];
    const perQuarter = qWanted.map((qq) => {
      const key = `${latestYear}-${qq}`;
      const row = grouped.get(key);
      if (!row || !row.total) return null;
      return Math.round((row.ok / row.total) * 100);
    });

    return clampPct(avg(perQuarter.filter((x) => Number.isFinite(x))));
  }, [rocasAll]);

  const kpi = useMemo(() => {
    const franco = clampPct(avg(kpiAnswers.franco));
    const lider = clampPct(avg(kpiAnswers.lider));
    const proactivo = clampPct(avg(kpiAnswers.proactivo));

    // 1) Efectivo "crudo" solo evaluaciones
    const efectivoEval = clampPct(avg(kpiAnswers.efectivo));

    // 2) ✅ Efectivo final = 50% Rocas + 50% Efectivo (evaluaciones)
    const efectivo = clampPct(rocasAvgQ1Q4 * 0.5 + efectivoEval * 0.5);

    // 3) ✅ Profesionalismo = promedio de los 4 valores
    const profesionalismo = clampPct(avg([franco, lider, proactivo, efectivo]));

    // 4) ✅ Pesos del Score General (deben sumar 100%)
    const W_ROCAS = 0.50;
    const W_EOS = 0.10;
    const W_FRANCO = 0.10;
    const W_LIDER = 0.10;
    const W_PROACTIVO = 0.10;
    const W_EFECTIVO = 0.10;

    const scoreGeneral = clampPct(
      rocasAvgQ1Q4 * W_ROCAS +
        eosAvg * W_EOS +
        franco * W_FRANCO +
        lider * W_LIDER +
        proactivo * W_PROACTIVO +
        efectivo * W_EFECTIVO
    );

    return { franco, lider, proactivo, efectivo, profesionalismo, scoreGeneral };
  }, [kpiAnswers, rocasAvgQ1Q4, eosAvg]);


  const rocasHistory = useMemo(() => {
    const map = new Map();

    for (const r of rocasAll) {
      const anio = Number(r.anio);
      const q = r.quarter;
      if (!anio || !q) continue;

      const key = `${anio}-${q}`;
      if (!map.has(key)) map.set(key, { anio, quarter: q, total: 0, ok: 0 });

      const row = map.get(key);
      row.total += 1;
      if (String(r.status).toLowerCase() === "cumplio") row.ok += 1;
    }

    const rows = Array.from(map.values())
      .map((x) => ({
        q: `${x.quarter} ${x.anio}`,
        pct: x.total ? Math.round((x.ok / x.total) * 100) : 0,
        anio: x.anio,
        quarter: x.quarter,
      }))
      .sort((a, b) => {
        if (a.anio !== b.anio) return a.anio - b.anio;
        return (quarterOrder[a.quarter] ?? 0) - (quarterOrder[b.quarter] ?? 0);
      });

    return rows.slice(-4); // como la imagen (pocos puntos)
  }, [rocasAll]);

  const rocasLine = useMemo(
    () =>
      rocasHistory.map((x) => ({
        label: x.q.replace(" ", "-"),
        value: x.pct,
      })),
    [rocasHistory]
  );

  const onSelectManager = (id) => {
    setSelectedManagerId(id);
    if (id) navigate(`/reportes/gerente/${id}`);
    else navigate(`/reportes`);
  };

return (
  <div className="rp2-wrap">
    <div className="rp2-sheet">
      {/* Header EXACTO (avatar izq, nombre-area, logo der) */}
      
      <div className="rp2-head">
        <div className="rp2-headLeft">
          <div className="rp2-userIcon" />
          <div className="rp2-headTitle">
            <span className="rp2-name">
              {manager ? manager.nombre.toUpperCase() : "NOMBRE DEL GERENTE"}
            </span>
            <span className="rp2-sep"> - </span>
            <span className="rp2-area">{managerArea.toUpperCase()}</span>
          </div>
        </div>

        <div className="rp2-headRight">
          <div className="rp2-selectBox">
            <div className="rp2-selectLabel">Gerente</div>
            <select
              className="rp2-select"
              value={selectedManagerId}
              onChange={(e) => onSelectManager(e.target.value)}
            >
              <option value="">— Selecciona —</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="rp2-logo">LI</div>
        </div>
      </div>

      {/* ✅ ARRIBA: Profesionalismo + Score General */}
      <div className="rp2-topScores">
        <div className="rp2-big rp2-topBig">
          <div className="rp2-bigPct rp2-blue">{clampPct(kpi.profesionalismo)}%</div>
          <div className="rp2-bigBar rp2-blueBar">PROFESIONALISMO</div>
        </div>

        <div className="rp2-big rp2-topBig">
          <div className="rp2-bigPct rp2-orange">{clampPct(kpi.scoreGeneral)}%</div>
          <div className="rp2-bigBar rp2-orangeBar">SCORE GENERAL</div>
        </div>
      </div>

      {/* ✅ Debajo: KPI row EXACTO 4 tarjetas */}
      <div className="rp2-kpis">
        <KpiCard pct={kpi.franco} title="FRANCO Y TRANSPARENTE" />
        <KpiCard pct={kpi.lider} title="BUEN LÍDER" />
        <KpiCard pct={kpi.proactivo} title="PROACTIVO" />
        <KpiCard pct={kpi.efectivo} title="EFECTIVO" />
      </div>

      {/* ✅ GRID (sin profesionalismo/score aquí) y gráfica al ancho */}
      <div className="rp2-grid rp2-gridWideChart">
        {/* Rocas q anterior (arriba izq) */}
        <div className="rp2-panel rp2-a">
          <div className="rp2-panelTitle">ROCAS DEL DEPARTAMENTO Q ANTERIOR</div>
          <div className="rp2-table">
            <div className="rp2-tr rp2-th">
              <div>ROCA</div>
              <div className="right">Estado</div>
            </div>

            {rocasQAnterior.slice(0, 4).map((r, idx) => (
              <div className="rp2-tr" key={r.id}>
                <div className="rp2-link">{`ROCA ${idx + 1}`}</div>
                <div className="right">
                  {String(r.status).toLowerCase() === "cumplio" ? "Cumplió" : "No cumplió"}
                </div>
              </div>
            ))}

            {rocasQAnterior.length === 0 ? (
              <div className="rp2-empty">Sin rocas registradas.</div>
            ) : null}
          </div>
        </div>

        {/* Efectividad rocas anteriores (arriba der) */}
        <div className="rp2-panel rp2-b">
          <div className="rp2-panelTitle">EFECTIVIDAD EN ROCAS ANTERIORES</div>
          <div className="rp2-table">
            <div className="rp2-tr rp2-th">
              <div>Trimestre</div>
              <div className="right">%</div>
            </div>

            {rocasHistory.map((x, idx) => (
              <div className="rp2-tr" key={idx}>
                <div className="rp2-link">{x.q}</div>
                <div className="right">{clampPct(x.pct)}%</div>
              </div>
            ))}

            {rocasHistory.length === 0 ? (
              <div className="rp2-empty">Sin historial por trimestre.</div>
            ) : null}
          </div>
        </div>

        {/* EOS (medio izq) */}
        <div className="rp2-panel rp2-c">
          <div className="rp2-panelTitle">EOS</div>
          <div className="rp2-list">
            {eosRows.map((e, idx) => (
              <div className="rp2-row" key={idx}>
                <div className="rp2-softLink">{e.label}</div>
                <div className="right">{clampPct(e.pct)}%</div>
              </div>
            ))}
          </div>
        </div>

        {/* Historial equipo (medio der) */}
        <div className="rp2-panel rp2-d">
          <div className="rp2-panelTitle">HISTORIAL EQUIPO</div>
          <div className="rp2-table">
            <div className="rp2-tr rp2-th">
              <div>Evento</div>
              <div className="right">Fecha</div>
            </div>

            {teamHistory.slice(0, 3).map((x, idx) => (
              <div className="rp2-tr" key={idx}>
                <div className="rp2-link">{x.label}</div>
                <div className="right">{x.date}</div>
              </div>
            ))}

            {teamHistory.length === 0 ? (
              <div className="rp2-empty">Sin historial registrado.</div>
            ) : null}
          </div>
        </div>

        {/* ✅ Gráfica al ancho (span 2 columnas) */}
        <div className="rp2-g rp2-gWide">
          <LineChart points={rocasLine} />
        </div>
      </div>

      {!selectedManagerId ? (
        <div className="rp2-footNote">Selecciona un gerente para ver su reporte.</div>
      ) : null}

      {loading ? null : null}
    </div>
  </div>
);

}
