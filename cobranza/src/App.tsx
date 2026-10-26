import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import { RouterProvider, useRouter } from "./lib/router";
import { inicializarDatos } from "./lib/store";
import TableroPage from "./pages/TableroPage";
import PacientesPage from "./pages/PacientesPage";
import PacienteFormPage from "./pages/PacienteFormPage";
import PacienteCuentaPage from "./pages/PacienteCuentaPage";
import ReciboPage from "./pages/ReciboPage";
import EstadoCuentaImprimirPage from "./pages/EstadoCuentaImprimirPage";
import AdeudosPage from "./pages/AdeudosPage";
import ReportesPage from "./pages/ReportesPage";
import ServiciosPage from "./pages/ServiciosPage";
import ConfiguracionPage from "./pages/ConfiguracionPage";

function Contenido() {
  const { ruta } = useRouter();

  switch (ruta.nombre) {
    case "tablero":
      return <TableroPage />;
    case "pacientes":
      return <PacientesPage />;
    case "paciente-nuevo":
      return <PacienteFormPage />;
    case "paciente-editar":
      return <PacienteFormPage pacienteId={ruta.pacienteId} />;
    case "paciente-cuenta":
      return <PacienteCuentaPage pacienteId={ruta.pacienteId} />;
    case "recibo":
      return <ReciboPage pagoId={ruta.pagoId} />;
    case "estado-cuenta-imprimir":
      return <EstadoCuentaImprimirPage pacienteId={ruta.pacienteId} />;
    case "adeudos":
      return <AdeudosPage />;
    case "reportes":
      return <ReportesPage />;
    case "servicios":
      return <ServiciosPage />;
    case "configuracion":
      return <ConfiguracionPage />;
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
        <p>Cargando CobraMed…</p>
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
  if (ruta.nombre === "recibo" || ruta.nombre === "estado-cuenta-imprimir") {
    // Vistas de impresión a pantalla completa, sin navegación.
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
