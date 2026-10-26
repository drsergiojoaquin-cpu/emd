# NutriDieta — Sistema de escritorio para planes de alimentación

Aplicación de escritorio (Windows/Mac/Linux) para diseñar, editar e imprimir planes de
alimentación individualizados para pacientes, construida con **Electron + React +
TypeScript**. Todos los datos se guardan localmente en el equipo (no requiere
internet ni servidor).

> 💳 Este repositorio también incluye **CobraMed**, una app de escritorio
> independiente para la cobranza del consultorio (cargos, pagos, recibos,
> reportes y recordatorios de adeudo). Ver [`cobranza/README.md`](cobranza/README.md).

## ¿Qué hace?

- **Expediente de pacientes**: datos antropométricos, actividad física, objetivo y
  patologías (diabetes, hipertensión, dislipidemia, cardiopatía isquémica,
  insuficiencia cardíaca, ERC, obesidad, embarazo).
- **Cálculo automático del requerimiento energético**: TMB por la ecuación de
  Mifflin-St Jeor, gasto energético total (GET) según nivel de actividad, y meta
  calórica según el objetivo (pérdida de peso, mantenimiento, ganancia de masa).
- **Recomendaciones de macronutrientes por patología**, con valores de partida
  basados en guías actualizadas (ADA Standards of Care, AHA/ACC — DASH y patrón
  mediterráneo—, KDOQI Nutrition in CKD, Dietary Guidelines for Americans
  2020-2025) — **totalmente editables** desde "Recomendaciones" para que el
  criterio clínico o las actualizaciones de guías siempre tengan la última palabra.
- **Constructor de plan de dieta** con tabla de intercambios (Sistema Mexicano de
  Alimentos Equivalentes, SMAE) por tiempo de comida, resumen nutricional en vivo
  (kcal, CHO, PROT, LIP vs. objetivo) y un botón de sugerencia automática de
  raciones que el médico puede ajustar libremente.
- **Base de alimentos editable**: tabla de equivalentes (kcal/macros por grupo) y
  catálogo de alimentos de ejemplo por grupo, modificable sin tocar código.
- **Plantillas de dieta** por patología para arrancar un plan nuevo en segundos.
- **Impresión / exportación a PDF** del plan con los datos del paciente, el
  resumen de macronutrientes, los alimentos por tiempo de comida y las
  indicaciones, listo para entregar al paciente.
- **Respaldo de datos**: exportar/importar toda la información en un archivo
  `.json` (útil para migrar de equipo o resguardar el expediente).

> ⚠️ Esta herramienta es un apoyo para la prescripción dietética y no sustituye el
> juicio clínico individualizado del profesional de la salud.

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior (probado con Node 22).

## Puesta en marcha (modo desarrollo)

```bash
npm install
npm run dev:electron
```

Esto abre la ventana de escritorio con recarga en caliente. También puedes correr
solo la interfaz en el navegador con `npm run dev` (útil para pruebas rápidas de
UI; los datos se guardan en `localStorage` en ese modo).

## Generar el ejecutable de escritorio

```bash
npm install
npm run build:electron
```

El instalador queda en la carpeta `release/` (`.dmg` en macOS, `.exe`/NSIS en
Windows, `.AppImage` en Linux — el destino se elige automáticamente según el
sistema operativo donde se ejecute el comando).

## Dónde se guardan los datos

Cada paciente, plan, plantilla, tabla de alimentos y recomendación se guarda como
archivos JSON en la carpeta de datos de usuario de la aplicación (por ejemplo, en
Windows `%APPDATA%/NutriDieta/data`, en macOS
`~/Library/Application Support/NutriDieta/data`, en Linux
`~/.config/NutriDieta/data`). Usa "Recomendaciones → Respaldo de datos" para
exportar/importar esa información.

## Estructura del proyecto

```
electron/            Proceso principal de Electron (ventana, IPC, almacenamiento en disco, exportar PDF)
src/
  types.ts            Tipos de dominio (Paciente, PlanDieta, EquivalenteSMAE, etc.)
  lib/nutrition.ts     Fórmulas (TMB, GET, kcal objetivo) y recomendaciones de macros por patología
  lib/intercambios.ts  Cálculo de totales nutricionales y sugerencia de raciones SMAE
  lib/store.ts         Capa de persistencia (pacientes, planes, alimentos, plantillas, recomendaciones)
  data/smae.ts          Tabla de equivalentes SMAE y catálogo de alimentos (semilla editable)
  data/plantillas.ts    Plantillas de dieta por patología (semilla editable)
  pages/                 Pantallas de la aplicación (Pacientes, Editor de plan, Alimentos, etc.)
```

## Actualizar las recomendaciones nutricionales

Todo lo "editable" del sistema vive en la interfaz, no hay que tocar código:

- **Recomendaciones** → cambia el % de carbohidratos/proteína/lípidos, sodio
  máximo o fibra mínima por patología cuando se actualicen las guías clínicas.
- **Base de alimentos** → ajusta las kilocalorías y macronutrientes de cada
  ración de intercambio, o agrega/quita alimentos de ejemplo por grupo.
- **Plantillas de dieta** → crea, edita o elimina plantillas para arrancar planes
  más rápido.

Los valores predeterminados de fábrica pueden restaurarse en cualquier momento
con el botón "Restaurar predeterminados" de cada sección.
