import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import PageLayout from "./pages/PageLayout.jsx";

import PreguntasPage from "./pages/PreguntasPage.jsx";
import GerenciasPage from "./pages/GerenciasPage.jsx";
import EvaluacionesPage from "./pages/EvaluacionesPage.jsx";
import BaseDatosPage from "./pages/BaseDatosPage.jsx";
import ReportesPage from "./pages/ReportesPage.jsx";

import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Layout PADRE: aquí va el Sidebar fijo + <Outlet/> */}
        <Route element={<PageLayout />}>
          {/* Redirect raíz */}
          <Route path="/" element={<Navigate to="/preguntas" replace />} />

          {/* Páginas */}
          <Route path="/preguntas" element={<PreguntasPage />} />
          <Route path="/gerencias" element={<GerenciasPage />} />
          <Route path="/evaluaciones" element={<EvaluacionesPage />} />
          <Route path="/base-datos" element={<BaseDatosPage />} />

          {/* Reportes (ajusta si tu ruta es distinta) */}
          <Route path="/reportes" element={<ReportesPage />} />
          <Route path="/reportes/gerente/:managerId" element={<ReportesPage />} />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/preguntas" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
