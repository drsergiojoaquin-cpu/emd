import { useMemo } from "react";
import { useRouter } from "../lib/router";
import { useDatos } from "../lib/useDatos";
import { cuentasPorPaciente, enRango, ETIQUETAS_METODO, formatearFolio } from "../lib/cuentas";
import { formatearMoneda, sumar } from "../lib/dinero";
import { finDeMes, formatearFecha, hoy, inicioDeMes } from "../lib/fechas";

export default function TableroPage() {
  const { navegar } = useRouter();
  const { datos } = useDatos();

  const resumen = useMemo(() => {
    if (!datos) return null;
    const fecha = hoy();
    const pagosActivos = datos.pagos.filter((p) => p.estado === "activo");
    const pagosHoy = pagosActivos.filter((p) => p.fecha === fecha);
    const pagosMes = pagosActivos.filter((p) => enRango(p.fecha, inicioDeMes(fecha), finDeMes(fecha)));
    const cuentas = cuentasPorPaciente(datos.pacientes, datos.cargos, datos.pagos, fecha);
    const conAdeudo = datos.pacientes
      .map((p) => ({ paciente: p, cuenta: cuentas.get(p.id)! }))
      .filter((x) => x.cuenta.saldo > 0);
    const vencidos = conAdeudo.filter((x) => x.cuenta.saldoVencido > 0);
    return {
      cobradoHoy: sumar(pagosHoy.map((p) => p.monto)),
      nPagosHoy: pagosHoy.length,
      cobradoMes: sumar(pagosMes.map((p) => p.monto)),
      porCobrar: sumar(conAdeudo.map((x) => x.cuenta.saldo)),
      nConAdeudo: conAdeudo.length,
      vencido: sumar(vencidos.map((x) => x.cuenta.saldoVencido)),
      nVencidos: vencidos.length,
      ultimosPagos: [...datos.pagos]
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.folio - a.folio)
        .slice(0, 8),
      mayoresVencidos: [...vencidos].sort((a, b) => b.cuenta.saldoVencido - a.cuenta.saldoVencido).slice(0, 8),
    };
  }, [datos]);

  if (!datos || !resumen) return <div className="vacio">Cargando…</div>;

  const nombrePaciente = (id: string) => datos.pacientes.find((p) => p.id === id)?.nombre ?? "—";

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Tablero</h1>
          <p>Resumen de la cobranza del consultorio al {formatearFecha(hoy())}.</p>
        </div>
        <div className="acciones">
          <button className="btn" onClick={() => navegar({ nombre: "paciente-nuevo" })}>
            + Nuevo paciente
          </button>
          <button className="btn btn-primario" onClick={() => navegar({ nombre: "pacientes" })}>
            Registrar cargo o pago
          </button>
        </div>
      </div>

      {!datos.config.nombreConsultorio && !datos.config.nombreMedico && (
        <div className="aviso aviso-ambar">
          Aún no capturas los datos del consultorio que aparecerán en los recibos.{" "}
          <button className="enlace" onClick={() => navegar({ nombre: "configuracion" })}>
            Ir a Configuración
          </button>
        </div>
      )}

      <div className="tarjetas" style={{ marginBottom: 18 }}>
        <div className="tarjeta-stat destacada">
          <div className="valor">{formatearMoneda(resumen.cobradoHoy)}</div>
          <div className="etiqueta">Cobrado hoy</div>
          <div className="detalle">{resumen.nPagosHoy} pago(s)</div>
        </div>
        <div className="tarjeta-stat">
          <div className="valor">{formatearMoneda(resumen.cobradoMes)}</div>
          <div className="etiqueta">Cobrado este mes</div>
        </div>
        <div className="tarjeta-stat">
          <div className="valor">{formatearMoneda(resumen.porCobrar)}</div>
          <div className="etiqueta">Saldo total por cobrar</div>
          <div className="detalle">{resumen.nConAdeudo} paciente(s) con saldo</div>
        </div>
        <div className={"tarjeta-stat" + (resumen.vencido > 0 ? " alerta" : "")}>
          <div className="valor">{formatearMoneda(resumen.vencido)}</div>
          <div className="etiqueta">Saldo vencido</div>
          <div className="detalle">{resumen.nVencidos} paciente(s) con pago vencido</div>
        </div>
      </div>

      <div className="dos-columnas">
        <div className="panel" style={{ padding: 0 }}>
          <h2 style={{ padding: "18px 20px 0" }}>Últimos pagos</h2>
          {resumen.ultimosPagos.length === 0 ? (
            <div className="vacio">Aún no hay pagos registrados.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Fecha</th>
                  <th>Paciente</th>
                  <th>Método</th>
                  <th className="num">Monto</th>
                </tr>
              </thead>
              <tbody>
                {resumen.ultimosPagos.map((p) => (
                  <tr
                    key={p.id}
                    className={"fila-clic" + (p.estado === "cancelado" ? " cancelado" : "")}
                    onClick={() => navegar({ nombre: "recibo", pagoId: p.id })}
                  >
                    <td>{formatearFolio(p.folio)}</td>
                    <td>{formatearFecha(p.fecha)}</td>
                    <td>{nombrePaciente(p.pacienteId)}</td>
                    <td>{ETIQUETAS_METODO[p.metodo]}</td>
                    <td className="num">{formatearMoneda(p.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="panel" style={{ padding: 0 }}>
          <h2 style={{ padding: "18px 20px 0" }}>Mayores adeudos vencidos</h2>
          {resumen.mayoresVencidos.length === 0 ? (
            <div className="vacio">No hay pagos vencidos. 🎉</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Paciente</th>
                  <th>Días</th>
                  <th className="num">Vencido</th>
                </tr>
              </thead>
              <tbody>
                {resumen.mayoresVencidos.map(({ paciente, cuenta }) => (
                  <tr
                    key={paciente.id}
                    className="fila-clic"
                    onClick={() => navegar({ nombre: "paciente-cuenta", pacienteId: paciente.id })}
                  >
                    <td><strong>{paciente.nombre}</strong></td>
                    <td>{cuenta.diasMaxVencido}</td>
                    <td className="num texto-rojo">{formatearMoneda(cuenta.saldoVencido)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
