import { useMemo } from "react";
import HojaImpresion from "../components/HojaImpresion";
import { useRouter } from "../lib/router";
import { useDatos } from "../lib/useDatos";
import { calcularEstadoCuenta, movimientosCuenta } from "../lib/cuentas";
import { formatearMoneda } from "../lib/dinero";
import { formatearFecha, formatearFechaLarga, hoy } from "../lib/fechas";

interface Props {
  pacienteId: string;
}

export default function EstadoCuentaImprimirPage({ pacienteId }: Props) {
  const { navegar } = useRouter();
  const { datos } = useDatos();
  const fecha = hoy();

  const paciente = datos?.pacientes.find((p) => p.id === pacienteId);
  const { cuenta, movimientos, pendientes } = useMemo(() => {
    const cargos = datos?.cargos.filter((c) => c.pacienteId === pacienteId) ?? [];
    const pagos = datos?.pagos.filter((p) => p.pacienteId === pacienteId) ?? [];
    const cuenta = calcularEstadoCuenta(cargos, pagos, fecha);
    return {
      cuenta,
      movimientos: movimientosCuenta(cargos, pagos),
      pendientes: cuenta.cargos.filter((c) => c.saldo > 0),
    };
  }, [datos, pacienteId, fecha]);

  if (!datos) return <div className="vacio">Cargando…</div>;
  if (!paciente) return <div className="vacio">Paciente no encontrado.</div>;

  return (
    <HojaImpresion
      titulo="ESTADO DE CUENTA"
      subtitulo={<div>Al {formatearFechaLarga(fecha)}</div>}
      config={datos.config}
      onVolver={() => navegar({ nombre: "paciente-cuenta", pacienteId })}
      nombrePdf={`estado-cuenta-${paciente.nombre.replace(/\s+/g, "_")}-${fecha}.pdf`}
    >
      <section className="hoja-datos">
        <div>
          <strong>Paciente:</strong> {paciente.nombre}
        </div>
        {paciente.telefono && (
          <div>
            <strong>Teléfono:</strong> {paciente.telefono}
          </div>
        )}
      </section>

      <section className="hoja-resumen">
        <div className="hoja-resumen-item">
          <span className="hoja-resumen-valor">{formatearMoneda(cuenta.totalCargos)}</span>
          <span>Total de cargos</span>
        </div>
        <div className="hoja-resumen-item">
          <span className="hoja-resumen-valor">{formatearMoneda(cuenta.totalPagos)}</span>
          <span>Total pagado</span>
        </div>
        <div className="hoja-resumen-item">
          <span className="hoja-resumen-valor">{formatearMoneda(cuenta.saldo)}</span>
          <span>{cuenta.saldo < 0 ? "Saldo a favor" : "Saldo actual"}</span>
        </div>
        <div className="hoja-resumen-item">
          <span className="hoja-resumen-valor">{formatearMoneda(cuenta.saldoVencido)}</span>
          <span>Saldo vencido</span>
        </div>
      </section>

      <h3 style={{ fontSize: 13, margin: "18px 0 6px" }}>Movimientos</h3>
      <table className="hoja-tabla">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Descripción</th>
            <th className="num">Cargo</th>
            <th className="num">Abono</th>
            <th className="num">Saldo</th>
          </tr>
        </thead>
        <tbody>
          {movimientos.length === 0 ? (
            <tr>
              <td colSpan={5}>Sin movimientos.</td>
            </tr>
          ) : (
            movimientos.map((m, i) => (
              <tr key={i}>
                <td>{formatearFecha(m.fecha)}</td>
                <td>{m.descripcion}</td>
                <td className="num">{m.cargo ? formatearMoneda(m.cargo) : ""}</td>
                <td className="num">{m.abono ? formatearMoneda(m.abono) : ""}</td>
                <td className="num">{formatearMoneda(m.saldo)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {pendientes.length > 0 && (
        <>
          <h3 style={{ fontSize: 13, margin: "18px 0 6px" }}>Cargos con saldo pendiente</h3>
          <table className="hoja-tabla">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Fecha límite</th>
                <th className="num">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {pendientes.map((c) => (
                <tr key={c.cargo.id}>
                  <td>{c.cargo.concepto}</td>
                  <td>
                    {formatearFecha(c.cargo.fechaVencimiento)}
                    {c.diasVencido > 0 && ` (vencido hace ${c.diasVencido} días)`}
                  </td>
                  <td className="num">{formatearMoneda(c.saldo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </HojaImpresion>
  );
}
