import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

export type Ruta =
  | { nombre: "pacientes" }
  | { nombre: "paciente-nuevo" }
  | { nombre: "paciente-detalle"; pacienteId: string }
  | { nombre: "paciente-editar"; pacienteId: string }
  | { nombre: "plan-editor"; pacienteId: string; planId?: string; plantillaId?: string }
  | { nombre: "plan-imprimir"; planId: string }
  | { nombre: "alimentos" }
  | { nombre: "plantillas" }
  | { nombre: "recomendaciones" };

interface ContextoRuta {
  ruta: Ruta;
  navegar: (ruta: Ruta) => void;
}

const RouterContext = createContext<ContextoRuta | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [ruta, setRuta] = useState<Ruta>({ nombre: "pacientes" });
  const navegar = useCallback((nueva: Ruta) => setRuta(nueva), []);
  const valor = useMemo(() => ({ ruta, navegar }), [ruta, navegar]);
  return <RouterContext.Provider value={valor}>{children}</RouterContext.Provider>;
}

export function useRouter(): ContextoRuta {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error("useRouter debe usarse dentro de RouterProvider");
  return ctx;
}
