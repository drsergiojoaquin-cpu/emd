import React from "react";

interface Props {
  titulo: string;
  onCerrar: () => void;
  pie?: React.ReactNode;
  children: React.ReactNode;
}

export default function Modal({ titulo, onCerrar, pie, children }: Props) {
  return (
    <div className="fondo-modal" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="modal" role="dialog" aria-label={titulo}>
        <div className="modal-encabezado">
          <h2>{titulo}</h2>
          <button className="cerrar" onClick={onCerrar} aria-label="Cerrar">
            ×
          </button>
        </div>
        <div className="modal-cuerpo">{children}</div>
        {pie && <div className="modal-pie">{pie}</div>}
      </div>
    </div>
  );
}
