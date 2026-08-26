import { useRouter } from "../lib/router";

export default function Sidebar() {
  const { ruta, navegar } = useRouter();

  const items = [
    {
      etiqueta: "Pacientes",
      icono: "🧑‍⚕️",
      activo: ruta.nombre === "pacientes" || ruta.nombre === "paciente-nuevo" || ruta.nombre === "paciente-detalle" || ruta.nombre === "paciente-editar" || ruta.nombre === "plan-editor",
      ir: () => navegar({ nombre: "pacientes" }),
    },
    {
      etiqueta: "Base de alimentos",
      icono: "🥗",
      activo: ruta.nombre === "alimentos",
      ir: () => navegar({ nombre: "alimentos" }),
    },
    {
      etiqueta: "Plantillas de dieta",
      icono: "📋",
      activo: ruta.nombre === "plantillas",
      ir: () => navegar({ nombre: "plantillas" }),
    },
    {
      etiqueta: "Recomendaciones",
      icono: "📚",
      activo: ruta.nombre === "recomendaciones",
      ir: () => navegar({ nombre: "recomendaciones" }),
    },
  ];

  return (
    <aside className="sidebar">
      <div className="marca">
        <span className="marca-icono">🩺</span>
        <div>
          <div className="marca-nombre">NutriDieta</div>
          <div className="marca-sub">Planes de alimentación</div>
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
        Basado en ADA, AHA/ACC (DASH y mediterránea), KDOQI y Guías Alimentarias
        2020-2025. Recomendaciones editables.
      </div>
    </aside>
  );
}
