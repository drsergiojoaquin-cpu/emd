import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export type Ruta =
  | { nombre: "tablero" }
  | { nombre: "pacientes" }
  | { nombre: "paciente-nuevo" }
  | { nombre: "paciente-editar"; pacienteId: string }
  | { nombre: "paciente-cuenta"; pacienteId: string }
  | { nombre: "recibo"; pagoId: string }
  | { nombre: "estado-cuenta-imprimir"; pacienteId: string }
  | { nombre: "adeudos" }
  | { nombre: "reportes" }
  | { nombre: "servicios" }
  | { nombre: "configuracion" };

interface ContextoRuta {
  ruta: Ruta;
  navegar: (ruta: Ruta) => void;
}

const RouterContext = createContext<ContextoRuta | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [ruta, setRuta] = useState<Ruta>({ nombre: "tablero" });
  const navegar = useCallback((nueva: Ruta) => setRuta(nueva), []);
  const valor = useMemo(() => ({ ruta, navegar }), [ruta, navegar]);
  return <RouterContext.Provider value={valor}>{children}</RouterContext.Provider>;
}

export function useRouter(): ContextoRuta {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter debe usarse dentro de RouterProvider");
  return ctx;
}
