import React from "react";

/**
 * ConfirmProvider (PRO)
 * - alert() y confirm() con modales bonitos
 * - Soporta string, Error o un objeto: { title, message, ... }
 */
const ConfirmContext = React.createContext(null);

function normalizeInput(input, opts = {}) {
  let title = opts.title ?? "";
  let message = "";

  if (typeof input === "string" || typeof input === "number") {
    message = String(input);
  } else if (input instanceof Error) {
    message = input.message || String(input);
  } else if (input && typeof input === "object") {
    title = input.title ?? input.titulo ?? title;
    message =
      input.message ??
      input.mensaje ??
      input.text ??
      input.detalle ??
      input.detail ??
      input.error ??
      "";

    if (!message) {
      try {
        message = JSON.stringify(input, null, 2);
      } catch {
        message = String(input);
      }
    }
  } else {
    message = String(input ?? "");
  }

  return { title, message, ...opts };
}

export function ConfirmProvider({ children }) {
  const [state, setState] = React.useState({
    open: false,
    mode: "alert", // alert | confirm
    title: "",
    message: "",
    confirmText: "Aceptar",
    cancelText: "Cancelar",
    danger: false,
    resolve: null,
  });

  const close = React.useCallback((result) => {
    setState((s) => {
      if (typeof s.resolve === "function") s.resolve(result);
      return { ...s, open: false, resolve: null };
    });
  }, []);

  const alert = React.useCallback((input, opts = {}) => {
    const p = normalizeInput(input, opts);
    return new Promise((resolve) => {
      setState({
        open: true,
        mode: "alert",
        title: p.title || "Aviso",
        message: p.message || "",
        confirmText: p.confirmText || "Aceptar",
        cancelText: "",
        danger: !!p.danger,
        resolve,
      });
    });
  }, []);

  const confirm = React.useCallback((input, opts = {}) => {
    const p = normalizeInput(input, opts);
    return new Promise((resolve) => {
      setState({
        open: true,
        mode: "confirm",
        title: p.title || "Confirmar",
        message: p.message || "",
        confirmText: p.confirmText || "Confirmar",
        cancelText: p.cancelText || "Cancelar",
        danger: !!p.danger,
        resolve,
      });
    });
  }, []);

  React.useEffect(() => {
    if (!state.open) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") close(false);
      if (e.key === "Enter") close(true);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.open, close]);

  const value = React.useMemo(() => ({ alert, confirm }), [alert, confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}

      {state.open && (
        <div className="uiDlg-overlay" role="dialog" aria-modal="true">
          <div
            className="uiDlg-backdrop"
            onClick={() => close(false)}
            aria-hidden="true"
          />

          <div className="uiDlg-card">
            <div className="uiDlg-head">
              <div className={`uiDlg-icon ${state.danger ? "isDanger" : ""}`}>
                {state.mode === "confirm" ? "?" : "!"}
              </div>

              <div className="uiDlg-titles">
                <div className="uiDlg-title">{state.title}</div>
              </div>

              <button
                className="uiDlg-x"
                onClick={() => close(false)}
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <div className="uiDlg-body">
              <div className="uiDlg-message">{String(state.message || "")}</div>
            </div>

            <div className="uiDlg-actions">
              {state.mode === "confirm" && (
                <button className="uiDlg-btn ghost" onClick={() => close(false)}>
                  {state.cancelText}
                </button>
              )}

              <button
                className={`uiDlg-btn ${state.danger ? "danger" : "primary"}`}
                onClick={() => close(true)}
              >
                {state.confirmText}
              </button>
            </div>
          </div>

          <style>{`
            .uiDlg-overlay{
              position:fixed; inset:0; z-index:9999;
              display:flex; align-items:center; justify-content:center;
              padding:24px;
            }
            .uiDlg-backdrop{
              position:absolute; inset:0;
              background:rgba(0,0,0,.55);
              backdrop-filter: blur(6px);
              -webkit-backdrop-filter: blur(6px);
            }
            .uiDlg-card{
              position:relative;
              width:min(620px, 92vw);
              border-radius:18px;
              background:rgba(10, 16, 26, .82);
              box-shadow: 0 20px 60px rgba(0,0,0,.55);
              border:1px solid rgba(255,255,255,.10);
              overflow:hidden;
              animation: uiDlgPop .14s ease-out;
            }
            @keyframes uiDlgPop {
              from { transform: translateY(8px) scale(.98); opacity:0 }
              to { transform: translateY(0) scale(1); opacity:1 }
            }
            .uiDlg-head{
              display:flex; align-items:center; gap:12px;
              padding:14px 16px;
              border-bottom:1px solid rgba(255,255,255,.08);
            }
            .uiDlg-icon{
              width:34px; height:34px; border-radius:12px;
              display:grid; place-items:center;
              font-weight:800;
              color:#dbe7ff;
              background: rgba(70,120,255,.18);
              border:1px solid rgba(70,120,255,.35);
            }
            .uiDlg-icon.isDanger{
              background: rgba(255,70,70,.14);
              border:1px solid rgba(255,70,70,.35);
              color:#ffd7d7;
            }
            .uiDlg-title{
              font-size:16px; font-weight:800;
              color: rgba(255,255,255,.92);
            }
            .uiDlg-x{
              margin-left:auto;
              width:34px; height:34px; border-radius:12px;
              background: rgba(255,255,255,.06);
              border:1px solid rgba(255,255,255,.10);
              color: rgba(255,255,255,.85);
              cursor:pointer;
            }
            .uiDlg-x:hover{ background: rgba(255,255,255,.10); }
            .uiDlg-body{ padding: 14px 16px 0 16px; }
            .uiDlg-message{
              color: rgba(255,255,255,.82);
              font-size:14px;
              line-height:1.45;
              white-space:pre-wrap;
              word-break:break-word;
            }
            .uiDlg-actions{
              display:flex; justify-content:flex-end; gap:10px;
              padding: 14px 16px 16px 16px;
            }
            .uiDlg-btn{
              border-radius:14px;
              padding:10px 14px;
              font-weight:800;
              border:1px solid rgba(255,255,255,.10);
              background: rgba(255,255,255,.06);
              color: rgba(255,255,255,.9);
              cursor:pointer;
              min-width: 110px;
            }
            .uiDlg-btn:hover{ background: rgba(255,255,255,.10); }
            .uiDlg-btn.primary{
              background: linear-gradient(180deg, rgba(70,120,255,.85), rgba(50,90,220,.85));
              border:1px solid rgba(70,120,255,.55);
            }
            .uiDlg-btn.primary:hover{ filter: brightness(1.07); }
            .uiDlg-btn.danger{
              background: linear-gradient(180deg, rgba(255,70,70,.85), rgba(210,40,40,.85));
              border:1px solid rgba(255,70,70,.55);
            }
            .uiDlg-btn.danger:hover{ filter: brightness(1.07); }
            .uiDlg-btn.ghost{ background: rgba(255,255,255,.04); }
          `}</style>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = React.useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm() debe usarse dentro de <ConfirmProvider />");
  return ctx;
}

// compat: si alguien lo importa default
export default ConfirmProvider;
