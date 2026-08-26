import { useEffect, useState } from "react";
import { ETIQUETAS_GRUPO, ORDEN_GRUPOS } from "../data/smae";
import {
  guardarAlimentos,
  guardarEquivalentes,
  listarAlimentos,
  listarEquivalentes,
  restaurarEquivalentesDefecto,
} from "../lib/store";
import { generarId } from "../lib/storage";
import type { AlimentoEjemplo, EquivalenteSMAE, GrupoSMAE } from "../types";

export default function AlimentosPage() {
  const [tabla, setTabla] = useState<EquivalenteSMAE[]>([]);
  const [alimentos, setAlimentos] = useState<AlimentoEjemplo[]>([]);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState<GrupoSMAE>("verduras");
  const [cargando, setCargando] = useState(true);
  const [guardado, setGuardado] = useState<string | null>(null);

  useEffect(() => {
    cargar();
  }, []);

  async function cargar() {
    setCargando(true);
    setTabla(await listarEquivalentes());
    setAlimentos(await listarAlimentos());
    setCargando(false);
  }

  function actualizarEquivalente(grupo: GrupoSMAE, campo: keyof EquivalenteSMAE, valor: string) {
    setTabla((t) =>
      t.map((eq) => (eq.grupo === grupo ? { ...eq, [campo]: campo === "notas" || campo === "nombre" ? valor : Number(valor) } : eq)),
    );
  }

  async function guardarTabla() {
    await guardarEquivalentes(tabla);
    mostrarGuardado("Tabla de equivalentes actualizada.");
  }

  async function restaurar() {
    if (!confirm("¿Restaurar la tabla de equivalentes SMAE a los valores predeterminados? Se perderán los cambios manuales.")) return;
    setTabla(await restaurarEquivalentesDefecto());
    mostrarGuardado("Tabla restaurada a los valores predeterminados.");
  }

  function mostrarGuardado(msg: string) {
    setGuardado(msg);
    setTimeout(() => setGuardado(null), 2500);
  }

  const alimentosDelGrupo = alimentos.filter((a) => a.grupo === grupoSeleccionado);

  function agregarAlimento() {
    const nombre = prompt("Nombre del alimento:");
    if (!nombre) return;
    const porcion = prompt("Porción casera (ej. '1 taza', '30 g'):") ?? "";
    const nuevo: AlimentoEjemplo = { id: generarId("ali"), grupo: grupoSeleccionado, nombre, porcionCasera: porcion };
    const actualizados = [...alimentos, nuevo];
    setAlimentos(actualizados);
    guardarAlimentos(actualizados);
  }

  function eliminarAlimento(id: string) {
    const actualizados = alimentos.filter((a) => a.id !== id);
    setAlimentos(actualizados);
    guardarAlimentos(actualizados);
  }

  if (cargando) return <div className="vacio">Cargando…</div>;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Base de alimentos</h1>
          <p>
            Tabla de equivalentes (Sistema Mexicano de Alimentos Equivalentes, SMAE) y catálogo de
            alimentos ejemplo por grupo. Edítala para reflejar actualizaciones de la tabla o tu criterio clínico.
          </p>
        </div>
        <div className="acciones">
          <button className="btn" onClick={restaurar}>
            Restaurar valores predeterminados
          </button>
          <button className="btn btn-primario" onClick={guardarTabla}>
            Guardar tabla
          </button>
        </div>
      </div>

      {guardado && <div className="aviso aviso-info">{guardado}</div>}

      <div className="panel" style={{ overflowX: "auto" }}>
        <h2>Tabla de equivalentes por grupo</h2>
        <table>
          <thead>
            <tr>
              <th>Grupo</th>
              <th>Nombre de la ración</th>
              <th>Kcal</th>
              <th>CHO (g)</th>
              <th>Proteína (g)</th>
              <th>Lípidos (g)</th>
            </tr>
          </thead>
          <tbody>
            {ORDEN_GRUPOS.map((grupo) => {
              const eq = tabla.find((x) => x.grupo === grupo);
              if (!eq) return null;
              return (
                <tr key={grupo}>
                  <td>{ETIQUETAS_GRUPO[grupo]}</td>
                  <td>
                    <input
                      style={{ width: 220 }}
                      value={eq.nombre}
                      onChange={(e) => actualizarEquivalente(grupo, "nombre", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      style={{ width: 70 }}
                      value={eq.kcal}
                      onChange={(e) => actualizarEquivalente(grupo, "kcal", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      style={{ width: 70 }}
                      value={eq.choG}
                      onChange={(e) => actualizarEquivalente(grupo, "choG", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      style={{ width: 70 }}
                      value={eq.protG}
                      onChange={(e) => actualizarEquivalente(grupo, "protG", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      style={{ width: 70 }}
                      value={eq.lipG}
                      onChange={(e) => actualizarEquivalente(grupo, "lipG", e.target.value)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h2>Catálogo de alimentos por grupo</h2>
        <div className="chip-grupo" style={{ marginBottom: 16 }}>
          {ORDEN_GRUPOS.map((g) => (
            <button
              key={g}
              className={"chip" + (grupoSeleccionado === g ? " activo" : "")}
              onClick={() => setGrupoSeleccionado(g)}
            >
              {ETIQUETAS_GRUPO[g]}
            </button>
          ))}
        </div>

        <table>
          <thead>
            <tr>
              <th>Alimento</th>
              <th>Porción casera</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {alimentosDelGrupo.length === 0 ? (
              <tr>
                <td colSpan={3} style={{ color: "var(--texto-suave)" }}>
                  Sin alimentos registrados en este grupo.
                </td>
              </tr>
            ) : (
              alimentosDelGrupo.map((a) => (
                <tr key={a.id}>
                  <td>{a.nombre}</td>
                  <td>{a.porcionCasera}</td>
                  <td>
                    <button className="btn btn-sm btn-peligro" onClick={() => eliminarAlimento(a.id)}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="acciones" style={{ marginTop: 12 }}>
          <button className="btn" onClick={agregarAlimento}>
            + Agregar alimento a este grupo
          </button>
        </div>
      </div>
    </div>
  );
}
