import { useEffect, useState } from "react";
import { useRouter } from "../lib/router";
import { eliminarPaciente, listarPacientes, listarPlanesDePaciente } from "../lib/store";
import {
  calcularRequerimientos,
  ETIQUETAS_ACTIVIDAD,
  ETIQUETAS_OBJETIVO,
  ETIQUETAS_PATOLOGIA,
} from "../lib/nutrition";
import type { Paciente, PlanDieta } from "../types";

interface Props {
  pacienteId: string;
}

export default function PacienteDetallePage({ pacienteId }: Props) {
  const { navegar } = useRouter();
  const [paciente, setPaciente] = useState<Paciente | null | undefined>(undefined);
  const [planes, setPlanes] = useState<PlanDieta[]>([]);

  useEffect(() => {
    cargar();
  }, [pacienteId]);

  async function cargar() {
    const pacientes = await listarPacientes();
    setPaciente(pacientes.find((p) => p.id === pacienteId) ?? null);
    setPlanes(await listarPlanesDePaciente(pacienteId));
  }

  async function borrar() {
    if (!confirm("¿Eliminar este paciente y todos sus planes de dieta? Esta acción no se puede deshacer.")) return;
    await eliminarPaciente(pacienteId);
    navegar({ nombre: "pacientes" });
  }

  if (paciente === undefined) return <div className="vacio">Cargando…</div>;
  if (paciente === null) return <div className="vacio">Paciente no encontrado.</div>;

  const req = calcularRequerimientos(paciente);
  const patologiasActivas = paciente.patologias.filter((p) => p !== "ninguna");

  return (
    <div>
      <div className="migas">
        <button onClick={() => navegar({ nombre: "pacientes" })}>Pacientes</button> / {paciente.nombre}
      </div>
      <div className="encabezado-pagina">
        <div>
          <h1>{paciente.nombre}</h1>
          <p>
            {req.edad} años · {paciente.sexo === "masculino" ? "Masculino" : "Femenino"} ·{" "}
            {ETIQUETAS_ACTIVIDAD[paciente.nivelActividad]}
          </p>
        </div>
        <div className="acciones">
          <button className="btn" onClick={() => navegar({ nombre: "paciente-editar", pacienteId })}>
            Editar datos
          </button>
          <button className="btn btn-peligro" onClick={borrar}>
            Eliminar
          </button>
          <button
            className="btn btn-primario"
            onClick={() => navegar({ nombre: "plan-editor", pacienteId })}
          >
            + Nuevo plan de dieta
          </button>
        </div>
      </div>

      <div className="tarjetas" style={{ marginBottom: 18 }}>
        <div className="tarjeta-stat">
          <div className="valor">{req.imc.toFixed(1)}</div>
          <div className="etiqueta">IMC · {req.clasificacionIMC}</div>
        </div>
        <div className="tarjeta-stat">
          <div className="valor">{req.tmb} kcal</div>
          <div className="etiqueta">Tasa metabólica basal (Mifflin-St Jeor)</div>
        </div>
        <div className="tarjeta-stat">
          <div className="valor">{req.get} kcal</div>
          <div className="etiqueta">Gasto energético total estimado</div>
        </div>
        <div className="tarjeta-stat">
          <div className="valor">{req.caloriasObjetivo} kcal</div>
          <div className="etiqueta">Meta calórica sugerida · {ETIQUETAS_OBJETIVO[paciente.objetivo]}</div>
        </div>
      </div>

      <div className="panel">
        <h2>Patologías / condiciones</h2>
        {patologiasActivas.length === 0 ? (
          <p style={{ color: "var(--texto-suave)", fontSize: 13.5 }}>Sin patologías registradas.</p>
        ) : (
          <div className="chip-grupo">
            {patologiasActivas.map((p) => (
              <span key={p} className="badge badge-verde">
                {ETIQUETAS_PATOLOGIA[p]}
              </span>
            ))}
          </div>
        )}
        {paciente.notas && (
          <p style={{ marginTop: 14, fontSize: 13.5, color: "var(--texto-suave)" }}>
            <strong>Notas: </strong>
            {paciente.notas}
          </p>
        )}
      </div>

      <div className="panel" style={{ padding: 0 }}>
        <div style={{ padding: "16px 20px 0" }}>
          <h2>Planes de dieta</h2>
        </div>
        {planes.length === 0 ? (
          <div className="vacio">Este paciente aún no tiene un plan de dieta.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Plan</th>
                <th>Fecha</th>
                <th>Kcal objetivo</th>
                <th>Distribución CHO / PROT / LIP</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {[...planes]
                .sort((a, b) => b.actualizadoEl.localeCompare(a.actualizadoEl))
                .map((plan) => (
                  <tr
                    key={plan.id}
                    className="fila-clic"
                    onClick={() => navegar({ nombre: "plan-editor", pacienteId, planId: plan.id })}
                  >
                    <td><strong>{plan.nombre}</strong></td>
                    <td>{new Date(plan.fecha).toLocaleDateString("es-MX")}</td>
                    <td>{plan.caloriasObjetivo} kcal</td>
                    <td>
                      {plan.distribucionMacros.choPct}% / {plan.distribucionMacros.protPct}% /{" "}
                      {plan.distribucionMacros.lipPct}%
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button
                        className="btn btn-sm"
                        onClick={() => navegar({ nombre: "plan-imprimir", planId: plan.id })}
                      >
                        Imprimir / PDF
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
