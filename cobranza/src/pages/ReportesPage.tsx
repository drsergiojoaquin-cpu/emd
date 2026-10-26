import { useMemo, useState } from "react";
import { useRouter } from "../lib/router";
import { useDatos } from "../lib/useDatos";
import {
  cargosPorConcepto,
  enRango,
  ETIQUETAS_CATEGORIA,
  ETIQUETAS_METODO,
  formatearFolio,
  totalCargo,
  totalesPorMetodo,
} from "../lib/cuentas";
import { formatearMoneda, sumar } from "../lib/dinero";
import { finDeMes, formatearFecha, hoy, inicioDeMes, sumarDias } from "../lib/fechas";
import type { MetodoPago } from "../types";

export default function ReportesPage() {
  const { navegar } = useRouter();
  const { datos } = useDatos();
  const [desde, setDesde] = useState(hoy());
  const [hasta, setHasta] = useState(hoy());

  function periodo(tipo: "hoy" | "mes" | "mes_anterior") {
    const h = hoy();
    if (tipo === "hoy") {
      setDesde(h);
      setHasta(h);
    } else if (tipo === "mes") {
      setDesde(inicioDeMes(h));
      setHasta(finDeMes(h));
    } else {
      const ultimoDiaAnterior = sumarDias(inicioDeMes(h), -1);
      setDesde(inicioDeMes(ultimoDiaAnterior));
      setHasta(ultimoDiaAnterior);
    }
  }

  const reporte = useMemo(() => {
    if (!datos || !desde || !hasta) return null;
    const pagos = datos.pagos
      .filter((p) => enRango(p.fecha, desde, hasta))
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.folio - b.folio);
    const activos = pagos.filter((p) => p.estado === "activo");
    const cargos = datos.cargos.filter((c) => c.estado === "activo" && enRango(c.fecha, desde, hasta));
    return {
      pagos,
      cobrado: sumar(activos.map((p) => p.monto)),
      nPagos: activos.length,
      porMetodo: totalesPorMetodo(activos),
      cargado: sumar(cargos.map(totalCargo)),
      porConcepto: cargosPorConcepto(cargos),
    };
  }, [datos, desde, hasta]);

  if (!datos) return <div className="vacio">Cargando…</div>;

  const nombrePaciente = (id: string) => datos.pacientes.find((p) => p.id === id)?.nombre ?? "—";
  const rangoTexto = desde === hasta ? formatearFecha(desde) : `${formatearFecha(desde)} al ${formatearFecha(hasta)}`;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Reportes y corte de caja</h1>
          <p>Lo cobrado por forma de pago, lo cargado por servicio y el detalle de recibos del periodo.</p>
        </div>
        <div className="acciones no-imprimir">
          <button className="btn" onClick={() => window.print()}>
            Imprimir reporte
          </button>
        </div>
      </div>

      <div className="panel barra-filtros no-imprimir">
        <div className="campo">
          <label>Desde</label>
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </div>
        <div className="campo">
          <label>Hasta</label>
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </div>
        <div className="chip-grupo" style={{ paddingBottom: 4 }}>
          <button className="chip" onClick={() => periodo("hoy")}>
            Hoy
          </button>
          <button className="chip" onClick={() => periodo("mes")}>
            Este mes
          </button>
          <button className="chip" onClick={() => periodo("mes_anterior")}>
            Mes anterior
          </button>
        </div>
      </div>

      {!reporte || desde > hasta ? (
        <div className="aviso aviso-ambar">Selecciona un periodo válido.</div>
      ) : (
        <>
          <p className="texto-suave" style={{ marginTop: 0 }}>
            Periodo: <strong>{rangoTexto}</strong>
          </p>
          <div className="tarjetas" style={{ marginBottom: 18 }}>
            <div className="tarjeta-stat destacada">
              <div className="valor">{formatearMoneda(reporte.cobrado)}</div>
              <div className="etiqueta">Total cobrado</div>
              <div className="detalle">{reporte.nPagos} recibo(s) vigentes</div>
            </div>
            <div className="tarjeta-stat">
              <div className="valor">{formatearMoneda(reporte.cargado)}</div>
              <div className="etiqueta">Total de servicios cargados</div>
            </div>
            <div className="tarjeta-stat">
              <div className="valor">{formatearMoneda(reporte.porMetodo.efectivo)}</div>
              <div className="etiqueta">Efectivo esperado en caja</div>
            </div>
          </div>

          <div className="dos-columnas">
            <div className="panel" style={{ padding: 0 }}>
              <h2 style={{ padding: "18px 20px 0" }}>Cobrado por forma de pago</h2>
              <table>
                <tbody>
                  {(Object.keys(ETIQUETAS_METODO) as MetodoPago[])
                    .filter((m) => reporte.porMetodo[m] > 0)
                    .map((m) => (
                      <tr key={m}>
                        <td>{ETIQUETAS_METODO[m]}</td>
                        <td className="num">{formatearMoneda(reporte.porMetodo[m])}</td>
                      </tr>
                    ))}
                  <tr>
                    <td><strong>Total</strong></td>
                    <td className="num"><strong>{formatearMoneda(reporte.cobrado)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="panel" style={{ padding: 0 }}>
              <h2 style={{ padding: "18px 20px 0" }}>Servicios cargados</h2>
              {reporte.porConcepto.length === 0 ? (
                <div className="vacio">Sin cargos en el periodo.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th>Categoría</th>
                      <th className="num">Cant.</th>
                      <th className="num">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reporte.porConcepto.map((c) => (
                      <tr key={c.categoria + c.concepto}>
                        <td>{c.concepto}</td>
                        <td>{ETIQUETAS_CATEGORIA[c.categoria]}</td>
                        <td className="num">{c.cantidad}</td>
                        <td className="num">{formatearMoneda(c.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="panel" style={{ padding: 0 }}>
            <h2 style={{ padding: "18px 20px 0" }}>Detalle de recibos</h2>
            {reporte.pagos.length === 0 ? (
              <div className="vacio">Sin pagos en el periodo.</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Folio</th>
                    <th>Fecha</th>
                    <th>Paciente</th>
                    <th>Forma de pago</th>
                    <th>Referencia</th>
                    <th className="num">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {reporte.pagos.map((p) => (
                    <tr
                      key={p.id}
                      className={"fila-clic" + (p.estado === "cancelado" ? " cancelado" : "")}
                      onClick={() => navegar({ nombre: "recibo", pagoId: p.id })}
                    >
                      <td>{formatearFolio(p.folio)}</td>
                      <td>{formatearFecha(p.fecha)}</td>
                      <td>{nombrePaciente(p.pacienteId)}</td>
                      <td>{ETIQUETAS_METODO[p.metodo]}</td>
                      <td>{p.estado === "cancelado" ? `Cancelado: ${p.motivoCancelacion ?? ""}` : p.referencia || "—"}</td>
                      <td className="num">{formatearMoneda(p.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
