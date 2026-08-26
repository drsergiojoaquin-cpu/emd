import { useEffect, useMemo, useState } from "react";
import { useRouter } from "../lib/router";
import {
  guardarPlan,
  listarEquivalentes,
  listarPacientes,
  listarPlanes,
  listarPlantillas,
  listarRecomendaciones,
} from "../lib/store";
import { ETIQUETAS_GRUPO, ORDEN_GRUPOS } from "../data/smae";
import {
  calcularRequerimientos,
  gramosDesdeMacros,
  sumaPorcentajes,
} from "../lib/nutrition";
import {
  ETIQUETAS_COMIDA,
  NOMBRES_COMIDA,
  comidasVacias,
  sugerirIntercambios,
  sumarPlan,
} from "../lib/intercambios";
import type {
  DistribucionMacros,
  EquivalenteSMAE,
  GrupoSMAE,
  NombreComida,
  Paciente,
  PlanComida,
  PlanDieta,
  RecomendacionNutricional,
} from "../types";

interface Props {
  pacienteId: string;
  planId?: string;
  plantillaId?: string;
}

type Matriz = Record<string, Partial<Record<NombreComida, number>>>;

function comidasAMatriz(comidas: PlanComida[]): Matriz {
  const m: Matriz = {};
  for (const c of comidas) {
    for (const [grupo, cantidad] of Object.entries(c.intercambios)) {
      if (!m[grupo]) m[grupo] = {};
      m[grupo][c.comida] = cantidad;
    }
  }
  return m;
}

function matrizAComidas(matriz: Matriz): PlanComida[] {
  const comidas = comidasVacias();
  for (const comida of comidas) {
    for (const grupo of Object.keys(matriz) as GrupoSMAE[]) {
      const cantidad = matriz[grupo]?.[comida.comida];
      if (cantidad && cantidad > 0) comida.intercambios[grupo] = cantidad;
    }
  }
  return comidas;
}

