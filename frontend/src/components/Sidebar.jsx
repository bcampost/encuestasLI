import { NavLink } from "react-router-dom";
import "./Sidebar.css";

function Item({ to, label }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `pp-navItem ${isActive ? "is-active" : ""}`}
    >
      {label}
    </NavLink>
  );
}

export default function Sidebar() {
  return (
    <aside className="pp-sidebar">
      <div className="pp-brand">
        <div className="pp-brandIcon">E</div>
        <div>
          <div className="pp-brandTitle">Evaluaciones</div>
          <div className="pp-brandSub">Panel</div>
        </div>
      </div>

      <nav className="pp-nav">
        <Item to="/preguntas" label="Preguntas" />
        <Item to="/gerencias" label="Gerencias" />
        <Item to="/evaluaciones" label="Evaluaciones" />
        <Item to="/reportes" label="Reportes" />
        <Item to="/base-datos" label="Base de datos" />
        <div className="pp-navSpacer" />
      </nav>

      <div className="pp-sidebarHint">
      </div>
    </aside>
  );
}
