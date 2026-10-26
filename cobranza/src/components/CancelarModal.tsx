import { useState } from "react";
import Modal from "./Modal";

interface Props {
  titulo: string;
  descripcion: string;
  onCerrar: () => void;
  onConfirmar: (motivo: string) => void;
}

/** Pide el motivo de cancelación (Electron no soporta `window.prompt`). */
export default function CancelarModal({ titulo, descripcion, onCerrar, onConfirmar }: Props) {
  const [motivo, setMotivo] = useState("");
  return (
    <Modal
      titulo={titulo}
      onCerrar={onCerrar}
      pie={
        <>
          <button className="btn" onClick={onCerrar}>
            Volver
          </button>
          <button className="btn btn-peligro" disabled={!motivo.trim()} onClick={() => onConfirmar(motivo.trim())}>
            Confirmar cancelación
          </button>
        </>
      }
    >
      <p style={{ marginTop: 0, fontSize: 13.5 }}>{descripcion}</p>
      <div className="campo">
        <label>Motivo de la cancelación *</label>
        <input value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus />
      </div>
    </Modal>
  );
}