export default function PlanEditorPage({ pacienteId, planId, plantillaId }: Props) {
  const { navegar } = useRouter();
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [tabla, setTabla] = useState<EquivalenteSMAE[]>([]);
  const [recomendaciones, setRecomendaciones] = useState<RecomendacionNutricional[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [nombre, setNombre] = useState("Plan de alimentación");
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [caloriasObjetivo, setCaloriasObjetivo] = useState(2000);
  const [macros, setMacros] = useState<DistribucionMacros>({ choPct: 50, protPct: 20, lipPct: 30 });
  const [sodioMg, setSodioMg] = useState<number | "">("");
  const [proteinaGKg, setProteinaGKg] = useState<number | "">("");
  const [indicaciones, setIndicaciones] = useState("");
  const [matriz, setMatriz] = useState<Matriz>({});

  useEffect(() => {
    cargarTodo();
  }, [pacienteId, planId, plantillaId]);

  async function cargarTodo() {
    setCargando(true);
    const [pacientes, tablaEq, recos, planes, plantillas] = await Promise.all([
      listarPacientes(),
      listarEquivalentes(),
      listarRecomendaciones(),
      listarPlanes(),
      listarPlantillas(),
    ]);
    const p = pacientes.find((x) => x.id === pacienteId) ?? null;
    setPaciente(p);
    setTabla(tablaEq);
    setRecomendaciones(recos);

    const planExistente = planId ? planes.find((x) => x.id === planId) : undefined;
    const plantilla = plantillaId ? plantillas.find((x) => x.id === plantillaId) : undefined;

    if (planExistente) {
      setNombre(planExistente.nombre);
      setFecha(planExistente.fecha.slice(0, 10));
      setCaloriasObjetivo(planExistente.caloriasObjetivo);
      setMacros(planExistente.distribucionMacros);
      setSodioMg(planExistente.restriccionSodioMg ?? "");
      setProteinaGKg(planExistente.restriccionProteinaGKg ?? "");
      setIndicaciones(planExistente.indicaciones);
      setMatriz(comidasAMatriz(planExistente.comidas));
    } else if (plantilla) {
      setNombre(plantilla.nombre);
      setCaloriasObjetivo(plantilla.caloriasSugeridas);
      setMacros(plantilla.distribucionMacros);
      setIndicaciones(plantilla.indicaciones);
      setMatriz(comidasAMatriz(plantilla.comidas));
    } else if (p) {
      const req = calcularRequerimientos(p);
      const patologiaPrincipal = p.patologias.find((x) => x !== "ninguna") ?? "ninguna";
      const reco = recos.find((r) => r.patologia === patologiaPrincipal) ?? recos.find((r) => r.patologia === "ninguna");
      setCaloriasObjetivo(req.caloriasObjetivo);
      if (reco) {
        setMacros(reco.distribucionMacros);
        setSodioMg(reco.sodioMgMax ?? "");
        setProteinaGKg(reco.proteinaGKgRango ? reco.proteinaGKgRango[0] : "");
        setIndicaciones(`${reco.notas}\n\nFuente: ${reco.fuente}.`);
      }
    }
    setCargando(false);
  }

  const comidasActuales = useMemo(() => matrizAComidas(matriz), [matriz]);
  const totales = useMemo(() => sumarPlan(comidasActuales, tabla), [comidasActuales, tabla]);
  const objetivoGramos = useMemo(() => gramosDesdeMacros(caloriasObjetivo, macros), [caloriasObjetivo, macros]);
  const sumaMacros = sumaPorcentajes(macros);

  function actualizarCelda(grupo: GrupoSMAE, comida: NombreComida, valor: string) {
    const num = valor === "" ? 0 : Math.max(0, Number(valor));
    setMatriz((m) => ({
      ...m,
      [grupo]: { ...m[grupo], [comida]: num },
    }));
  }

  function totalGrupo(grupo: GrupoSMAE): number {
    const fila = matriz[grupo];
    if (!fila) return 0;
    return NOMBRES_COMIDA.reduce((acc, c) => acc + (fila[c] ?? 0), 0);
  }

  function aplicarSugerencia() {
    if (!confirm("Esto reemplazará los intercambios actuales de la tabla con una distribución sugerida. ¿Continuar?"))
      return;
    const sugerido = sugerirIntercambios(caloriasObjetivo, macros, tabla);
    setMatriz(comidasAMatriz(sugerido));
  }

  function aplicarRecomendacion(reco: RecomendacionNutricional) {
    setMacros(reco.distribucionMacros);
    setSodioMg(reco.sodioMgMax ?? "");
    setProteinaGKg(reco.proteinaGKgRango ? reco.proteinaGKgRango[0] : "");
    setIndicaciones(`${reco.notas}\n\nFuente: ${reco.fuente}.`);
  }

  async function guardar() {
    if (!paciente) return;
    setGuardando(true);
    const plan: PlanDieta = await guardarPlan({
      id: planId,
      pacienteId,
      nombre,
      fecha: new Date(fecha).toISOString(),
      caloriasObjetivo,
      distribucionMacros: macros,
      restriccionSodioMg: sodioMg === "" ? undefined : Number(sodioMg),
      restriccionProteinaGKg: proteinaGKg === "" ? undefined : Number(proteinaGKg),
      comidas: comidasActuales,
      indicaciones,
    } as Omit<PlanDieta, "id" | "creadoEl" | "actualizadoEl"> & { id?: string });
    setGuardando(false);
    navegar({ nombre: "paciente-detalle", pacienteId: plan.pacienteId });
  }

  if (cargando) return <div className="vacio">Cargando…</div>;
  if (!paciente) return <div className="vacio">Paciente no encontrado.</div>;

  return (
    <div>
      <div className="migas">
        <button onClick={() => navegar({ nombre: "pacientes" })}>Pacientes</button> /{" "}
        <button onClick={() => navegar({ nombre: "paciente-detalle", pacienteId })}>{paciente.nombre}</button> /{" "}
        {planId ? "Editar plan" : "Nuevo plan"}
      </div>
      <div className="encabezado-pagina">
        <div>
          <h1>{planId ? "Editar plan de dieta" : "Nuevo plan de dieta"}</h1>
          <p>Paciente: {paciente.nombre}. Ajusta las kilocalorías, macronutrientes e intercambios por alimento; todo es editable.</p>
        </div>
        <div className="acciones">
          {planId && (
            <button className="btn" onClick={() => navegar({ nombre: "plan-imprimir", planId })}>
              Imprimir / PDF
            </button>
          )}
          <button className="btn btn-primario" disabled={guardando} onClick={guardar}>
            {guardando ? "Guardando…" : "Guardar plan"}
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Datos del plan</h2>
        <div className="form-grid tres">
          <div className="campo">
            <label>Nombre del plan</label>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </div>
          <div className="campo">
            <label>Fecha</label>
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </div>
          <div className="campo">
            <label>Calorías objetivo (kcal/día)</label>
            <input
              type="number"
              value={caloriasObjetivo}
              onChange={(e) => setCaloriasObjetivo(Number(e.target.value))}
            />
          </div>
        </div>

        <h3 style={{ marginTop: 18 }}>Distribución de macronutrientes (% de kcal)</h3>
        <div className="form-grid tres">
          <div className="campo">
            <label>Carbohidratos %</label>
            <input
              type="number"
              value={macros.choPct}
              onChange={(e) => setMacros({ ...macros, choPct: Number(e.target.value) })}
            />
          </div>
          <div className="campo">
            <label>Proteína %</label>
            <input
              type="number"
              value={macros.protPct}
              onChange={(e) => setMacros({ ...macros, protPct: Number(e.target.value) })}
            />
          </div>
          <div className="campo">
            <label>Lípidos %</label>
            <input
              type="number"
              value={macros.lipPct}
              onChange={(e) => setMacros({ ...macros, lipPct: Number(e.target.value) })}
            />
          </div>
        </div>
        {sumaMacros !== 100 && (
          <div className="aviso aviso-ambar" style={{ marginTop: 12 }}>
            Los porcentajes suman {sumaMacros}%, deberían sumar 100%.
          </div>
        )}

        <div className="form-grid tres" style={{ marginTop: 4 }}>
          <div className="campo">
            <label>Restricción de sodio (mg/día, opcional)</label>
            <input
              type="number"
              value={sodioMg}
              onChange={(e) => setSodioMg(e.target.value === "" ? "" : Number(e.target.value))}
            />
          </div>
          <div className="campo">
            <label>Proteína objetivo (g/kg peso/día, opcional)</label>
            <input
              type="number"
              step={0.05}
              value={proteinaGKg}
              onChange={(e) => setProteinaGKg(e.target.value === "" ? "" : Number(e.target.value))}
            />
          </div>
        </div>

        <h3 style={{ marginTop: 18 }}>Sugerencias por patología</h3>
        <div className="chip-grupo">
          {recomendaciones.map((r) => (
            <button key={r.patologia} type="button" className="chip" onClick={() => aplicarRecomendacion(r)}>
              {r.etiqueta}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Resumen nutricional del plan (calculado en vivo)</h2>
        <ResumenMacros totales={totales} objetivoKcal={caloriasObjetivo} objetivoGramos={objetivoGramos} />
        <div className="acciones" style={{ marginTop: 14 }}>
          <button className="btn" onClick={aplicarSugerencia}>
            ✨ Sugerir distribución automática de intercambios
          </button>
        </div>
      </div>

      <div className="panel" style={{ overflowX: "auto" }}>
        <h2>Intercambios por tiempo de comida</h2>
        <table className="tabla-intercambios">
          <thead>
            <tr>
              <th>Grupo de alimentos</th>
              {NOMBRES_COMIDA.map((c) => (
                <th key={c}>{ETIQUETAS_COMIDA[c]}</th>
              ))}
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {ORDEN_GRUPOS.map((grupo) => (
              <tr key={grupo}>
                <td>{ETIQUETAS_GRUPO[grupo]}</td>
                {NOMBRES_COMIDA.map((comida) => (
                  <td key={comida}>
                    <input
                      type="number"
                      min={0}
                      value={matriz[grupo]?.[comida] ?? ""}
                      onChange={(e) => actualizarCelda(grupo, comida, e.target.value)}
                    />
                  </td>
                ))}
                <td>
                  <strong>{totalGrupo(grupo)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h2>Indicaciones para el paciente</h2>
        <textarea
          style={{ width: "100%", padding: 10, border: "1px solid var(--borde)", borderRadius: 7 }}
          rows={6}
          value={indicaciones}
          onChange={(e) => setIndicaciones(e.target.value)}
        />
      </div>

      <div className="acciones">
        <button className="btn" onClick={() => navegar({ nombre: "paciente-detalle", pacienteId })}>
          Cancelar
        </button>
        <button className="btn btn-primario" disabled={guardando} onClick={guardar}>
          {guardando ? "Guardando…" : "Guardar plan"}
        </button>
      </div>
    </div>
  );
}

function ResumenMacros({
  totales,
  objetivoKcal,
  objetivoGramos,
}: {
  totales: { kcal: number; choG: number; protG: number; lipG: number };
  objetivoKcal: number;
  objetivoGramos: { choG: number; protG: number; lipG: number };
}) {
  const filas: Array<{ etiqueta: string; valor: number; objetivo: number; unidad: string }> = [
    { etiqueta: "Energía", valor: Math.round(totales.kcal), objetivo: objetivoKcal, unidad: "kcal" },
    { etiqueta: "Carbohidratos", valor: Math.round(totales.choG), objetivo: objetivoGramos.choG, unidad: "g" },
    { etiqueta: "Proteína", valor: Math.round(totales.protG), objetivo: objetivoGramos.protG, unidad: "g" },
    { etiqueta: "Lípidos", valor: Math.round(totales.lipG), objetivo: objetivoGramos.lipG, unidad: "g" },
  ];
  return (
    <div className="resumen-macros">
      {filas.map((f) => {
        const pct = f.objetivo > 0 ? (f.valor / f.objetivo) * 100 : 0;
        const exceso = pct > 110;
        return (
          <div key={f.etiqueta} className="resumen-macro">
            <div className="titulo">
              <span>{f.etiqueta}</span>
              <span>
                {f.valor} / {f.objetivo} {f.unidad}
              </span>
            </div>
            <div className={"barra-progreso" + (exceso ? " exceso" : "")}>
              <div style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
