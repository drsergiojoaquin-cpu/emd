import { useState } from "react";
import Modal from "./Modal";
import { guardarPaciente } from "../lib/store";
import { generarRecordatorio, telefonoWhatsApp, type EstadoCuenta } from "../lib/cuentas";
import { formatearFecha, hoy } from "../lib/fechas";
import type { Configuracion, Paciente } from "../types";

interface Props {
  paciente: Paciente;
  cuenta: EstadoCuenta;
  config: Configuracion;
  onCerrar: () => void;
  onEnviado: () => void;
}

export default function RecordatorioModal({ paciente, cuenta, config, onCerrar, onEnviado }: Props) {
  const [texto, setTexto] = useState(() =>
    generarRecordatorio(config.plantillaRecordatorio, paciente, cuenta, config),
  );
  const [copiado, setCopiado] = useState(false);
  const whatsapp = telefonoWhatsApp(paciente.telefono);

  async function marcarEnviado() {
    await guardarPaciente({ ...paciente, ultimoRecordatorio: hoy() });
    onEnviado();
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      alert("No se pudo copiar automáticamente; selecciona el texto y cópialo manualmente.");
    }
  }

  function abrirWhatsApp() {
    if (!whatsapp) return;
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`, "_blank");
  }

  function abrirCorreo() {
    if (!paciente.correo) return;
    const asunto = `Recordatorio de saldo pendiente — ${config.nombreConsultorio || config.nombreMedico || "Consultorio"}`;
    window.open(
      `mailto:${paciente.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto)}`,
      "_blank",
    );
  }

  return (
    <Modal
      titulo={`Recordatorio para ${paciente.nombre}`}
      onCerrar={onCerrar}
      pie={
        <>
          <button className="btn" onClick={onCerrar}>
            Cerrar
          </button>
          <button className="btn btn-primario" onClick={marcarEnviado}>
            Marcar como enviado hoy
          </button>
        </>
      }
    >
      {paciente.ultimoRecordatorio && (
        <div className="aviso aviso-info">
          Último recordatorio enviado: {formatearFecha(paciente.ultimoRecordatorio)}.
        </div>
      )}
      <textarea className="mensaje-recordatorio" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <div className="acciones" style={{ marginTop: 12 }}>
        <button className="btn" onClick={copiar}>
          {copiado ? "✓ Copiado" : "Copiar texto"}
        </button>
        <button
          className="btn"
          onClick={abrirWhatsApp}
          disabled={!whatsapp}
          title={whatsapp ? "" : "El paciente no tiene un teléfono válido"}
        >
          Abrir en WhatsApp
        </button>
        <button
          className="btn"
          onClick={abrirCorreo}
          disabled={!paciente.correo}
          title={paciente.correo ? "" : "El paciente no tiene correo registrado"}
        >
          Enviar por correo
        </button>
      </div>
      <p className="texto-suave" style={{ fontSize: 12, marginBottom: 0 }}>
        El texto se puede editar antes de enviarlo. La plantilla se cambia en “Configuración”.
      </p>
    </Modal>
  );
}
