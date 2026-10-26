import { useEffect, useState } from "react";
import { PLANTILLA_RECORDATORIO_DEFECTO } from "../data/servicios";
import {
  esRespaldoValido,
  generarRespaldo,
  guardarConfiguracion,
  obtenerConfiguracion,
  restaurarRespaldo,
} from "../lib/store";
import { useAviso } from "../lib/useDatos";
import type { Configuracion } from "../types";

type CampoTexto = Exclude<keyof Configuracion, "diasCredito" | "siguienteFolio" | "plantillaRecordatorio">;

const CAMPOS: [CampoTexto, string][] = [
  ["nombreConsultorio", "Nombre del consultorio"],
  ["nombreMedico", "Nombre del médico"],
  ["especialidad", "Especialidad"],
  ["cedulaProfesional", "Cédula profesional"],
  ["rfc", "RFC"],
  ["telefono", "Teléfono"],
  ["correo", "Correo electrónico"],
  ["direccion", "Dirección"],
];

export default function ConfiguracionPage() {
  const [config, setConfig] = useState<Configuracion | null>(null);
  const [aviso, mostrarAviso] = useAviso();

  useEffect(() => {
    obtenerConfiguracion().then(setConfig);
  }, []);

  if (!config) return <div className="vacio">Cargando…</div>;

  function actualizar<K extends keyof Configuracion>(campo: K, valor: Configuracion[K]) {
    setConfig((c) => (c ? { ...c, [campo]: valor } : c));
  }

  async function guardar() {
    if (!config) return;
    await guardarConfiguracion({
      ...config,
      diasCredito: Math.max(0, Math.round(config.diasCredito || 0)),
      siguienteFolio: Math.max(1, Math.round(config.siguienteFolio || 1)),
    });
    mostrarAviso("Configuración guardada.");
  }

  async function exportarRespaldo() {
    const contenido = JSON.stringify(await generarRespaldo(), null, 2);
    const nombre = `cobramed-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    if (window.cobraApi) {
      const r = await window.cobraApi.exportJson(nombre, contenido);
      if (r.canceled) return;
    } else {
      const url = URL.createObjectURL(new Blob([contenido], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = nombre;
      a.click();
      URL.revokeObjectURL(url);
    }
    mostrarAviso("Respaldo exportado.");
  }

  async function importarRespaldo() {
    if (!window.cobraApi) {
      alert("La importación de respaldos solo está disponible en la aplicación de escritorio.");
      return;
    }
    const resultado = await window.cobraApi.importJson();
    if (resultado.canceled || !resultado.content) return;
    let respaldo: unknown;
    try {
      respaldo = JSON.parse(resultado.content);
    } catch {
      alert("El archivo no es un JSON válido.");
      return;
    }
    if (!esRespaldoValido(respaldo)) {
      alert("El archivo no es un respaldo de CobraMed.");
      return;
    }
    if (!confirm("Esto reemplazará TODOS los datos actuales (pacientes, cargos, pagos, servicios y configuración). ¿Continuar?"))
      return;
    await restaurarRespaldo(respaldo);
    setConfig(await obtenerConfiguracion());
    mostrarAviso("Respaldo importado correctamente.");
  }

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Configuración</h1>
          <p>Datos que aparecen en recibos y estados de cuenta, reglas de cobro y respaldo de la información.</p>
        </div>
        <div className="acciones">
          <button className="btn btn-primario" onClick={guardar}>
            Guardar configuración
          </button>
        </div>
      </div>

      <div className="panel">
        <h2>Datos del consultorio</h2>
        <div className="form-grid">
          {CAMPOS.map(([campo, etiqueta]) => (
            <div key={campo} className={"campo" + (campo === "direccion" ? " campo-ancho" : "")}>
              <label>{etiqueta}</label>
              <input value={config[campo]} onChange={(e) => actualizar(campo, e.target.value)} />
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Reglas de cobro</h2>
        <div className="form-grid">
          <div className="campo">
            <label>Días de plazo para pagar un cargo</label>
            <input
              type="number"
              min={0}
              value={config.diasCredito}
              onChange={(e) => actualizar("diasCredito", Number(e.target.value))}
            />
            <span className="texto-suave" style={{ fontSize: 12 }}>
              0 = el cargo vence el mismo día. Se puede cambiar en cada cargo.
            </span>
          </div>
          <div className="campo">
            <label>Siguiente folio de recibo</label>
            <input
              type="number"
              min={1}
              value={config.siguienteFolio}
              onChange={(e) => actualizar("siguienteFolio", Number(e.target.value))}
            />
            <span className="texto-suave" style={{ fontSize: 12 }}>
              Útil si continúas una numeración previa. Nunca se repite un folio ya usado.
            </span>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2>Plantilla de recordatorio de adeudo</h2>
        <p className="texto-suave" style={{ fontSize: 13, marginTop: 0 }}>
          Variables disponibles: <code>{"{paciente}"}</code> <code>{"{saldo}"}</code> <code>{"{vencido}"}</code>{" "}
          <code>{"{consultorio}"}</code> <code>{"{medico}"}</code> <code>{"{telefono}"}</code>
        </p>
        <textarea
          className="mensaje-recordatorio"
          value={config.plantillaRecordatorio}
          onChange={(e) => actualizar("plantillaRecordatorio", e.target.value)}
        />
        <button
          className="btn btn-sm"
          style={{ marginTop: 8 }}
          onClick={() => actualizar("plantillaRecordatorio", PLANTILLA_RECORDATORIO_DEFECTO)}
        >
          Restaurar texto predeterminado
        </button>
      </div>

      <div className="panel">
        <h2>Respaldo de datos</h2>
        <p className="texto-suave" style={{ fontSize: 13, marginTop: 0 }}>
          Toda la información se guarda únicamente en este equipo. Exporta un respaldo con regularidad (por ejemplo a
          una USB o a tu nube) para no perder el historial de cobranza.
        </p>
        <div className="acciones">
          <button className="btn" onClick={exportarRespaldo}>
            Exportar respaldo (.json)
          </button>
          <button className="btn btn-peligro" onClick={importarRespaldo}>
            Importar respaldo…
          </button>
        </div>
      </div>
      {aviso && <div className="toast">{aviso}</div>}
    </div>
  );
}
