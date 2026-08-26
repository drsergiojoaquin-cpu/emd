import { useEffect, useState } from "react";
import { useRouter } from "../lib/router";
import { guardarPaciente, listarPacientes } from "../lib/store";
import {
  ETIQUETAS_ACTIVIDAD,
  ETIQUETAS_OBJETIVO,
  ETIQUETAS_PATOLOGIA,
} from "../lib/nutrition";
import type { NivelActividad, Objetivo, Paciente, Patologia, Sexo } from "../types";

const PATOLOGIAS_SELECCIONABLES: Patologia[] = [
  "diabetes_t2",
  "hipertension",
  "dislipidemia",
  "cardiopatia_isquemica",
  "insuficiencia_cardiaca",
  "erc_sin_dialisis",
  "obesidad",
  "embarazo",
];

interface Props {
  pacienteId?: string;
}

const VACIO = {
  nombre: "",
  fechaNacimiento: "",
  sexo: "femenino" as Sexo,
  pesoKg: 70,
  tallaCm: 165,
  nivelActividad: "ligera" as NivelActividad,
  objetivo: "mantener" as Objetivo,
  patologias: [] as Patologia[],
  telefono: "",
  notas: "",
};

export default function PacienteFormPage({ pacienteId }: Props) {
  const { navegar } = useRouter();
  const [datos, setDatos] = useState(VACIO);
  const [cargando, setCargando] = useState(!!pacienteId);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!pacienteId) return;
    listarPacientes().then((pacientes) => {
      const p = pacientes.find((x) => x.id === pacienteId);
      if (p) {
        setDatos({
          nombre: p.nombre,
          fechaNacimiento: p.fechaNacimiento,
          sexo: p.sexo,
          pesoKg: p.pesoKg,
          tallaCm: p.tallaCm,
          nivelActividad: p.nivelActividad,
          objetivo: p.objetivo,
          patologias: p.patologias,
          telefono: p.telefono ?? "",
          notas: p.notas ?? "",
        });
      }
      setCargando(false);
    });
  }, [pacienteId]);

  function alternarPatologia(p: Patologia) {
    setDatos((d) => ({
      ...d,
      patologias: d.patologias.includes(p)
        ? d.patologias.filter((x) => x !== p)
        : [...d.patologias, p],
    }));
  }

  async function guardar() {
    if (!datos.nombre.trim() || !datos.fechaNacimiento) return;
    setGuardando(true);
    const paciente: Paciente = await guardarPaciente({
      id: pacienteId,
      ...datos,
      patologias: datos.patologias.length ? datos.patologias : ["ninguna"],
    } as Omit<Paciente, "id" | "creadoEl" | "actualizadoEl"> & { id?: string });
    setGuardando(false);
    navegar({ nombre: "paciente-detalle", pacienteId: paciente.id });
  }

  if (cargando) return <div className="vacio">Cargando…</div>;

  return (
    <div>
      <div className="migas">
        <button onClick={() => navegar({ nombre: "pacientes" })}>Pacientes</button> /{" "}
        {pacienteId ? "Editar paciente" : "Nuevo paciente"}
      </div>
      <div className="encabezado-pagina">
        <div>
          <h1>{pacienteId ? "Editar paciente" : "Nuevo paciente"}</h1>
          <p>Estos datos se usan para calcular el gasto energético y sugerir la distribución de macronutrientes.</p>
        </div>
      </div>

      <div className="panel">
        <h2>Datos generales</h2>
        <div className="form-grid tres">
          <div className="campo">
            <label>Nombre completo</label>
            <input value={datos.nombre} onChange={(e) => setDatos({ ...datos, nombre: e.target.value })} />
          </div>
          <div className="campo">
            <label>Fecha de nacimiento</label>
            <input
              type="date"
              value={datos.fechaNacimiento}
              onChange={(e) => setDatos({ ...datos, fechaNacimiento: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Sexo</label>
            <select value={datos.sexo} onChange={(e) => setDatos({ ...datos, sexo: e.target.value as Sexo })}>
              <option value="femenino">Femenino</option>
              <option value="masculino">Masculino</option>
            </select>
          </div>
          <div className="campo">
            <label>Peso (kg)</label>
            <input
              type="number"
              min={1}
              step={0.1}
              value={datos.pesoKg}
              onChange={(e) => setDatos({ ...datos, pesoKg: Number(e.target.value) })}
            />
          </div>
          <div className="campo">
            <label>Talla (cm)</label>
            <input
              type="number"
              min={1}
              step={0.1}
              value={datos.tallaCm}
              onChange={(e) => setDatos({ ...datos, tallaCm: Number(e.target.value) })}
            />
          </div>
          <div className="campo">
            <label>Teléfono (opcional)</label>
            <input value={datos.telefono} onChange={(e) => setDatos({ ...datos, telefono: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Actividad y objetivo</h2>
        <div className="form-grid">
          <div className="campo">
            <label>Nivel de actividad física</label>
            <select
              value={datos.nivelActividad}
              onChange={(e) => setDatos({ ...datos, nivelActividad: e.target.value as NivelActividad })}
            >
              {(Object.keys(ETIQUETAS_ACTIVIDAD) as NivelActividad[]).map((n) => (
                <option key={n} value={n}>
                  {ETIQUETAS_ACTIVIDAD[n]}
                </option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label>Objetivo del plan</label>
            <select value={datos.objetivo} onChange={(e) => setDatos({ ...datos, objetivo: e.target.value as Objetivo })}>
              {(Object.keys(ETIQUETAS_OBJETIVO) as Objetivo[]).map((o) => (
                <option key={o} value={o}>
                  {ETIQUETAS_OBJETIVO[o]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Patologías / condiciones clínicas</h2>
        <p style={{ marginTop: -8, marginBottom: 12, color: "var(--texto-suave)", fontSize: 13 }}>
          Selecciona las que apliquen. Se usarán para sugerir la distribución de macronutrientes basada
          en las recomendaciones vigentes (editable en cualquier momento).
        </p>
        <div className="chip-grupo">
          {PATOLOGIAS_SELECCIONABLES.map((p) => (
            <button
              key={p}
              type="button"
              className={"chip" + (datos.patologias.includes(p) ? " activo" : "")}
              onClick={() => alternarPatologia(p)}
            >
              {ETIQUETAS_PATOLOGIA[p]}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Notas clínicas</h2>
        <textarea
          className="campo"
          style={{ width: "100%", padding: 10, border: "1px solid var(--borde)", borderRadius: 7 }}
          rows={4}
          value={datos.notas}
          onChange={(e) => setDatos({ ...datos, notas: e.target.value })}
          placeholder="Alergias, intolerancias, medicamentos relevantes, preferencias alimentarias…"
        />
      </div>

      <div className="acciones">
        <button className="btn" onClick={() => navegar({ nombre: "pacientes" })}>
          Cancelar
        </button>
        <button
          className="btn btn-primario"
          disabled={guardando || !datos.nombre.trim() || !datos.fechaNacimiento}
          onClick={guardar}
        >
          {guardando ? "Guardando…" : "Guardar paciente"}
        </button>
      </div>
    </div>
  );
}
