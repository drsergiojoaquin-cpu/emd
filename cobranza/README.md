# CobraMed — Sistema de escritorio para la cobranza del consultorio

Aplicación de escritorio (Windows/Mac/Linux) para llevar la cobranza de un
consultorio médico: lo que se le cobra a cada paciente, lo que paga, lo que
debe y desde cuándo. Construida con **Electron + React + TypeScript**. Todos los
datos se guardan localmente en el equipo (no requiere internet ni servidor).

## ¿Qué hace?

- **Pacientes con estado de cuenta**: saldo pendiente, saldo vencido, total
  cargado y total pagado de cada paciente, con búsqueda y filtros
  (con saldo / con pago vencido).
- **Cargos**: consultas, estudios (ECG, ecocardiograma, Holter, MAPA, prueba de
  esfuerzo…) y procedimientos, tomados del catálogo de servicios o escritos a
  mano, con cantidad, descuento y fecha límite de pago. Botón **“Guardar y
  cobrar”** para registrar el cargo y el pago en un solo paso.
- **Pagos**: efectivo, tarjeta de débito/crédito, transferencia, cheque u otro,
  con referencia. Los pagos se aplican automáticamente al cargo más antiguo
  primero, se aceptan abonos parciales y, si el paciente paga de más, queda
  saldo a favor.
- **Recibos imprimibles / PDF** con folio consecutivo, importe con letra
  (“MIL DOSCIENTOS PESOS 00/100 M.N.”), forma de pago y saldo restante.
- **Estado de cuenta imprimible** con todos los movimientos y saldo acumulado.
- **Cancelaciones con motivo**: cargos y pagos nunca se borran, se cancelan y
  quedan en el historial (los folios cancelados no se reutilizan).
- **Adeudos y recordatorios**: antigüedad de saldos (por vencer, 1–30, 31–60,
  61–90, +90 días), lista de pacientes con adeudo y un mensaje de recordatorio
  editable listo para **copiar, abrir en WhatsApp o enviar por correo**; se
  registra la fecha del último recordatorio.
- **Reportes y corte de caja** por periodo (hoy, este mes, mes anterior o
  rango libre): total cobrado por forma de pago, efectivo esperado en caja,
  servicios cargados por concepto y detalle de recibos.
- **Catálogo de servicios y precios** editable.
- **Respaldo de datos**: exportar/importar toda la información en un archivo
  `.json`.

> ℹ️ Los recibos son comprobantes internos de pago y no sustituyen al CFDI.

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior (probado con Node 22).

## Puesta en marcha (modo desarrollo)

```bash
cd cobranza
npm install
npm run dev:electron
```

También puedes correr solo la interfaz en el navegador con `npm run dev`
(http://localhost:5174; en ese modo los datos se guardan en `localStorage`).

## Pruebas y verificación

```bash
npm test           # pruebas de la lógica de saldos, reportes e importe con letra
npm run typecheck
```

## Generar el ejecutable de escritorio

```bash
cd cobranza
npm install
npm run build:electron
```

El instalador queda en `cobranza/release/` (`.dmg` en macOS, `.exe`/NSIS en
Windows, `.AppImage` en Linux).

## Dónde se guardan los datos

Como archivos JSON en la carpeta de datos de usuario de la aplicación (por
ejemplo, en Windows `%APPDATA%/CobraMed/data`, en macOS
`~/Library/Application Support/CobraMed/data`, en Linux
`~/.config/CobraMed/data`). Usa “Configuración → Respaldo de datos” para
exportar/importar esa información.

## Primeros pasos

1. **Configuración**: captura los datos del consultorio (aparecen en recibos),
   los días de plazo para pagar y, si continúas una numeración previa, el
   siguiente folio.
2. **Servicios y precios**: ajusta el catálogo de ejemplo a tus tarifas.
3. **Pacientes → Nuevo paciente**, y desde su cuenta registra cargos y pagos.

## Estructura del proyecto

```
electron/              Proceso principal (ventana, IPC, almacenamiento en disco, exportar PDF)
src/
  types.ts              Tipos de dominio (Paciente, Servicio, Cargo, Pago, Configuracion)
  lib/cuentas.ts        Estado de cuenta, aplicación de pagos, antigüedad, reportes, recordatorios
  lib/dinero.ts         Redondeo, formato de moneda e importe con letra
  lib/fechas.ts         Utilidades de fechas locales (AAAA-MM-DD)
  lib/store.ts          Capa de persistencia y respaldo
  data/servicios.ts     Catálogo y configuración inicial
  components/           Formularios de cargo/pago, recordatorio, hoja de impresión
  pages/                Pantallas (Tablero, Pacientes, Cuenta, Recibo, Adeudos, Reportes…)
```
