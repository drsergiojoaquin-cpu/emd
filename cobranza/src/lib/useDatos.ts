import { useCallback, useEffect, useState } from "react";
import type { Cargo, Configuracion, Pago, Paciente, Servicio } from "../types";
import {
  listarCargos,
  listarPacientes,
  listarPagos,
  listarServicios,
  obtenerConfiguracion,
} from "./store";

export interface Datos {
  pacientes: Paciente[];
  servicios: Servicio[];
  cargos: Cargo[];
  pagos: Pago[];
  config: Configuracion;
}

/** Carga todas las colecciones; `recargar` se llama después de guardar algo. */
export function useDatos(): { datos: Datos | null; recargar: () => Promise<void> } {
  const [datos, setDatos] = useState<Datos | null>(null);

  const recargar = useCallback(async () => {
    const [pacientes, servicios, cargos, pagos, config] = await Promise.all([
      listarPacientes(),
      listarServicios(),
      listarCargos(),
      listarPagos(),
      obtenerConfiguracion(),
    ]);
    setDatos({ pacientes, servicios, cargos, pagos, config });
  }, []);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { datos, recargar };
}

export function useAviso(): [string | null, (mensaje: string) => void] {
  const [aviso, setAviso] = useState<string | null>(null);
  const mostrar = useCallback((mensaje: string) => {
    setAviso(mensaje);
    setTimeout(() => setAviso(null), 2500);
  }, []);
  return [aviso, mostrar];
}
