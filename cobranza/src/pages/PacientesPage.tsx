import { useMemo, useState } from "react";
import { useRouter } from "../lib/router";
import { useDatos } from "../lib/useDatos";
import { cuentasPorPaciente } from "../lib/cuentas";
import { formatearMoneda } from "../lib/dinero";
import { hoy } from "../lib/fechas";

type Filtro = "todos" | "con_saldo" | "vencidos";

export default function PacientesPage() {
  const { navegar } = useRouter();
  const { datos } = useDatos();
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const cuentas = useMemo(
    () => (datos ? cuentasPorPaciente(datos.pacientes, datos.cargos, datos.pagos, hoy()) : new Map()),
    [datos],
  );

  const filtrados = useMemo(() => {
    if (!datos) return [];
    const q = busqueda.trim().toLowerCase();
    return datos.pacientes
      .filter((p) => !q || p.nombre.toLowerCase().includes(q) || (p.telefono ?? "").includes(q))
      .filter((p) => {
        const c = cuentas.get(p.id);
        if (filtro === "con_saldo") return c && c.saldo > 0;
        if (filtro === "vencidos") return c && c.saldoVencido > 0;
        return true;
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }, [datos, busqueda, filtro, cuentas]);

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Pacientes</h1>
          <p>Selecciona un paciente para ver su estado de cuenta, registrar cargos o recibir pagos.</p>
        </div>
        <div className="acciones">
          <button className="btn btn-primario" onClick={() => navegar({ nombre: "paciente-nuevo" })}>
            + Nuevo paciente
          </button>
        </div>
      </div>

      <div className="panel barra-filtros">
        <input
          style={{ padding: "9px 12px", border: "1px solid var(--borde)", borderRadius: 8, width: 300 }}
          placeholder="Buscar por nombre o teléfono…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          autoFocus
        />
        <div className="chip-grupo">
          {(
            [
              ["todos", "Todos"],
              ["con_saldo", "Con saldo pendiente"],
              ["vencidos", "Con pago vencido"],
            ] as [Filtro, string][]
          ).map(([valor, texto]) => (
            <button
              key={valor}
              className={"chip" + (filtro === valor ? " activo" : "")}
              onClick={() => setFiltro(valor)}
            >
              {texto}
            </button>
          ))}
        </div>
      </div>

      <div className="panel" style={{ padding: 0 }}>
        {!datos ? (
          <div className="vacio">Cargando…</div>
        ) : filtrados.length === 0 ? (
          <div className="vacio">
            {datos.pacientes.length === 0
              ? "Aún no hay pacientes registrados. Crea el primero con “Nuevo paciente”."
              : "No se encontraron pacientes con ese criterio."}
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Teléfono</th>
                <th>Estado</th>
                <th className="num">Saldo</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => {
                const c = cuentas.get(p.id);
                return (
                  <tr
                    key={p.id}
                    className="fila-clic"
                    onClick={() => navegar({ nombre: "paciente-cuenta", pacienteId: p.id })}
                  >
                    <td><strong>{p.nombre}</strong></td>
                    <td>{p.telefono || "—"}</td>
                    <td>
                      {!c || c.saldo === 0 ? (
                        <span className="badge badge-gris">Al corriente</span>
                      ) : c.saldo < 0 ? (
                        <span className="badge badge-verde">Saldo a favor</span>
                      ) : c.saldoVencido > 0 ? (
                        <span className="badge badge-rojo">Vencido {c.diasMaxVencido} días</span>
                      ) : (
                        <span className="badge badge-ambar">Pendiente</span>
                      )}
                    </td>
                    <td className={"num" + (c && c.saldoVencido > 0 ? " texto-rojo" : "")}>
                      {formatearMoneda(c?.saldo ?? 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
