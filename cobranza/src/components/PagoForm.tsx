import { useState } from "react";
import Modal from "./Modal";
import { registrarPago } from "../lib/store";
import { ETIQUETAS_METODO } from "../lib/cuentas";
import { formatearMoneda, importeConLetra } from "../lib/dinero";
import { hoy } from "../lib/fechas";
import type { MetodoPago, Pago } from "../types";

interface Props {
  pacienteId: string;
  saldoPendiente: number;
  onCerrar: () => void;
  onGuardado: (pago: Pago) => void;
}

export default function PagoForm({ pacienteId, saldoPendiente, onCerrar, onGuardado }: Props) {
  const [monto, setMonto] = useState(saldoPendiente > 0 ? saldoPendiente : 0);
  const [fecha, setFecha] = useState(hoy());
  const [metodo, setMetodo] = useState<MetodoPago>("efectivo");
  const [referencia, setReferencia] = useState("");
  const [notas, setNotas] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    if (!(monto > 0)) return setError("El monto del pago debe ser mayor a cero.");
    if (!fecha) return setError("Indica la fecha del pago.");
    if (
      monto > saldoPendiente &&
      !confirm(
        `El pago (${formatearMoneda(monto)}) es mayor al saldo pendiente (${formatearMoneda(Math.max(0, saldoPendiente))}). ` +
          "La diferencia quedará como saldo a favor del paciente. ¿Continuar?",
      )
    )
      return;
    setGuardando(true);
    const pago = await registrarPago({
      pacienteId,
      fecha,
      monto,
      metodo,
      referencia: referencia.trim() || undefined,
      notas: notas.trim() || undefined,
    });
    onGuardado(pago);
  }

  const necesitaReferencia = metodo !== "efectivo";

  return (
    <Modal
      titulo="Registrar pago"
      onCerrar={onCerrar}
      pie={
        <>
          <button className="btn" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn btn-primario" onClick={guardar} disabled={guardando}>
            Registrar pago
          </button>
        </>
      }
    >
      {error && <div className="aviso aviso-ambar">{error}</div>}
      <p className="texto-suave" style={{ marginTop: 0, fontSize: 13 }}>
        Saldo pendiente: <strong>{formatearMoneda(saldoPendiente)}</strong>. El pago se aplica primero a los cargos
        más antiguos.
      </p>
      <div className="form-grid">
        <div className="campo">
          <label>Monto ($)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={monto}
            onChange={(e) => setMonto(Number(e.target.value))}
            autoFocus
          />
        </div>
        <div className="campo">
          <label>Fecha</label>
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </div>
        <div className="campo campo-ancho">
          <label>Método de pago</label>
          <div className="chip-grupo">
            {(Object.keys(ETIQUETAS_METODO) as MetodoPago[]).map((m) => (
              <button key={m} className={"chip" + (metodo === m ? " activo" : "")} onClick={() => setMetodo(m)}>
                {ETIQUETAS_METODO[m]}
              </button>
            ))}
          </div>
        </div>
        {necesitaReferencia && (
          <div className="campo campo-ancho">
            <label>Referencia / autorización / últimos 4 dígitos</label>
            <input value={referencia} onChange={(e) => setReferencia(e.target.value)} />
          </div>
        )}
        <div className="campo campo-ancho">
          <label>Notas</label>
          <input value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Opcional" />
        </div>
      </div>
      {monto > 0 && <p className="importe-letra">({importeConLetra(monto)})</p>}
    </Modal>
  );
}
