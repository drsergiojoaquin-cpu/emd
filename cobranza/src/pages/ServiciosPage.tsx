import { useEffect, useState } from "react";
import { SERVICIOS_DEFECTO } from "../data/servicios";
import { guardarServicios, listarServicios } from "../lib/store";
import { generarId } from "../lib/storage";
import { useAviso } from "../lib/useDatos";
import { ETIQUETAS_CATEGORIA } from "../lib/cuentas";
import type { CategoriaServicio, Servicio } from "../types";

export default function ServiciosPage() {
  const [servicios, setServicios] = useState<Servicio[] | null>(null);
  const [cambios, setCambios] = useState(false);
  const [aviso, mostrarAviso] = useAviso();

  useEffect(() => {
    listarServicios().then(setServicios);
  }, []);

  function actualizar(id: string, parcial: Partial<Servicio>) {
    setServicios((lista) => lista?.map((s) => (s.id === id ? { ...s, ...parcial } : s)) ?? null);
    setCambios(true);
  }

  function agregar() {
    setServicios((lista) => [
      ...(lista ?? []),
      { id: generarId("srv"), nombre: "", categoria: "consulta", precio: 0, activo: true },
    ]);
    setCambios(true);
  }

  async function guardar() {
    if (!servicios) return;
    const validos = servicios.filter((s) => s.nombre.trim());
    await guardarServicios(validos.map((s) => ({ ...s, nombre: s.nombre.trim() })));
    setServicios(validos);
    setCambios(false);
    mostrarAviso("Catálogo de servicios guardado.");
  }

  function restaurar() {
    if (!confirm("¿Reemplazar el catálogo actual por los servicios de ejemplo?")) return;
    setServicios(SERVICIOS_DEFECTO);
    setCambios(true);
  }

  if (!servicios) return <div className="vacio">Cargando…</div>;

  return (
    <div>
      <div className="encabezado-pagina">
        <div>
          <h1>Servicios y precios</h1>
          <p>
            Catálogo de consultas, estudios y procedimientos con su precio de lista. Al registrar un cargo puedes
            elegir un servicio de aquí y ajustar el precio o aplicar un descuento. Cambiar un precio no modifica los
            cargos ya registrados.
          </p>
        </div>
        <div className="acciones">
          <button className="btn" onClick={restaurar}>
            Restaurar ejemplos
          </button>
          <button className="btn" onClick={agregar}>
            + Agregar servicio
          </button>
          <button className="btn btn-primario" onClick={guardar} disabled={!cambios}>
            Guardar cambios
          </button>
        </div>
      </div>

      <div className="panel" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr>
              <th>Servicio</th>
              <th>Categoría</th>
              <th className="num">Precio ($)</th>
              <th>Activo</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {servicios.map((s) => (
              <tr key={s.id} style={{ opacity: s.activo ? 1 : 0.55 }}>
                <td className="campo">
                  <input
                    value={s.nombre}
                    placeholder="Nombre del servicio"
                    onChange={(e) => actualizar(s.id, { nombre: e.target.value })}
                  />
                </td>
                <td className="campo">
                  <select
                    value={s.categoria}
                    onChange={(e) => actualizar(s.id, { categoria: e.target.value as CategoriaServicio })}
                  >
                    {Object.entries(ETIQUETAS_CATEGORIA).map(([valor, texto]) => (
                      <option key={valor} value={valor}>
                        {texto}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="campo">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    style={{ textAlign: "right", width: 130, marginLeft: "auto" }}
                    value={s.precio}
                    onChange={(e) => actualizar(s.id, { precio: Number(e.target.value) })}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={s.activo}
                    onChange={(e) => actualizar(s.id, { activo: e.target.checked })}
                  />
                </td>
                <td className="num">
                  <button
                    className="btn btn-sm btn-peligro"
                    onClick={() => {
                      setServicios(servicios.filter((x) => x.id !== s.id));
                      setCambios(true);
                    }}
                  >
                    Quitar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {aviso && <div className="toast">{aviso}</div>}
    </div>
  );
}
