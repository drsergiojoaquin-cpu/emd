import { describe, expect, it } from "vitest";
import type { Cargo, Pago } from "../types";
import {
  calcularAntiguedad,
  calcularEstadoCuenta,
  cargosPorConcepto,
  movimientosCuenta,
  telefonoWhatsApp,
  totalCargo,
  totalesPorMetodo,
} from "./cuentas";
import { importeConLetra } from "./dinero";

function cargo(parcial: Partial<Cargo>): Cargo {
  return {
    id: parcial.id ?? "c",
    pacienteId: "p1",
    fecha: "2026-01-01",
    fechaVencimiento: "2026-01-01",
    concepto: "Consulta",
    categoria: "consulta",
    cantidad: 1,
    precioUnitario: 1000,
    descuento: 0,
    estado: "activo",
    creadoEl: "2026-01-01T10:00:00Z",
    ...parcial,
  };
}

function pago(parcial: Partial<Pago>): Pago {
  return {
    id: parcial.id ?? "p",
    folio: 1,
    pacienteId: "p1",
    fecha: "2026-01-01",
    monto: 0,
    metodo: "efectivo",
    estado: "activo",
    creadoEl: "2026-01-01T11:00:00Z",
    ...parcial,
  };
}

describe("totalCargo", () => {
  it("multiplica cantidad por precio y resta el descuento", () => {
    expect(totalCargo({ cantidad: 2, precioUnitario: 450.5, descuento: 100 })).toBe(801);
  });
  it("nunca es negativo", () => {
    expect(totalCargo({ cantidad: 1, precioUnitario: 100, descuento: 500 })).toBe(0);
  });
});

describe("calcularEstadoCuenta", () => {
  it("aplica los pagos al cargo más antiguo primero", () => {
    const cuenta = calcularEstadoCuenta(
      [
        cargo({ id: "nuevo", fecha: "2026-02-01", fechaVencimiento: "2026-02-15", precioUnitario: 2500 }),
        cargo({ id: "viejo", fecha: "2026-01-01", fechaVencimiento: "2026-01-01", precioUnitario: 1000 }),
      ],
      [pago({ monto: 1500 })],
      "2026-02-10",
    );
    expect(cuenta.totalCargos).toBe(3500);
    expect(cuenta.totalPagos).toBe(1500);
    expect(cuenta.saldo).toBe(2000);
    const [viejo, nuevo] = cuenta.cargos;
    expect(viejo.cargo.id).toBe("viejo");
    expect(viejo.estado).toBe("pagado");
    expect(nuevo.pagado).toBe(500);
    expect(nuevo.estado).toBe("parcial");
    expect(cuenta.saldoVencido).toBe(0);
  });

  it("marca como vencido el saldo con fecha límite pasada", () => {
    const cuenta = calcularEstadoCuenta(
      [cargo({ fechaVencimiento: "2026-01-10", precioUnitario: 800 })],
      [pago({ monto: 300 })],
      "2026-02-14",
    );
    expect(cuenta.cargos[0].estado).toBe("vencido");
    expect(cuenta.cargos[0].diasVencido).toBe(35);
    expect(cuenta.saldoVencido).toBe(500);
    expect(cuenta.diasMaxVencido).toBe(35);
    expect(calcularAntiguedad(cuenta)).toEqual({ corriente: 0, d1a30: 0, d31a60: 500, d61a90: 0, mas90: 0 });
  });

  it("ignora cargos y pagos cancelados", () => {
    const cuenta = calcularEstadoCuenta(
      [cargo({ precioUnitario: 1000 }), cargo({ id: "x", precioUnitario: 999, estado: "cancelado" })],
      [pago({ monto: 1000, estado: "cancelado" })],
      "2026-01-01",
    );
    expect(cuenta.saldo).toBe(1000);
    expect(cuenta.cargos).toHaveLength(1);
  });

  it("reporta saldo a favor cuando se paga de más", () => {
    const cuenta = calcularEstadoCuenta([cargo({ precioUnitario: 500 })], [pago({ monto: 700 })], "2026-01-01");
    expect(cuenta.saldo).toBe(-200);
    expect(cuenta.cargos[0].estado).toBe("pagado");
  });

  it("no acumula errores de punto flotante", () => {
    const cuenta = calcularEstadoCuenta(
      [cargo({ precioUnitario: 0.1 }), cargo({ id: "b", precioUnitario: 0.2 })],
      [pago({ monto: 0.3 })],
      "2026-01-01",
    );
    expect(cuenta.saldo).toBe(0);
    expect(cuenta.cargos.every((c) => c.estado === "pagado")).toBe(true);
  });
});

