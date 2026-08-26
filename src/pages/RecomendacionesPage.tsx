import { useEffect, useState } from "react";
import {
  generarRespaldo,
  guardarConfiguracion,
  guardarRecomendaciones,
  listarRecomendaciones,
  obtenerConfiguracion,
  restaurarRecomendacionesDefecto,
  restaurarRespaldo,
} from "../lib/store";
import { ETIQUETAS_PATOLOGIA } from "../lib/nutrition";
import type { ConfiguracionClinica, RecomendacionNutricional } from "../types";

export default function RecomendacionesPage() {
  const [recos, setRecos] = useState<RecomendacionNutricional[]>([]);
  const [config, setConfig] = useState<ConfiguracionClinica>({ nombreMedico: "" });
  const [cargando, setCargando] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([listarRecomendaciones(), obtenerConfiguracion()]).then(([r, c]) => {
      setRecos(r);
      setConfig(c);
      setCargando(false);
    });
  }, []);

  function mostrarAviso(msg: string) {
    setAviso(msg);
    setTimeout(() => setAviso(null), 2500);
  }

  function actualizarReco(patologia: string, cambios: Partial<RecomendacionNutricional>) {
    setRecos((lista) => lista.map((r) => (r.patologia === patologia ? { ...r, ...cambios } : r)));
  }

  async function guardarTodo() {
    await guardarRecomendaciones(recos);
    mostrarAviso("Recomendaciones nutricionales guardadas.");
  }

  async function restaurar() {
    if (!confirm("¿Restaurar las recomendaciones a los valores predeterminados basados en las guías vigentes?")) return;
    setRecos(await restaurarRecomendacionesDefecto());
    mostrarAviso("Recomendaciones restauradas.");
  }

  async function guardarDatosClinica() {
    await guardarConfiguracion(config);
    mostrarAviso("Datos del consultorio guardados.");
  }

  async function exportarRespaldo() {
    const respaldo = await generarRespaldo();
    const contenido = JSON.stringify(respaldo, null, 2);
    if (window.nutriApi) {
      await window.nutriApi.exportJson(`nutridieta-respaldo-${new Date().toISOString().slice(0, 10)}.json`, contenido);
    } else {
      const blob = new Blob([contenido], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nutridieta-respaldo.json";
      a.click();
      URL.revokeObjectURL(url);
    }
    mostrarAviso("Respaldo exportado.");
  }

  async function importarRespaldo() {
    if (!window.nutriApi) {
      alert("La importación de respaldos solo está disponible en la aplicación de escritorio.");
      return;
    }
    const resultado = await window.nutriApi.importJson();
    if (resultado.canceled || !resultado.content) return;
    try {
      const respaldo = JSON.parse(resultado.content);
      if (!confirm("Esto reemplazará todos los datos actuales (pacientes, planes, alimentos, plantillas y recomendaciones). ¿Continuar?"))
        return;
      await restaurarRespaldo(respaldo);
      window.location.reload();
    } catch {
      alert("El archivo seleccionado no es un respaldo válido.");
    }
  }

  if (cargando) return <div className="vacio">Cargando…</div>;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Recomendaciones nutricionales</h1>
          <p>
            Distribución de macronutrientes y límites clínicos por patología. Son el punto de partida
            que usa el constructor de planes; edítalos cuando cambien las guías de referencia.
          </p>
        </div>
        <div className="acciones">
          <button className="btn" onClick={restaurar}>
            Restaurar predeterminados
          </button>
          <button className="btn btn-primario" onClick={guardarTodo}>
            Guardar cambios
          </button>
        </div>
      </div>

      {aviso && <div className="aviso aviso-info">{aviso}</div>}

      {recos.map((r) => (
        <div className="panel" key={r.patologia}>
          <h2>{ETIQUETAS_PATOLOGIA[r.patologia]}</h2>
          <p style={{ marginTop: -8, fontSize: 12.5, color: "var(--texto-suave)" }}>Fuente: {r.fuente}</p>
          <div className="form-grid tres">
            <div className="campo">
              <label>Carbohidratos %</label>
              <input
                type="number"
                value={r.distribucionMacros.choPct}
                onChange={(e) =>
                  actualizarReco(r.patologia, { distribucionMacros: { ...r.distribucionMacros, choPct: Number(e.target.value) } })
                }
              />
            </div>
            <div className="campo">
              <label>Proteína %</label>
              <input
                type="number"
                value={r.distribucionMacros.protPct}
                onChange={(e) =>
                  actualizarReco(r.patologia, { distribucionMacros: { ...r.distribucionMacros, protPct: Number(e.target.value) } })
                }
              />
            </div>
            <div className="campo">
              <label>Lípidos %</label>
              <input
                type="number"
                value={r.distribucionMacros.lipPct}
                onChange={(e) =>
                  actualizarReco(r.patologia, { distribucionMacros: { ...r.distribucionMacros, lipPct: Number(e.target.value) } })
                }
              />
            </div>
            <div className="campo">
              <label>Sodio máx. (mg/día)</label>
              <input
                type="number"
                value={r.sodioMgMax ?? ""}
                onChange={(e) => actualizarReco(r.patologia, { sodioMgMax: e.target.value === "" ? undefined : Number(e.target.value) })}
              />
            </div>
            <div className="campo">
              <label>Fibra mín. (g/día)</label>
              <input
                type="number"
                value={r.fibraGMin ?? ""}
                onChange={(e) => actualizarReco(r.patologia, { fibraGMin: e.target.value === "" ? undefined : Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="campo" style={{ marginTop: 12 }}>
            <label>Notas clínicas</label>
            <textarea rows={3} value={r.notas} onChange={(e) => actualizarReco(r.patologia, { notas: e.target.value })} />
          </div>
        </div>
      ))}

      <div className="panel">
        <h2>Datos del consultorio (aparecen en los planes impresos)</h2>
        <div className="form-grid tres">
          <div className="campo">
            <label>Nombre del médico</label>
            <input
              value={config.nombreMedico}
              onChange={(e) => setConfig({ ...config, nombreMedico: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Especialidad</label>
            <input
              value={config.especialidad ?? ""}
              onChange={(e) => setConfig({ ...config, especialidad: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Cédula profesional</label>
            <input
              value={config.cedulaProfesional ?? ""}
              onChange={(e) => setConfig({ ...config, cedulaProfesional: e.target.value })}
            />
          </div>
          <div className="campo">
            <label>Teléfono de consultorio</label>
            <input
              value={config.telefonoConsultorio ?? ""}
              onChange={(e) => setConfig({ ...config, telefonoConsultorio: e.target.value })}
            />
          </div>
        </div>
        <div className="acciones" style={{ marginTop: 14 }}>
          <button className="btn btn-primario" onClick={guardarDatosClinica}>
            Guardar datos del consultorio
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Respaldo de datos</h2>
        <p style={{ fontSize: 13.5, color: "var(--texto-suave)" }}>
          Exporta todos los pacientes, planes, alimentos, plantillas y recomendaciones a un archivo
          JSON, o restaura desde un respaldo previo.
        </p>
        <div className="acciones">
          <button className="btn" onClick={exportarRespaldo}>
            Exportar respaldo (.json)
          </button>
          <button className="btn" onClick={importarRespaldo}>
            Importar respaldo (.json)
          </button>
        </div>
      </div>
    </div>
  );
}
