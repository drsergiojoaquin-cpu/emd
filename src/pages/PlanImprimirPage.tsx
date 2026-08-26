import { useEffect, useState } from "react";
import { useRouter } from "../lib/router";
import {
  listarEquivalentes,
  listarPacientes,
  listarPlanes,
  obtenerConfiguracion,
} from "../lib/store";
import { ETIQUETAS_GRUPO } from "../data/smae";
import {
  calcularEdad,
  calcularIMC,
  gramosDesdeMacros,
} from "../lib/nutrition";
import { ETIQUETAS_COMIDA, sumarIntercambios, sumarPlan } from "../lib/intercambios";
import type { ConfiguracionClinica, EquivalenteSMAE, Paciente, PlanDieta } from "../types";

interface Props {
  planId: string;
}

export default function PlanImprimirPage({ planId }: Props) {
  const { navegar } = useRouter();
  const [plan, setPlan] = useState<PlanDieta | null | undefined>(undefined);
  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [tabla, setTabla] = useState<EquivalenteSMAE[]>([]);
  const [config, setConfig] = useState<ConfiguracionClinica | null>(null);

  useEffect(() => {
    (async () => {
      const [planes, pacientes, tablaEq, cfg] = await Promise.all([
        listarPlanes(),
        listarPacientes(),
        listarEquivalentes(),
        obtenerConfiguracion(),
      ]);
      const p = planes.find((x) => x.id === planId) ?? null;
      setPlan(p);
      setPaciente(p ? pacientes.find((x) => x.id === p.pacienteId) ?? null : null);
      setTabla(tablaEq);
      setConfig(cfg);
    })();
  }, [planId]);

  async function exportarPdf() {
    if (!plan || !window.nutriApi) {
      window.print();
      return;
    }
    const nombreArchivo = `plan-${(paciente?.nombre ?? "paciente").replace(/\s+/g, "_")}-${plan.fecha.slice(0, 10)}.pdf`;
    await window.nutriApi.exportPlanPdf(nombreArchivo);
  }

  if (plan === undefined) return <div className="vacio">Cargando…</div>;
  if (!plan || !paciente) return <div className="vacio">Plan no encontrado.</div>;

  const totales = sumarPlan(plan.comidas, tabla);
  const objetivoGramos = gramosDesdeMacros(plan.caloriasObjetivo, plan.distribucionMacros);
  const edad = calcularEdad(paciente.fechaNacimiento);
  const imc = calcularIMC(paciente.pesoKg, paciente.tallaCm);

  return (
    <div className="hoja-impresion">
      <div className="barra-no-imprimir">
        <button className="btn" onClick={() => navegar({ nombre: "paciente-detalle", pacienteId: paciente.id })}>
          ← Volver
        </button>
        <div className="acciones">
          <button className="btn" onClick={() => window.print()}>
            Imprimir
          </button>
          <button className="btn btn-primario" onClick={exportarPdf}>
            Exportar a PDF
          </button>
        </div>
      </div>

      <div className="hoja">
        <header className="hoja-encabezado">
          <div>
            <h1>Plan de alimentación</h1>
            <p>{plan.nombre}</p>
          </div>
          {config?.nombreMedico && (
            <div className="hoja-medico">
              <div><strong>{config.nombreMedico}</strong></div>
              {config.especialidad && <div>{config.especialidad}</div>}
              {config.cedulaProfesional && <div>Céd. Prof. {config.cedulaProfesional}</div>}
              {config.telefonoConsultorio && <div>{config.telefonoConsultorio}</div>}
            </div>
          )}
        </header>

        <section className="hoja-datos">
          <div>
            <strong>Paciente:</strong> {paciente.nombre}
          </div>
          <div>
            <strong>Edad:</strong> {edad} años · <strong>Sexo:</strong>{" "}
            {paciente.sexo === "masculino" ? "Masculino" : "Femenino"}
          </div>
          <div>
            <strong>Peso:</strong> {paciente.pesoKg} kg · <strong>Talla:</strong> {paciente.tallaCm} cm ·{" "}
            <strong>IMC:</strong> {imc.toFixed(1)}
          </div>
          <div>
            <strong>Fecha:</strong> {new Date(plan.fecha).toLocaleDateString("es-MX")}
          </div>
        </section>

        <section className="hoja-resumen">
          <div className="hoja-resumen-item">
            <span className="hoja-resumen-valor">{plan.caloriasObjetivo}</span>
            <span>kcal / día</span>
          </div>
          <div className="hoja-resumen-item">
            <span className="hoja-resumen-valor">{objetivoGramos.choG} g</span>
            <span>Carbohidratos ({plan.distribucionMacros.choPct}%)</span>
          </div>
          <div className="hoja-resumen-item">
            <span className="hoja-resumen-valor">{objetivoGramos.protG} g</span>
            <span>Proteína ({plan.distribucionMacros.protPct}%)</span>
          </div>
          <div className="hoja-resumen-item">
            <span className="hoja-resumen-valor">{objetivoGramos.lipG} g</span>
            <span>Lípidos ({plan.distribucionMacros.lipPct}%)</span>
          </div>
        </section>
        {(plan.restriccionSodioMg || plan.restriccionProteinaGKg) && (
          <p className="hoja-restricciones">
            {plan.restriccionSodioMg && <>Sodio máximo: {plan.restriccionSodioMg} mg/día. </>}
            {plan.restriccionProteinaGKg && <>Proteína objetivo: {plan.restriccionProteinaGKg} g/kg peso/día.</>}
          </p>
        )}

        <table className="hoja-tabla">
          <thead>
            <tr>
              <th>Tiempo de comida</th>
              <th>Alimentos / raciones</th>
              <th>Energía aprox.</th>
            </tr>
          </thead>
          <tbody>
            {plan.comidas
              .filter((c) => Object.values(c.intercambios).some((v) => (v ?? 0) > 0))
              .map((c) => {
                const t = sumarIntercambios(c.intercambios, tabla);
                return (
                  <tr key={c.comida}>
                    <td><strong>{ETIQUETAS_COMIDA[c.comida]}</strong></td>
                    <td>
                      {Object.entries(c.intercambios)
                        .filter(([, cant]) => (cant ?? 0) > 0)
                        .map(([grupo, cant]) => (
                          <div key={grupo}>
                            {cant} × {ETIQUETAS_GRUPO[grupo as keyof typeof ETIQUETAS_GRUPO]}
                          </div>
                        ))}
                    </td>
                    <td>{Math.round(t.kcal)} kcal</td>
                  </tr>
                );
              })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={2}><strong>Total del día</strong></td>
              <td><strong>{Math.round(totales.kcal)} kcal</strong></td>
            </tr>
          </tfoot>
        </table>

        {plan.indicaciones && (
          <section className="hoja-indicaciones">
            <h3>Indicaciones</h3>
            <p>{plan.indicaciones}</p>
          </section>
        )}

        <footer className="hoja-pie">
          Plan generado con NutriDieta. Recomendaciones basadas en guías nutricionales vigentes
          (ADA, AHA/ACC, KDOQI, Guías Alimentarias 2020-2025). Este documento no sustituye la valoración
          médica individualizada.
        </footer>
      </div>
    </div>
  );
}
