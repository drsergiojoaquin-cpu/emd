import { useState } from "react";
import Modal from "./Modal";
import { crearCargo } from "../lib/store";
import { ETIQUETAS_CATEGORIA, totalCargo } from "../lib/cuentas";
import { formatearMoneda } from "../lib/dinero";
import { hoy, sumarDias } from "../lib/fechas";
import type { Cargo, CategoriaServicio, Configuracion, Servicio } from "../types";

interface Props {
  pacienteId: string;
  servicios: Servicio[];
  config: Configuracion;
  onCerrar: () => void;
  /** `cobrar` indica que el usuario quiere registrar el pago enseguida. */
  onGuardado: (cargo: Cargo, cobrar: boolean) => void;
}

export default function CargoForm({ pacienteId, servicios, config, onCerrar, onGuardado }: Props) {
  const activos = servicios.filter((s) => s.activo);
  const fechaInicial = hoy();
  const [servicioId, setServicioId] = useState<string>(activos[0]?.id ?? "");
  const [concepto, setConcepto] = useState(activos[0]?.nombre ?? "");
  const [categoria, setCategoria] = useState<CategoriaServicio>(activos[0]?.categoria ?? "consulta");
  const [cantidad, setCantidad] = useState(1);
  const [precio, setPrecio] = useState(activos[0]?.precio ?? 0);
  const [descuento, setDescuento] = useState(0);
  const [fecha, setFecha] = useState(fechaInicial);
  const [vencimiento, setVencimiento] = useState(sumarDias(fechaInicial, config.diasCredito));
  const [notas, setNotas] = useState("");
  const [error, setError] = useState<string | null>(null);

  function elegirServicio(id: string) {
    setServicioId(id);
    const s = servicios.find((x) => x.id === id);
    if (s) {
      setConcepto(s.nombre);
      setCategoria(s.categoria);
      setPrecio(s.precio);
    } else {
      setConcepto("");
    }
  }

  function cambiarFecha(nueva: string) {
    setFecha(nueva);
    if (nueva) setVencimiento(sumarDias(nueva, config.diasCredito));
  }

  const total = totalCargo({ cantidad, precioUnitario: precio, descuento });

  async function guardar(cobrar: boolean) {
    if (!concepto.trim()) return setError("Escribe el concepto del cargo.");
    if (!(cantidad > 0)) return setError("La cantidad debe ser mayor a cero.");
    if (!(precio >= 0)) return setError("El precio no puede ser negativo.");
    if (!fecha || !vencimiento) return setError("Indica la fecha del cargo y la fecha límite de pago.");
    if (vencimiento < fecha) return setError("La fecha límite no puede ser anterior a la fecha del cargo.");
    const cargo = await crearCargo({
      pacienteId,
      fecha,
      fechaVencimiento: vencimiento,
      servicioId: servicioId || undefined,
      concepto: concepto.trim(),
      categoria,
      cantidad,
      precioUnitario: precio,
      descuento: descuento || 0,
      notas: notas.trim() || undefined,
    });
    onGuardado(cargo, cobrar);
  }

  return (
    <Modal
      titulo="Nuevo cargo"
      onCerrar={onCerrar}
      pie={
        <>
          <button className="btn" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="btn" onClick={() => guardar(false)}>
            Guardar (queda pendiente)
          </button>
          <button className="btn btn-primario" onClick={() => guardar(true)}>
            Guardar y cobrar
          </button>
        </>
      }
    >
      {error && <div className="aviso aviso-ambar">{error}</div>}
      <div className="form-grid">
        <div className="campo campo-ancho">
          <label>Servicio</label>
          <select value={servicioId} onChange={(e) => elegirServicio(e.target.value)}>
            {activos.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} — {formatearMoneda(s.precio)}
              </option>
            ))}
            <option value="">Otro concepto (escribir)…</option>
          </select>
        </div>
        <div className="campo campo-ancho">
          <label>Concepto</label>
          <input value={concepto} onChange={(e) => setConcepto(e.target.value)} />
        </div>
        <div className="campo">
          <label>Categoría</label>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaServicio)}>
            {Object.entries(ETIQUETAS_CATEGORIA).map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label>Cantidad</label>
          <input type="number" min={1} step={1} value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} />
        </div>
        <div className="campo">
          <label>Precio unitario ($)</label>
          <input type="number" min={0} step="0.01" value={precio} onChange={(e) => setPrecio(Number(e.target.value))} />
        </div>
        <div className="campo">
          <label>Descuento ($)</label>
          <input
            type="number"
            min={0}
            step="0.01"
            value={descuento}
            onChange={(e) => setDescuento(Number(e.target.value))}
          />
        </div>
        <div className="campo">
          <label>Fecha del cargo</label>
          <input type="date" value={fecha} onChange={(e) => cambiarFecha(e.target.value)} />
        </div>
        <div className="campo">
          <label>Fecha límite de pago</label>
          <input type="date" value={vencimiento} onChange={(e) => setVencimiento(e.target.value)} />
        </div>
        <div className="campo campo-ancho">
          <label>Notas</label>
          <input value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Opcional" />
        </div>
      </div>
      <div className="total-linea">
        <span>Total del cargo</span>
        <strong>{formatearMoneda(total)}</strong>
      </div>
    </Modal>
  );
}
