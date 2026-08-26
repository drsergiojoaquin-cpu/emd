import { useEffect, useState } from "react";
import { useRouter } from "../lib/router";
import { guardarPlantillas, listarPacientes, listarPlantillas } from "../lib/store";
import { generarId } from "../lib/storage";
import { ETIQUETAS_PATOLOGIA } from "../lib/nutrition";
import type { Paciente, Patologia, PlantillaDieta } from "../types";

export default function PlantillasPage() {
  const { navegar } = useRouter();
  const [plantillas, setPlantillas] = useState<PlantillaDieta[]>([]);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [asignandoId, setAsignandoId] = useState<string | null>(null);
  const [pacienteElegido, setPacienteElegido] = useState<string>("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    Promise.all([listarPlantillas(), listarPacientes()]).then(([t, p]) => {
      setPlantillas(t);
      setPacientes(p);
      setCargando(false);
    });
  }, []);

  async function persistir(lista: PlantillaDieta[]) {
    setPlantillas(lista);
    await guardarPlantillas(lista);
  }

  function actualizarCampo<K extends keyof PlantillaDieta>(id: string, campo: K, valor: PlantillaDieta[K]) {
    setPlantillas((lista) => lista.map((t) => (t.id === id ? { ...t, [campo]: valor } : t)));
  }

  async function guardarEdicion(id: string) {
    await guardarPlantillas(plantillas);
    setEditandoId(null);
  }

  async function eliminarPlantilla(id: string) {
    if (!confirm("¿Eliminar esta plantilla?")) return;
    await persistir(plantillas.filter((t) => t.id !== id));
  }

  async function nuevaPlantilla() {
    const nueva: PlantillaDieta = {
      id: generarId("tpl"),
      nombre: "Nueva plantilla",
      descripcion: "",
      patologiaObjetivo: "ninguna",
      caloriasSugeridas: 2000,
      distribucionMacros: { choPct: 50, protPct: 20, lipPct: 30 },
      comidas: [],
      indicaciones: "",
      editable: true,
    };
    await persistir([nueva, ...plantillas]);
    setEditandoId(nueva.id);
  }

  function usarEnPaciente(plantillaId: string) {
    if (!pacienteElegido) return;
    navegar({ nombre: "plan-editor", pacienteId: pacienteElegido, plantillaId });
  }

  if (cargando) return <div className="vacio">Cargando…</div>;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Plantillas de dieta</h1>
          <p>
            Puntos de partida editables organizados por patología. Úsalas para armar un plan nuevo
            rápidamente y luego ajústalo al paciente.
          </p>
        </div>
        <div className="acciones">
          <button className="btn btn-primario" onClick={nuevaPlantilla}>
            + Nueva plantilla
          </button>
        </div>
      </div>

      {plantillas.map((t) => {
        const editando = editandoId === t.id;
        return (
          <div className="panel" key={t.id}>
            {editando ? (
              <div>
                <div className="form-grid tres">
                  <div className="campo">
                    <label>Nombre</label>
                    <input value={t.nombre} onChange={(e) => actualizarCampo(t.id, "nombre", e.target.value)} />
                  </div>
                  <div className="campo">
                    <label>Patología objetivo</label>
                    <select
                      value={t.patologiaObjetivo}
                      onChange={(e) => actualizarCampo(t.id, "patologiaObjetivo", e.target.value as Patologia)}
                    >
                      {(Object.keys(ETIQUETAS_PATOLOGIA) as Patologia[]).map((p) => (
                        <option key={p} value={p}>
                          {ETIQUETAS_PATOLOGIA[p]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="campo">
                    <label>Calorías sugeridas</label>
                    <input
                      type="number"
                      value={t.caloriasSugeridas}
                      onChange={(e) => actualizarCampo(t.id, "caloriasSugeridas", Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="form-grid tres" style={{ marginTop: 12 }}>
                  <div className="campo">
                    <label>CHO %</label>
                    <input
                      type="number"
                      value={t.distribucionMacros.choPct}
                      onChange={(e) =>
                        actualizarCampo(t.id, "distribucionMacros", { ...t.distribucionMacros, choPct: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="campo">
                    <label>Proteína %</label>
                    <input
                      type="number"
                      value={t.distribucionMacros.protPct}
                      onChange={(e) =>
                        actualizarCampo(t.id, "distribucionMacros", { ...t.distribucionMacros, protPct: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="campo">
                    <label>Lípidos %</label>
                    <input
                      type="number"
                      value={t.distribucionMacros.lipPct}
                      onChange={(e) =>
                        actualizarCampo(t.id, "distribucionMacros", { ...t.distribucionMacros, lipPct: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>
                <div className="campo" style={{ marginTop: 12 }}>
                  <label>Descripción breve</label>
                  <input value={t.descripcion} onChange={(e) => actualizarCampo(t.id, "descripcion", e.target.value)} />
                </div>
                <div className="campo" style={{ marginTop: 12 }}>
                  <label>Indicaciones</label>
                  <textarea
                    rows={4}
                    value={t.indicaciones}
                    onChange={(e) => actualizarCampo(t.id, "indicaciones", e.target.value)}
                  />
                </div>
                <p style={{ fontSize: 12.5, color: "var(--texto-suave)", marginTop: 8 }}>
                  Los intercambios detallados por tiempo de comida se ajustan al usar la plantilla en un
                  paciente, dentro del editor de plan.
                </p>
                <div className="acciones" style={{ marginTop: 12 }}>
                  <button className="btn" onClick={() => setEditandoId(null)}>
                    Cancelar
                  </button>
                  <button className="btn btn-primario" onClick={() => guardarEdicion(t.id)}>
                    Guardar cambios
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h2 style={{ marginBottom: 4 }}>{t.nombre}</h2>
                    <div className="badge badge-verde">{ETIQUETAS_PATOLOGIA[t.patologiaObjetivo]}</div>
                  </div>
                  <div className="acciones">
                    <button className="btn btn-sm" onClick={() => setEditandoId(t.id)}>
                      Editar
                    </button>
                    <button className="btn btn-sm btn-peligro" onClick={() => eliminarPlantilla(t.id)}>
                      Eliminar
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: 13.5, color: "var(--texto-suave)", margin: "8px 0" }}>{t.descripcion}</p>
                <p style={{ fontSize: 13.5 }}>
                  {t.caloriasSugeridas} kcal · CHO {t.distribucionMacros.choPct}% / PROT{" "}
                  {t.distribucionMacros.protPct}% / LIP {t.distribucionMacros.lipPct}%
                </p>

                {asignandoId === t.id ? (
                  <div className="acciones" style={{ marginTop: 10 }}>
                    <select value={pacienteElegido} onChange={(e) => setPacienteElegido(e.target.value)}>
                      <option value="">Selecciona un paciente…</option>
                      {pacientes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}
                        </option>
                      ))}
                    </select>
                    <button className="btn btn-primario btn-sm" disabled={!pacienteElegido} onClick={() => usarEnPaciente(t.id)}>
                      Crear plan con esta plantilla
                    </button>
                    <button className="btn btn-sm" onClick={() => setAsignandoId(null)}>
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <div className="acciones" style={{ marginTop: 10 }}>
                    <button className="btn btn-sm" onClick={() => setAsignandoId(t.id)}>
                      Usar en un paciente
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
