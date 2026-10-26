import { useEffect, useState } from "react";
import { useRouter } from "../lib/router";
import { eliminarPaciente, guardarPaciente, obtenerPaciente } from "../lib/store";
import type { Paciente } from "../types";

interface Props {
  pacienteId?: string;
}

type Formulario = Pick<Paciente, "nombre" | "telefono" | "correo" | "rfc" | "notas">;

const VACIO: Formulario = { nombre: "", telefono: "", correo: "", rfc: "", notas: "" };

export default function PacienteFormPage({ pacienteId }: Props) {
  const { navegar } = useRouter();
  const [form, setForm] = useState<Formulario>(VACIO);
  const [original, setOriginal] = useState<Paciente | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!pacienteId) return;
    obtenerPaciente(pacienteId).then((p) => {
      if (!p) return;
      setOriginal(p);
      setForm({ nombre: p.nombre, telefono: p.telefono, correo: p.correo, rfc: p.rfc, notas: p.notas });
    });
  }, [pacienteId]);

  function actualizar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function guardar() {
    if (!form.nombre.trim()) {
      setError("El nombre del paciente es obligatorio.");
      return;
    }
    const guardado = await guardarPaciente({
      ...(original ?? {}),
      ...form,
      nombre: form.nombre.trim(),
      rfc: form.rfc?.trim().toUpperCase(),
      id: pacienteId,
    });
    navegar({ nombre: "paciente-cuenta", pacienteId: guardado.id });
  }

  async function eliminar() {
    if (!pacienteId || !confirm("¿Eliminar este paciente?")) return;
    try {
      await eliminarPaciente(pacienteId);
      navegar({ nombre: "pacientes" });
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div>
      <div className="migas">
        <button onClick={() => navegar({ nombre: "pacientes" })}>Pacientes</button>
        {pacienteId && original && (
          <>
            {" / "}
            <button onClick={() => navegar({ nombre: "paciente-cuenta", pacienteId })}>{original.nombre}</button>
          </>
        )}
      </div>
      <div className="encabezado-pagina">
        <div>
          <h1>{pacienteId ? "Editar paciente" : "Nuevo paciente"}</h1>
          <p>El teléfono se usa para enviar recordatorios de adeudo por WhatsApp.</p>
        </div>
      </div>

      {error && <div className="aviso aviso-ambar">{error}</div>}

      <div className="panel">
        <div className="form-grid">
          <div className="campo campo-ancho">
            <label>Nombre completo *</label>
            <input value={form.nombre} onChange={(e) => actualizar("nombre", e.target.value)} autoFocus />
          </div>
          <div className="campo">
            <label>Teléfono celular</label>
            <input
              value={form.telefono ?? ""}
              onChange={(e) => actualizar("telefono", e.target.value)}
              placeholder="10 dígitos"
            />
          </div>
          <div className="campo">
            <label>Correo electrónico</label>
            <input type="email" value={form.correo ?? ""} onChange={(e) => actualizar("correo", e.target.value)} />
          </div>
          <div className="campo">
            <label>RFC (si requiere factura)</label>
            <input value={form.rfc ?? ""} onChange={(e) => actualizar("rfc", e.target.value)} />
          </div>
          <div className="campo campo-ancho">
            <label>Notas</label>
            <textarea
              value={form.notas ?? ""}
              onChange={(e) => actualizar("notas", e.target.value)}
              placeholder="Aseguradora, convenio, acuerdos de pago…"
            />
          </div>
        </div>
      </div>

      <div className="acciones" style={{ justifyContent: "space-between" }}>
        <div>
          {pacienteId && (
            <button className="btn btn-peligro" onClick={eliminar}>
              Eliminar paciente
            </button>
          )}
        </div>
        <div className="acciones">
          <button
            className="btn"
            onClick={() =>
              navegar(pacienteId ? { nombre: "paciente-cuenta", pacienteId } : { nombre: "pacientes" })
            }
          >
            Cancelar
          </button>
          <button className="btn btn-primario" onClick={guardar}>
            Guardar
          </button>
        </div>
      </div>
    </div>
  );
}
