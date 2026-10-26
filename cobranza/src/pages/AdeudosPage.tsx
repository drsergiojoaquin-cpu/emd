import { useMemo, useState } from "react";
import RecordatorioModal from "../components/RecordatorioModal";
import { useRouter } from "../lib/router";
import { useAviso, useDatos } from "../lib/useDatos";
import { calcularAntiguedad, cuentasPorPaciente, type Antiguedad } from "../lib/cuentas";
import { formatearMoneda, redondear } from "../lib/dinero";
import { diferenciaDias, formatearFecha, hoy } from "../lib/fechas";
import type { Paciente } from "../types";

export default function AdeudosPage() {
  const { navegar } = useRouter();
  const { datos, recargar } = useDatos();
  const [soloVencidos, setSoloVencidos] = useState(true);
  const [recordatorioPara, setRecordatorioPara] = useState<Paciente | null>(null);
  const [aviso, mostrarAviso] = useAviso();
  const fecha = hoy();

  const { filas, antiguedad } = useMemo(() => {
    if (!datos) return { filas: [], antiguedad: null };
    const cuentas = cuentasPorPaciente(datos.pacientes, datos.cargos, datos.pagos, fecha);
    const conSaldo = datos.pacientes
      .map((paciente) => ({ paciente, cuenta: cuentas.get(paciente.id)! }))
      .filter((x) => x.cuenta.saldo > 0);
    const total: Antiguedad = { corriente: 0, d1a30: 0, d31a60: 0, d61a90: 0, mas90: 0 };
    for (const { cuenta } of conSaldo) {
      const a = calcularAntiguedad(cuenta);
      for (const k of Object.keys(total) as (keyof Antiguedad)[]) total[k] = redondear(total[k] + a[k]);
    }
    return {
      filas: conSaldo.sort(
        (a, b) => b.cuenta.saldoVencido - a.cuenta.saldoVencido || b.cuenta.saldo - a.cuenta.saldo,
      ),
      antiguedad: total,
    };
  }, [datos, fecha]);

  if (!datos || !antiguedad) return <div className="vacio">Cargando…</div>;

  const visibles = soloVencidos ? filas.filter((f) => f.cuenta.saldoVencido > 0) : filas;
  const cuentaRecordatorio = recordatorioPara && filas.find((f) => f.paciente.id === recordatorioPara.id)?.cuenta;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Adeudos y recordatorios</h1>
          <p>
            Pacientes con saldo pendiente, antigüedad de la cartera y recordatorios listos para enviar por WhatsApp o
            correo.
          </p>
        </div>
      </div>

      <div className="panel">
        <h2>Antigüedad de saldos</h2>
        <div className="antiguedad">
          {(
            [
              ["corriente", "Por vencer"],
              ["d1a30", "1 – 30 días"],
              ["d31a60", "31 – 60 días"],
              ["d61a90", "61 – 90 días"],
              ["mas90", "Más de 90 días"],
            ] as [keyof Antiguedad, string][]
          ).map(([clave, etiqueta]) => (
            <div key={clave}>
              <div className="etiqueta">{etiqueta}</div>
              <div className={"valor" + (clave !== "corriente" && antiguedad[clave] > 0 ? " texto-rojo" : "")}>
                {formatearMoneda(antiguedad[clave])}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel barra-filtros">
        <div className="chip-grupo">
          <button className={"chip" + (soloVencidos ? " activo" : "")} onClick={() => setSoloVencidos(true)}>
            Solo vencidos ({filas.filter((f) => f.cuenta.saldoVencido > 0).length})
          </button>
          <button className={"chip" + (!soloVencidos ? " activo" : "")} onClick={() => setSoloVencidos(false)}>
            Todos con saldo ({filas.length})
          </button>
        </div>
      </div>

      <div className="panel" style={{ padding: 0 }}>
        {visibles.length === 0 ? (
          <div className="vacio">
            {soloVencidos ? "No hay pacientes con pagos vencidos." : "Ningún paciente tiene saldo pendiente."}
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Teléfono</th>
                <th className="num">Saldo</th>
                <th className="num">Vencido</th>
                <th>Atraso</th>
                <th>Último recordatorio</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visibles.map(({ paciente, cuenta }) => (
                <tr key={paciente.id}>
                  <td>
                    <button
                      className="enlace"
                      style={{ textDecoration: "none", fontWeight: 600, color: "var(--texto)" }}
                      onClick={() => navegar({ nombre: "paciente-cuenta", pacienteId: paciente.id })}
                    >
                      {paciente.nombre}
                    </button>
                  </td>
                  <td>{paciente.telefono || "—"}</td>
                  <td className="num">{formatearMoneda(cuenta.saldo)}</td>
                  <td className={"num" + (cuenta.saldoVencido > 0 ? " texto-rojo" : "")}>
                    {formatearMoneda(cuenta.saldoVencido)}
                  </td>
                  <td>
                    {cuenta.diasMaxVencido > 0 ? (
                      <span className={"badge " + (cuenta.diasMaxVencido > 60 ? "badge-rojo" : "badge-ambar")}>
                        {cuenta.diasMaxVencido} días
                      </span>
                    ) : (
                      <span className="badge badge-gris">Al día</span>
                    )}
                  </td>
                  <td>
                    {paciente.ultimoRecordatorio ? (
                      <>
                        {formatearFecha(paciente.ultimoRecordatorio)}
                        <span className="texto-suave" style={{ fontSize: 12 }}>
                          {" "}
                          (hace {diferenciaDias(paciente.ultimoRecordatorio, fecha)} d)
                        </span>
                      </>
                    ) : (
                      <span className="texto-suave">Nunca</span>
                    )}
                  </td>
                  <td className="num">
                    <button className="btn btn-sm btn-primario" onClick={() => setRecordatorioPara(paciente)}>
                      Recordatorio
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {recordatorioPara && cuentaRecordatorio && (
        <RecordatorioModal
          paciente={recordatorioPara}
          cuenta={cuentaRecordatorio}
          config={datos.config}
          onCerrar={() => setRecordatorioPara(null)}
          onEnviado={async () => {
            await recargar();
            setRecordatorioPara(null);
            mostrarAviso("Recordatorio marcado como enviado.");
          }}
        />
      )}
      {aviso && <div className="toast">{aviso}</div>}
    </div>
  );
}