describe("movimientosCuenta", () => {
  it("ordena cronológicamente y lleva saldo acumulado", () => {
    const movs = movimientosCuenta(
      [cargo({ fecha: "2026-01-05", precioUnitario: 1000 }), cargo({ id: "b", fecha: "2026-01-20", precioUnitario: 500 })],
      [pago({ fecha: "2026-01-10", monto: 600 })],
    );
    expect(movs.map((m) => m.saldo)).toEqual([1000, 400, 900]);
  });
});

describe("reportes", () => {
  it("suma pagos por método de pago", () => {
    const t = totalesPorMetodo([
      pago({ monto: 100 }),
      pago({ monto: 250.5, metodo: "transferencia" }),
      pago({ monto: 50, metodo: "transferencia" }),
      pago({ monto: 999, estado: "cancelado" }),
    ]);
    expect(t.efectivo).toBe(100);
    expect(t.transferencia).toBe(300.5);
    expect(t.tarjeta_credito).toBe(0);
  });

  it("agrupa cargos por concepto sin distinguir mayúsculas", () => {
    const r = cargosPorConcepto([
      cargo({ concepto: "Electrocardiograma", categoria: "estudio", precioUnitario: 500 }),
      cargo({ id: "b", concepto: "electrocardiograma ", categoria: "estudio", precioUnitario: 500, cantidad: 2 }),
      cargo({ id: "c", concepto: "Consulta", precioUnitario: 900 }),
    ]);
    expect(r[0]).toMatchObject({ concepto: "Electrocardiograma", cantidad: 3, total: 1500 });
    expect(r[1]).toMatchObject({ concepto: "Consulta", total: 900 });
  });
});

describe("telefonoWhatsApp", () => {
  it("agrega la lada de México a números de 10 dígitos", () => {
    expect(telefonoWhatsApp("(55) 1234-5678")).toBe("525512345678");
    expect(telefonoWhatsApp("+52 1 55 1234 5678")).toBe("525512345678");
    expect(telefonoWhatsApp("123")).toBeNull();
    expect(telefonoWhatsApp(undefined)).toBeNull();
  });
});

describe("importeConLetra", () => {
  it.each([
    [0, "CERO PESOS 00/100 M.N."],
    [1, "UN PESO 00/100 M.N."],
    [21, "VEINTIÚN PESOS 00/100 M.N."],
    [100, "CIEN PESOS 00/100 M.N."],
    [101, "CIENTO UN PESOS 00/100 M.N."],
    [500, "QUINIENTOS PESOS 00/100 M.N."],
    [1000, "MIL PESOS 00/100 M.N."],
    [1250.5, "MIL DOSCIENTOS CINCUENTA PESOS 50/100 M.N."],
    [2599.99, "DOS MIL QUINIENTOS NOVENTA Y NUEVE PESOS 99/100 M.N."],
    [21000, "VEINTIÚN MIL PESOS 00/100 M.N."],
    [115345, "CIENTO QUINCE MIL TRESCIENTOS CUARENTA Y CINCO PESOS 00/100 M.N."],
    [1000000, "UN MILLÓN DE PESOS 00/100 M.N."],
    [2300000, "DOS MILLONES TRESCIENTOS MIL PESOS 00/100 M.N."],
  ])("%d → %s", (monto, esperado) => {
    expect(importeConLetra(monto)).toBe(esperado);
  });
});
