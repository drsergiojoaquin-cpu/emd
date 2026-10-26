import React from "react";
import type { Configuracion } from "../types";

interface Props {
  titulo: string;
  subtitulo?: React.ReactNode;
  config: Configuracion;
  onVolver: () => void;
  nombrePdf: string;
  children: React.ReactNode;
}

/** Marco común para documentos imprimibles: barra de acciones + hoja carta con encabezado del consultorio. */
export default function HojaImpresion({ titulo, subtitulo, config, onVolver, nombrePdf, children }: Props) {
  async function exportarPdf() {
    if (!window.cobraApi) {
      window.print();
      return;
    }
    await window.cobraApi.exportPdf(nombrePdf);
  }

  return (
    <div className="hoja-impresion">
      <div className="barra-no-imprimir">
        <button className="btn" onClick={onVolver}>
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
            <h1>{config.nombreConsultorio || config.nombreMedico || "Consultorio"}</h1>
            {config.nombreConsultorio && config.nombreMedico && <p>{config.nombreMedico}</p>}
            {config.especialidad && <p>{config.especialidad}</p>}
          </div>
          <div className="hoja-medico">
            <div style={{ fontSize: 16, color: "var(--texto)" }}>
              <strong>{titulo}</strong>
            </div>
            {subtitulo}
          </div>
        </header>
        {children}
        <footer className="hoja-pie">
          {[
            config.direccion,
            config.telefono && `Tel. ${config.telefono}`,
            config.correo,
            config.rfc && `RFC ${config.rfc}`,
            config.cedulaProfesional && `Céd. Prof. ${config.cedulaProfesional}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </footer>
      </div>
    </div>
  );
}
