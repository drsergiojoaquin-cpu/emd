import { useEffect, useMemo, useState } from "react";
import { useRouter } from "../lib/router";
import { listarPacientes } from "../lib/store";
import { calcularEdad, calcularIMC, clasificarIMC } from "../lib/nutrition";
import type { Paciente } from "../types";

export default function PacientesPage() {
  const { navegar } = useRouter();
  const [pacientes, setPacientes] = useState<Paciente[] | null>(null);
  const [busqueda, setBusqueda] = useState("");

  useEffect(() => {
    listarPacientes().then(setPacientes);
  }, []);

  const filtrados = useMemo(() => {
    if (!pacientes) return [];
    const q = busqueda.trim().toLowerCase();
    if (!q) return pacientes;
    return pacientes.filter((p) => p.nombre.toLowerCase().includes(q));
  }, [pacientes, busqueda]);

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Pacientes</h1>
          <p>Administra el expediente nutricional de tus pacientes y sus planes de alimentación.</p>
        </div>
        <div className="acciones">
          <button className="btn btn-primario" onClick={() => navegar({ nombre: "paciente-nuevo" })}>
            + Nuevo paciente
          </button>
        </div>
      </div>

      <div className="panel">
        <input
          className="campo"
          style={{ padding: "9px 12px", border: "1px solid var(--borde)", borderRadius: 8, width: 300 }}
          placeholder="Buscar paciente por nombre…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      <div className="panel" style={{ padding: 0 }}>
        {pacientes === null ? (
          <div className="vacio">Cargando…</div>
        ) : filtrados.length === 0 ? (
          <div className="vacio">
            {pacientes.length === 0
              ? "Aún no hay pacientes registrados. Crea el primero con “Nuevo paciente”."
              : "No se encontraron pacientes con ese nombre."}
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Paciente</th>
                <th>Edad</th>
                <th>Sexo</th>
                <th>IMC</th>
                <th>Patologías</th>
                <th>Objetivo</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((p) => {
                const imc = calcularIMC(p.pesoKg, p.tallaCm);
                return (
                  <tr
                    key={p.id}
                    className="fila-clic"
                    onClick={() => navegar({ nombre: "paciente-detalle", pacienteId: p.id })}
                  >
                    <td><strong>{p.nombre}</strong></td>
                    <td>{calcularEdad(p.fechaNacimiento)} años</td>
                    <td>{p.sexo === "masculino" ? "Masculino" : "Femenino"}</td>
                    <td>
                      {imc.toFixed(1)}{" "}
                      <span className="badge badge-gris">{clasificarIMC(imc)}</span>
                    </td>
                    <td>
                      {p.patologias.filter((x) => x !== "ninguna").length === 0
                        ? "—"
                        : p.patologias.filter((x) => x !== "ninguna").length}
                    </td>
                    <td>{etiquetaObjetivoCorta(p.objetivo)}</td>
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

function etiquetaObjetivoCorta(obj: Paciente["objetivo"]): string {
  switch (obj) {
    case "perder_peso":
      return "Bajar de peso";
    case "perder_peso_agresivo":
      return "Bajar de peso (acelerado)";
    case "mantener":
      return "Mantenimiento";
    case "ganar_masa":
      return "Ganar masa";
  }
}
