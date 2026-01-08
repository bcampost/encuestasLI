import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import "../styles/pro.css";

export default function PageLayout() {
  return (
    <div className="pp-root">
      <Sidebar />
      <main className="pp-main">
        <Outlet />
      </main>
    </div>
  );
}
