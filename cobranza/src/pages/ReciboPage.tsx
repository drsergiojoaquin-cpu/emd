import { useMemo } from "react";
import HojaImpresion from "../components/HojaImpresion";
import { useRouter } from "../lib/router";
import { useDatos } from "../lib/useDatos";
import { calcularEstadoCuenta, ETIQUETAS_METODO, formatearFolio } from "../lib/cuentas";
import { formatearMoneda, importeConLetra } from "../lib/dinero";
import { formatearFechaLarga } from "../lib/fechas";

interface Props {
  pagoId: string;
}

export default function ReciboPage({ pagoId }: Props) {
  const { navegar } = useRouter();
  const { datos } = useDatos();

  const pago = datos?.pagos.find((p) => p.id === pagoId);
  const paciente = pago ? datos?.pacientes.find((p) => p.id === pago.pacienteId) : undefined;

  // Saldo con lo registrado hasta el momento de este pago (no el saldo de hoy),
  // para que reimprimir un recibo antiguo muestre la misma información.
  const saldoDespues = useMemo(() => {
    if (!datos || !pago) return 0;
    const cargos = datos.cargos.filter((c) => c.pacienteId === pago.pacienteId && c.creadoEl <= pago.creadoEl);
    const pagos = datos.pagos.filter((p) => p.pacienteId === pago.pacienteId && p.creadoEl <= pago.creadoEl);
    return calcularEstadoCuenta(cargos, pagos, pago.fecha).saldo;
  }, [datos, pago]);

  if (!datos) return <div className="vacio">Cargando…</div>;
  if (!pago || !paciente) return <div className="vacio">Recibo no encontrado.</div>;

  return (
    <HojaImpresion
      titulo="RECIBO DE PAGO"
      subtitulo={
        <>
          <div>
            Folio <strong>{formatearFolio(pago.folio)}</strong>
          </div>
          <div>{formatearFechaLarga(pago.fecha)}</div>
        </>
      }
      config={datos.config}
      onVolver={() => navegar({ nombre: "paciente-cuenta", pacienteId: paciente.id })}
      nombrePdf={`recibo-${formatearFolio(pago.folio)}-${paciente.nombre.replace(/\s+/g, "_")}.pdf`}
    >
      {pago.estado === "cancelado" && (
        <div className="sello-cancelado">
          RECIBO CANCELADO{pago.motivoCancelacion ? ` — ${pago.motivoCancelacion}` : ""}
        </div>
      )}

      <section className="hoja-datos">
        <div>
          <strong>Recibimos de:</strong> {paciente.nombre}
        </div>
        {paciente.rfc && (
          <div>
            <strong>RFC:</strong> {paciente.rfc}
          </div>
        )}
      </section>

      <div className="recibo-total">
        <div>
          <div style={{ fontSize: 12.5, color: "var(--texto-suave)" }}>La cantidad de</div>
          <div style={{ fontSize: 13, marginTop: 4 }}>{importeConLetra(pago.monto)}</div>
        </div>
        <div className="monto">{formatearMoneda(pago.monto)}</div>
      </div>

      <table className="hoja-tabla">
        <tbody>
          <tr>
            <td style={{ width: 200 }}>
              <strong>Forma de pago</strong>
            </td>
            <td>
              {ETIQUETAS_METODO[pago.metodo]}
              {pago.referencia && ` — Ref. ${pago.referencia}`}
            </td>
          </tr>
          <tr>
            <td>
              <strong>Concepto</strong>
            </td>
            <td>{pago.notas || "Pago por servicios médicos"}</td>
          </tr>
          {pago.estado === "activo" && (
            <tr>
              <td>
                <strong>Saldo después de este pago</strong>
              </td>
              <td>
                {saldoDespues < 0
                  ? `${formatearMoneda(-saldoDespues)} a favor del paciente`
                  : formatearMoneda(saldoDespues)}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="firma">Recibió{datos.config.nombreMedico ? ` — ${datos.config.nombreMedico}` : ""}</div>

      <p className="texto-suave" style={{ fontSize: 10.5, marginTop: 30 }}>
        Este recibo es un comprobante interno de pago y no sustituye al Comprobante Fiscal Digital por Internet
        (CFDI). Si requiere factura, solicítela indicando su RFC.
      </p>
    </HojaImpresion>
  );
}
