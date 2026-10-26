import type { Configuracion, Servicio } from "../types";

/**
 * Catálogo inicial de servicios. Los precios son solo de ejemplo: ajústalos en
 * "Servicios y precios" a la tarifa de tu consultorio.
 */
export const SERVICIOS_DEFECTO: Servicio[] = [
  { id: "srv_consulta_primera", nombre: "Consulta de primera vez", categoria: "consulta", precio: 1200, activo: true },
  { id: "srv_consulta_subsecuente", nombre: "Consulta subsecuente", categoria: "consulta", precio: 900, activo: true },
  { id: "srv_valoracion_preop", nombre: "Valoración preoperatoria", categoria: "consulta", precio: 1500, activo: true },
  { id: "srv_ecg", nombre: "Electrocardiograma de 12 derivaciones", categoria: "estudio", precio: 500, activo: true },
  { id: "srv_eco_tt", nombre: "Ecocardiograma transtorácico", categoria: "estudio", precio: 2500, activo: true },
  { id: "srv_prueba_esfuerzo", nombre: "Prueba de esfuerzo", categoria: "estudio", precio: 2500, activo: true },
  { id: "srv_holter", nombre: "Holter de 24 horas", categoria: "estudio", precio: 2000, activo: true },
  { id: "srv_mapa", nombre: "Monitoreo ambulatorio de presión arterial (MAPA) 24 h", categoria: "estudio", precio: 1800, activo: true },
];

export const PLANTILLA_RECORDATORIO_DEFECTO =
  "Hola {paciente}, le saludamos de {consultorio}. Le recordamos amablemente que tiene un saldo pendiente de {saldo} " +
  "(vencido: {vencido}). Puede liquidarlo en su próxima visita o por transferencia. " +
  "Si ya realizó su pago, por favor ignore este mensaje. Dudas al {telefono}. ¡Gracias!";

export const CONFIG_DEFECTO: Configuracion = {
  nombreConsultorio: "",
  nombreMedico: "",
  especialidad: "",
  cedulaProfesional: "",
  rfc: "",
  direccion: "",
  telefono: "",
  correo: "",
  diasCredito: 0,
  siguienteFolio: 1,
  plantillaRecordatorio: PLANTILLA_RECORDATORIO_DEFECTO,
};
