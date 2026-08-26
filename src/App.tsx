import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import { RouterProvider, useRouter } from "./lib/router";
import { inicializarDatos } from "./lib/store";
import PacientesPage from "./pages/PacientesPage";
import PacienteFormPage from "./pages/PacienteFormPage";
import PacienteDetallePage from "./pages/PacienteDetallePage";
import PlanEditorPage from "./pages/PlanEditorPage";
import PlanImprimirPage from "./pages/PlanImprimirPage";
import AlimentosPage from "./pages/AlimentosPage";
import PlantillasPage from "./pages/PlantillasPage";
import RecomendacionesPage from "./pages/RecomendacionesPage";

function Contenido() {
  const { ruta } = useRouter();

  switch (ruta.nombre) {
    case "pacientes":
      return <PacientesPage />;
    case "paciente-nuevo":
      return <PacienteFormPage />;
    case "paciente-editar":
      return <PacienteFormPage pacienteId={ruta.pacienteId} />;
    case "paciente-detalle":
      return <PacienteDetallePage pacienteId={ruta.pacienteId} />;
    case "plan-editor":
      return (
        <PlanEditorPage
          pacienteId={ruta.pacienteId}
          planId={ruta.planId}
          plantillaId={ruta.plantillaId}
        />
      );
    case "plan-imprimir":
      return <PlanImprimirPage planId={ruta.planId} />;
    case "alimentos":
      return <AlimentosPage />;
    case "plantillas":
      return <PlantillasPage />;
    case "recomendaciones":
      return <RecomendacionesPage />;
    default:
      return null;
  }
}

export default function App() {
  const [listo, setListo] = useState(false);

  useEffect(() => {
    inicializarDatos().then(() => setListo(true));
  }, []);

  if (!listo) {
    return (
      <div className="pantalla-carga">
        <div className="spinner" />
        <p>Cargando NutriDieta…</p>
      </div>
    );
  }

  return (
    <RouterProvider>
      <ContenidoConLayout />
    </RouterProvider>
  );
}

function ContenidoConLayout() {
  const { ruta } = useRouter();
  if (ruta.nombre === "plan-imprimir") {
    // Vista de impresión a pantalla completa, sin navegación.
    return <Contenido />;
  }
  return (
    <div className="layout">
      <Sidebar />
      <main className="contenido">
        <Contenido />
      </main>
    </div>
  );
}
