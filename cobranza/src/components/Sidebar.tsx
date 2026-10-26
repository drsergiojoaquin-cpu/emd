import { useRouter } from "../lib/router";

export default function Sidebar() {
  const { ruta, navegar } = useRouter();

  const items = [
    {
      etiqueta: "Tablero",
      icono: "📊",
      activo: ruta.nombre === "tablero",
      ir: () => navegar({ nombre: "tablero" }),
    },
    {
      etiqueta: "Pacientes",
      icono: "🧑‍⚕️",
      activo:
        ruta.nombre === "pacientes" ||
        ruta.nombre === "paciente-nuevo" ||
        ruta.nombre === "paciente-editar" ||
        ruta.nombre === "paciente-cuenta",
      ir: () => navegar({ nombre: "pacientes" }),
    },
    {
      etiqueta: "Adeudos y recordatorios",
      icono: "🔔",
      activo: ruta.nombre === "adeudos",
      ir: () => navegar({ nombre: "adeudos" }),
    },
    {
      etiqueta: "Reportes y corte de caja",
      icono: "🧾",
      activo: ruta.nombre === "reportes",
      ir: () => navegar({ nombre: "reportes" }),
    },
    {
      etiqueta: "Servicios y precios",
      icono: "🏷️",
      activo: ruta.nombre === "servicios",
      ir: () => navegar({ nombre: "servicios" }),
    },
    {
      etiqueta: "Configuración",
      icono: "⚙️",
      activo: ruta.nombre === "configuracion",
      ir: () => navegar({ nombre: "configuracion" }),
    },
  ];

  return (
    <aside className="sidebar">
      <div className="marca">
        <span className="marca-icono">💳</span>
        <div>
          <div className="marca-nombre">CobraMed</div>
          <div className="marca-sub">Cobranza del consultorio</div>
        </div>
      </div>
      <nav>
        {items.map((item) => (
          <button
            key={item.etiqueta}
            className={"nav-item" + (item.activo ? " activo" : "")}
            onClick={item.ir}
          >
            <span className="nav-icono">{item.icono}</span>
            {item.etiqueta}
          </button>
        ))}
      </nav>
      <div className="sidebar-pie">
        Los datos se guardan solo en este equipo. Haz respaldos periódicos desde
        “Configuración”.
      </div>
    </aside>
  );
}
