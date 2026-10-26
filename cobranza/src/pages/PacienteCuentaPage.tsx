import { useMemo, useState } from "react";
import CargoForm from "../components/CargoForm";
import PagoForm from "../components/PagoForm";
import CancelarModal from "../components/CancelarModal";
import RecordatorioModal from "../components/RecordatorioModal";
import { useRouter } from "../lib/router";
import { useAviso, useDatos } from "../lib/useDatos";
import { cancelarCargo, cancelarPago } from "../lib/store";
import {
  calcularEstadoCuenta,
  ETIQUETAS_ESTADO_CARGO,
  ETIQUETAS_METODO,
  formatearFolio,
  totalCargo,
} from "../lib/cuentas";
import { formatearMoneda } from "../lib/dinero";
import { formatearFecha, hoy } from "../lib/fechas";
import type { Cargo, Pago } from "../types";

interface Props {
  pacienteId: string;
}

type Dialogo =
  | { tipo: "cargo" }
  | { tipo: "pago" }
  | { tipo: "recordatorio" }
  | { tipo: "cancelar-cargo"; cargo: Cargo }
  | { tipo: "cancelar-pago"; pago: Pago }
  | null;

export default function PacienteCuentaPage({ pacienteId }: Props) {
  const { navegar } = useRouter();
  const { datos, recargar } = useDatos();
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [ultimoPago, setUltimoPago] = useState<Pago | null>(null);
  const [verCancelados, setVerCancelados] = useState(false);
  const [aviso, mostrarAviso] = useAviso();

  const paciente = datos?.pacientes.find((p) => p.id === pacienteId);
  const cargos = useMemo(() => datos?.cargos.filter((c) => c.pacienteId === pacienteId) ?? [], [datos, pacienteId]);
  const pagos = useMemo(() => datos?.pagos.filter((p) => p.pacienteId === pacienteId) ?? [], [datos, pacienteId]);
  const cuenta = useMemo(() => calcularEstadoCuenta(cargos, pagos, hoy()), [cargos, pagos]);

  if (!datos) return <div className="vacio">Cargando…</div>;
  if (!paciente) return <div className="vacio">Paciente no encontrado.</div>;

  const cargosCancelados = cargos.filter((c) => c.estado === "cancelado");
  const pagosOrdenados = [...pagos]
    .filter((p) => verCancelados || p.estado === "activo")
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.folio - a.folio);
  // Los cargos activos se muestran del más reciente al más antiguo.
  const cargosActivos = [...cuenta.cargos].reverse();

  async function trasGuardarCargo(_cargo: Cargo, cobrar: boolean) {
    await recargar();
    setDialogo(cobrar ? { tipo: "pago" } : null);
    if (!cobrar) mostrarAviso("Cargo registrado.");
  }

  async function trasGuardarPago(pago: Pago) {
    await recargar();
    setDialogo(null);
    setUltimoPago(pago);
  }

  return (
    <div>
      <div className="migas">
        <button onClick={() => navegar({ nombre: "pacientes" })}>Pacientes</button> / {paciente.nombre}
      </div>
      <div className="encabezado-pagina">
        <div>
          <h1>{paciente.nombre}</h1>
          <p>
            {[paciente.telefono, paciente.correo, paciente.rfc && `RFC ${paciente.rfc}`].filter(Boolean).join(" · ") ||
              "Sin datos de contacto"}
          </p>
          {paciente.notas && <p style={{ marginTop: 4 }}>📝 {paciente.notas}</p>}
        </div>
        <div className="acciones">
          <button className="btn" onClick={() => navegar({ nombre: "paciente-editar", pacienteId })}>
            Editar datos
          </button>
          <button className="btn" onClick={() => navegar({ nombre: "estado-cuenta-imprimir", pacienteId })}>
            Estado de cuenta
          </button>
          {cuenta.saldo > 0 && (
            <button className="btn" onClick={() => setDialogo({ tipo: "recordatorio" })}>
              Recordatorio
            </button>
          )}
          <button className="btn" onClick={() => setDialogo({ tipo: "cargo" })}>
            + Nuevo cargo
          </button>
          <button className="btn btn-primario" onClick={() => setDialogo({ tipo: "pago" })}>
            Registrar pago
          </button>
        </div>
      </div>

      {ultimoPago && (
        <div className="aviso aviso-info" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>
            Pago registrado: <strong>{formatearMoneda(ultimoPago.monto)}</strong> — recibo{" "}
            {formatearFolio(ultimoPago.folio)}.
          </span>
          <span className="acciones">
            <button className="btn btn-sm btn-primario" onClick={() => navegar({ nombre: "recibo", pagoId: ultimoPago.id })}>
              Imprimir recibo
            </button>
            <button className="btn btn-sm" onClick={() => setUltimoPago(null)}>
              Cerrar
            </button>
          </span>
        </div>
      )}

      <div className="tarjetas" style={{ marginBottom: 18 }}>
        <div className={"tarjeta-stat destacada" + (cuenta.saldo > 0 && cuenta.saldoVencido > 0 ? " alerta" : "")}>
          <div className="valor">{formatearMoneda(Math.abs(cuenta.saldo))}</div>
          <div className="etiqueta">
            {cuenta.saldo > 0 ? "Saldo pendiente" : cuenta.saldo < 0 ? "Saldo a favor del paciente" : "Al corriente"}
          </div>
        </div>
        <div className="tarjeta-stat">
          <div className={"valor" + (cuenta.saldoVencido > 0 ? " texto-rojo" : "")}>
            {formatearMoneda(cuenta.saldoVencido)}
          </div>
          <div className="etiqueta">Vencido</div>
          {cuenta.diasMaxVencido > 0 && <div className="detalle">Hasta {cuenta.diasMaxVencido} días de atraso</div>}
        </div>
        <div className="tarjeta-stat">
          <div className="valor">{formatearMoneda(cuenta.totalCargos)}</div>
          <div className="etiqueta">Total cargado</div>
        </div>
        <div className="tarjeta-stat">
          <div className="valor">{formatearMoneda(cuenta.totalPagos)}</div>
          <div className="etiqueta">Total pagado</div>
        </div>
      </div>

      <div className="panel" style={{ padding: 0 }}>
        <h2 style={{ padding: "18px 20px 0" }}>Cargos</h2>
        {cargosActivos.length === 0 ? (
          <div className="vacio">Sin cargos. Usa “Nuevo cargo” para registrar una consulta o estudio.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Concepto</th>
                <th>Vence</th>
                <th>Estado</th>
                <th className="num">Total</th>
                <th className="num">Pagado</th>
                <th className="num">Saldo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {cargosActivos.map(({ cargo, total, pagado, saldo, estado, diasVencido }) => (
                <tr key={cargo.id}>
                  <td>{formatearFecha(cargo.fecha)}</td>
                  <td>
                    {cargo.concepto}
                    {cargo.cantidad > 1 && <span className="texto-suave"> ×{cargo.cantidad}</span>}
                    {cargo.descuento > 0 && (
                      <div className="texto-suave" style={{ fontSize: 12 }}>
                        Descuento {formatearMoneda(cargo.descuento)}
                      </div>
                    )}
                    {cargo.notas && (
                      <div className="texto-suave" style={{ fontSize: 12 }}>
                        {cargo.notas}
                      </div>
                    )}
                  </td>
                  <td>{formatearFecha(cargo.fechaVencimiento)}</td>
                  <td>
                    <span className={"badge " + ETIQUETAS_ESTADO_CARGO[estado].clase}>
                      {ETIQUETAS_ESTADO_CARGO[estado].texto}
                      {estado === "vencido" && ` · ${diasVencido} d`}
                    </span>
                  </td>
                  <td className="num">{formatearMoneda(total)}</td>
                  <td className="num">{formatearMoneda(pagado)}</td>
                  <td className={"num" + (estado === "vencido" ? " texto-rojo" : "")}>{formatearMoneda(saldo)}</td>
                  <td className="num">
                    <button className="btn btn-sm btn-peligro" onClick={() => setDialogo({ tipo: "cancelar-cargo", cargo })}>
                      Cancelar
                    </button>
                  </td>
                </tr>
              ))}
              {verCancelados &&
                cargosCancelados.map((c) => (
                  <tr key={c.id} className="cancelado">
                    <td>{formatearFecha(c.fecha)}</td>
                    <td>
                      {c.concepto}
                      <div style={{ fontSize: 12 }}>Motivo: {c.motivoCancelacion}</div>
                    </td>
                    <td>{formatearFecha(c.fechaVencimiento)}</td>
                    <td>
                      <span className="badge badge-gris">Cancelado</span>
                    </td>
                    <td className="num">{formatearMoneda(totalCargo(c))}</td>
                    <td />
                    <td />
                    <td />
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="panel" style={{ padding: 0 }}>
        <h2 style={{ padding: "18px 20px 0" }}>Pagos</h2>
        {pagosOrdenados.length === 0 ? (
          <div className="vacio">Sin pagos registrados.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Recibo</th>
                <th>Fecha</th>
                <th>Método</th>
                <th>Referencia</th>
                <th className="num">Monto</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {pagosOrdenados.map((p) => (
                <tr key={p.id} className={p.estado === "cancelado" ? "cancelado" : ""}>
                  <td>{formatearFolio(p.folio)}</td>
                  <td>{formatearFecha(p.fecha)}</td>
                  <td>{ETIQUETAS_METODO[p.metodo]}</td>
                  <td>
                    {p.referencia || "—"}
                    {p.estado === "cancelado" && <div style={{ fontSize: 12 }}>Motivo: {p.motivoCancelacion}</div>}
                  </td>
                  <td className="num">{formatearMoneda(p.monto)}</td>
                  <td className="num">
                    <span className="acciones" style={{ justifyContent: "flex-end" }}>
                      <button className="btn btn-sm" onClick={() => navegar({ nombre: "recibo", pagoId: p.id })}>
                        Recibo
                      </button>
                      {p.estado === "activo" && (
                        <button className="btn btn-sm btn-peligro" onClick={() => setDialogo({ tipo: "cancelar-pago", pago: p })}>
                          Cancelar
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(cargosCancelados.length > 0 || pagos.some((p) => p.estado === "cancelado")) && (
        <button className="enlace" onClick={() => setVerCancelados((v) => !v)}>
          {verCancelados ? "Ocultar movimientos cancelados" : "Mostrar movimientos cancelados"}
        </button>
      )}

      {dialogo?.tipo === "cargo" && (
        <CargoForm
          pacienteId={pacienteId}
          servicios={datos.servicios}
          config={datos.config}
          onCerrar={() => setDialogo(null)}
          onGuardado={trasGuardarCargo}
        />
      )}
      {dialogo?.tipo === "pago" && (
        <PagoForm
          pacienteId={pacienteId}
          saldoPendiente={cuenta.saldo}
          onCerrar={() => setDialogo(null)}
          onGuardado={trasGuardarPago}
        />
      )}
      {dialogo?.tipo === "recordatorio" && (
        <RecordatorioModal
          paciente={paciente}
          cuenta={cuenta}
          config={datos.config}
          onCerrar={() => setDialogo(null)}
          onEnviado={async () => {
            await recargar();
            setDialogo(null);
            mostrarAviso("Recordatorio marcado como enviado.");
          }}
        />
      )}
      {dialogo?.tipo === "cancelar-cargo" && (
        <CancelarModal
          titulo="Cancelar cargo"
          descripcion={`Se cancelará “${dialogo.cargo.concepto}” por ${formatearMoneda(totalCargo(dialogo.cargo))}. El cargo se conserva en el historial como cancelado.`}
          onCerrar={() => setDialogo(null)}
          onConfirmar={async (motivo) => {
            await cancelarCargo(dialogo.cargo.id, motivo);
            await recargar();
            setDialogo(null);
            mostrarAviso("Cargo cancelado.");
          }}
        />
      )}
      {dialogo?.tipo === "cancelar-pago" && (
        <CancelarModal
          titulo="Cancelar pago"
          descripcion={`Se cancelará el recibo ${formatearFolio(dialogo.pago.folio)} por ${formatearMoneda(dialogo.pago.monto)}. El folio no se reutiliza y el saldo del paciente se recalcula.`}
          onCerrar={() => setDialogo(null)}
          onConfirmar={async (motivo) => {
            await cancelarPago(dialogo.pago.id, motivo);
            await recargar();
            setDialogo(null);
            if (ultimoPago?.id === dialogo.pago.id) setUltimoPago(null);
            mostrarAviso("Pago cancelado.");
          }}
        />
      )}

      {aviso && <div className="toast">{aviso}</div>}
    </div>
  );
}
