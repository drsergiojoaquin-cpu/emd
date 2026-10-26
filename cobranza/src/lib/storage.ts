const memoriaFallback: Record<string, unknown> = {};

function tieneCobraApi(): boolean {
  return typeof window !== "undefined" && !!window.cobraApi;
}

/**
 * Acceso genérico a una "colección" persistida como JSON. En Electron usa
 * el proceso principal (archivo en disco vía IPC); si se ejecuta en un
 * navegador plano (p. ej. `npm run dev` sin Electron para pruebas rápidas
 * de UI), cae a localStorage para que la app siga siendo utilizable.
 */
export async function leerColeccion<T>(clave: string): Promise<T | null> {
  if (tieneCobraApi()) {
    const valor = await window.cobraApi.storeGet(clave);
    return (valor as T) ?? null;
  }
  const bruto = window.localStorage.getItem(`cobramed:${clave}`);
  if (bruto) return JSON.parse(bruto) as T;
  if (clave in memoriaFallback) return memoriaFallback[clave] as T;
  return null;
}

export async function escribirColeccion<T>(clave: string, valor: T): Promise<void> {
  if (tieneCobraApi()) {
    await window.cobraApi.storeSet(clave, valor);
    return;
  }
  memoriaFallback[clave] = valor;
  try {
    window.localStorage.setItem(`cobramed:${clave}`, JSON.stringify(valor));
  } catch {
    // almacenamiento no disponible; se mantiene solo en memoria
  }
}

export function generarId(prefijo: string): string {
  const azar = Math.random().toString(36).slice(2, 10);
  return `${prefijo}_${Date.now().toString(36)}${azar}`;
}

export function ahoraIso(): string {
  return new Date().toISOString();
}
