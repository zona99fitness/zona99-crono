# ZONA99 Crono — Design Specification

**Date:** 2026-12-02
**Target:** Web App / PWA para pantalla de TV de gimnasio (ZONA99 — *Actitud al 100%*)
**Scope:** MVP controlado desde PC conectado por HDMI a la TV, 100% gratuito, offline-first y preparado arquitectónicamente para añadir control remoto desde móvil en una fase futura.

---

## 1. Propósito y Criterios de Éxito

El gimnasio **ZONA99** muestra actualmente un cronómetro genérico de una web externa en la TV de la sala (conectada a un ordenador por HDMI). **ZONA99 Crono** reemplaza esa página con un reloj/cronómetro propio con la identidad visual del gimnasio.

### Criterios de éxito
1. **Legibilidad a distancia:** Los dígitos del reloj y el estado de fase se leen sin esfuerzo desde cualquier punto de la sala en una TV 16:9.
2. **Cinco modos completos:** Reloj (hora actual), AMRAP, For Time (con o sin time cap), EMOM (intervalo configurable) e Intervalos / Set Timer (rondas, trabajo, descanso).
3. **Presets persistentes:** Guardar, cargar, renombrar/eliminar y exportar/importar configuraciones de entrenamiento sin backend.
4. **Cero desfase y 100% offline:** Precisión basada en marcas de tiempo reales y funcionamiento sin conexión a internet una vez abierta/instalada como PWA.
5. **Audio nítido tipo box:** Pitidos generados por Web Audio API para avisos 3-2-1, cambio de fase y fin de entrenamiento, sin depender de archivos externos.
6. **Fácil de desplegar gratis:** Proyecto estático con Vite listo para subir a GitHub Pages, Vercel o Cloudflare Pages.

### Fuera de alcance en este MVP
- Control remoto en tiempo real desde móvil (fase 2 futura; el motor desacoplado permite añadir sincronización por WebRTC/WebSocket sin reescribir la lógica).
- Cuentas de usuario, backend o base de datos en la nube.
- Gestión de WODs en texto/pizarra o playlists de música integradas.

---

## 2. Identidad Visual y Experiencia en TV

### Assets de marca
Los archivos fuente actuales en `/Users/ismii/Downloads/` se copiarán y optimizarán dentro de `public/logos/`:
- `WhatsApp Image 2026-12-02 at 16.20.26.jpeg` → `public/logos/zona99-horizontal-dark.jpg` (logo horizontal verde/blanco sobre negro, usado en la cabecera de la TV).
- `WhatsApp Image 2026-12-02 at 16.20.26 (3).jpeg` → `public/logos/zona99-icon-dark.jpg` (isotipo verde/blanco sobre negro, usado para favicon e iconos PWA en `public/icons/`).
- `WhatsApp Image 2026-12-02 at 16.20.26 (1).jpeg` → `public/logos/zona99-horizontal-light.jpg` (conservado como recurso de marca).

> Nota: `WhatsApp Image 2026-12-02 at 16.20.26 (2).jpeg` es duplicado del logo horizontal oscuro y no es necesario copiarlo. Para los iconos PWA (`192x192` y `512x512` PNG) se generarán a partir del isotipo oscuro.

### Paleta y tipografía (Scoreboard de alto contraste)
- **Fondo principal:** Negro puro `#000000` (se funde limpiamente con el fondo negro del logo horizontal).
- **Superficies secundarias (paneles/modales):** `#0D0D0F` con bordes sutiles `#1F2421`.
- **Acento de marca / Fase TRABAJO:** Verde neón `#00FF00` (texto sobre verde en `#000000`).
- **Dígitos y texto principal:** Blanco `#FFFFFF`.
- **Fase PREPÁRATE (countdown):** Ámbar `#FFB800`.
- **Fase DESCANSO / Últimos 3 segundos:** Rojo/naranja intenso `#FF3B30`.
- **Fase FINALIZADO:** Verde neón `#00FF00` con insignia `COMPLETADO`.
- **Tipografía:**
  - Dígitos del reloj: fuente display/geométrica condensada o sans gruesa con `font-variant-numeric: tabular-nums` para evitar saltos horizontales al cambiar los números, con fallback offline limpio (`system-ui` / fuentes locales incluidas en el bundle si se usa `@fontsource`).
  - Etiquetas UI: sans limpia en mayúsculas con tracking amplio para badges de fase y ronda.

### Layout en pantalla grande (16:9)
1. **Cabecera superior (altura compacta):**
   - Izquierda: Logo horizontal **ZONA99** (tamaño proporcionado, nítido sobre fondo `#000000`).
   - Centro: Insignia del modo activo (p. ej. `INTERVALOS` + nombre del preset si se lanzó desde uno) y contador de ronda (`RONDA 3 / 8`) cuando aplica.
   - Derecha: Controles rápidos discretos — Presets, Configuración, Volumen/Mute (`M`) y Pantalla Completa (`F`).
2. **Escenario central (protagonista, >70% del viewport):**
   - Etiqueta de fase en grande encima del reloj (`TRABAJO`, `DESCANSO`, `PREPÁRATE`, `PAUSADO`, `COMPLETADO`; oculta o fecha discreta en modo Reloj).
   - Tiempo en tamaño masivo escalado con `clamp()` / `vw` para llenar el ancho de la TV sin desbordar (`MM:SS` en modos de entreno, `HH:MM:SS` en modo Reloj; `H:MM:SS` automático si un For Time supera 59:59).
   - Barra de progreso horizontal fina en la parte inferior del área central (muestra progreso de la fase actual o del total; oculta en modo Reloj y en For Time sin cap).
3. **Barra inferior de control y selector de modos:**
   - Botones grandes táctiles/clicables: `INICIAR / PAUSAR`, `REINICIAR`, `CONFIGURAR` y selector rápido de los 5 modos (`RELOJ`, `AMRAP`, `FOR TIME`, `EMOM`, `INTERVALOS`).
   - **Auto-ocultado en modo TV:** Cuando el cronómetro está corriendo (`countdown`, `work`, `rest`) o en modo `clock`, los controles de cabecera derecha y barra inferior se atenúan/ocultan tras **4 segundos** de inactividad de ratón/teclado (ocultando también el cursor), y reaparecen inmediatamente al mover el ratón o pulsar cualquier tecla.

### Atajos de teclado
Solo activos cuando el foco no está dentro de un `<input>` o `<textarea>`:
- `Space`: Iniciar / Pausar (en modos de entrenamiento)
- `R`: Reiniciar al estado inicial del modo actual
- `F`: Alternar pantalla completa
- `M`: Silenciar / Activar sonido
- `P`: Abrir / Cerrar panel de Presets
- `C`: Abrir / Cerrar configuración del modo actual
- `1`: Modo Reloj
- `2`: Modo AMRAP
- `3`: Modo For Time
- `4`: Modo EMOM
- `5`: Modo Intervalos
- `Escape`: Cerrar modal/panel abierto

---

## 3. Especificación Funcional de los 5 Modos

Todos los modos de entrenamiento (2 al 5) comparten el parámetro `prepSeconds` (cuenta atrás previa en segundos, rango `0` a `60`, valor por defecto `10`, con botones rápidos `0s`, `3s`, `5s`, `10s`).

### 3.1. Reloj (`clock`)
- Muestra la hora local del sistema en tiempo real (`HH:MM:SS`, formato 24h por defecto, con opción de 12h AM/PM en ajustes).
- Muestra opcionalmente la fecha actual en español en formato discreto debajo (ej. `MIÉRCOLES, 2 DE DICIEMBRE`).
- No tiene estados de pausa ni audio.

### 3.2. AMRAP (`amrap`)
- **Configuración:** `durationSeconds` (rango `10s` a `3599s`, por defecto `720s` = `12:00`), `prepSeconds`.
- **Comportamiento:**
  1. Si `prepSeconds > 0`, entra en fase `countdown` desde `prepSeconds` hasta `0`.
  2. Pasa a fase `work`: cuenta regresiva desde `durationSeconds` hasta `00:00`.
  3. Al llegar a `00:00`, pasa a `finished`.
- **Progreso:** Porcentaje transcurrido de `durationSeconds`.

### 3.3. For Time (`forTime`)
- **Configuración:** `timeCapSeconds` (`null` para sin límite, o `10s` a `7200s`; por defecto `900s` = `15:00` o con toggle "Sin time cap"), `prepSeconds`.
- **Comportamiento:**
  1. Si `prepSeconds > 0`, entra en `countdown`.
  2. Pasa a `work`: cuenta ascendente desde `00:00`.
  3. Si `timeCapSeconds !== null`, muestra `CAP MM:SS` como subtítulo y al alcanzar `timeCapSeconds` dispara sonido final y pasa a `finished`.
  4. Si `timeCapSeconds === null`, corre indefinidamente hasta que el entrenador pulse Pausar o Finalizar/Reiniciar.
- **Progreso:** `elapsed / timeCapSeconds` si existe cap; oculto si no hay cap.

### 3.4. EMOM (`emom`)
- **Configuración:** `intervalSeconds` (rango `10s` a `1800s`, por defecto `60s` = `01:00` para EMOM clásico; permite `120s` para E2MOM, `180s` para E3MOM, etc.), `rounds` (rango `1` a `99`, por defecto `10`), `prepSeconds`.
- **Comportamiento:**
  1. Si `prepSeconds > 0`, entra en `countdown`.
  2. Para cada ronda `1..rounds`, fase `work` cuenta regresivamente desde `intervalSeconds` hasta `00:00`.
  3. Al terminar una ronda y quedar más rondas, incrementa `currentRound`, emite pitido de inicio de nueva ronda y reinicia la cuenta regresiva del intervalo sin pausa intermedia.
  4. Al terminar la última ronda, pasa a `finished`.
- **Indicador:** `RONDA X / N`.

### 3.5. Intervalos / Set Timer (`intervals`)
- **Configuración:** `rounds` (rango `1` a `99`, por defecto `8`), `workSeconds` (rango `5s` a `3599s`, por defecto `40s`), `restSeconds` (rango `0s` a `3599s`, por defecto `20s`), `prepSeconds`.
- **Comportamiento:**
  1. Si `prepSeconds > 0`, entra en `countdown`.
  2. Para cada ronda `1..rounds`:
     - Fase `work`: cuenta regresiva de `workSeconds` hasta `0`.
     - Si `restSeconds > 0` **y no es la última ronda** (`currentRound < rounds`): pasa a fase `rest` durante `restSeconds`. (Terminar el entrenamiento directamente tras el último bloque de trabajo evita un descanso innecesario al acabar el WOD).
     - Al terminar `rest`, avanza `currentRound` y vuelve a `work`.
  3. Al completar `work` de la última ronda, pasa a `finished`.
- **Indicador:** `RONDA X / N` + cambio claro de color de acento (`TRABAJO` verde neón vs `DESCANSO` rojo/naranja).

---

## 4. Arquitectura del Motor de Tiempo (`src/engine/`)

El motor es TypeScript puro, sin React ni acceso directo a `window` ni `Date.now()` ocultos. Todas las transiciones reciben un timestamp `nowMs: number` (en la app vendrá de `performance.now()`) para garantizar **precisión sin drift** y **determinismo total en tests unitarios**.

### Tipos principales (`src/engine/types.ts`)

```ts
export type TimerMode = 'clock' | 'amrap' | 'forTime' | 'emom' | 'intervals';

export type TimerPhase = 'idle' | 'countdown' | 'work' | 'rest' | 'finished';

export type AudioCue = 'tick' | 'go' | 'rest' | 'round' | 'finish';

export interface AmrapConfig {
  mode: 'amrap';
  durationSeconds: number;
  prepSeconds: number;
}

export interface ForTimeConfig {
  mode: 'forTime';
  timeCapSeconds: number | null;
  prepSeconds: number;
}

export interface EmomConfig {
  mode: 'emom';
  intervalSeconds: number;
  rounds: number;
  prepSeconds: number;
}

export interface IntervalsConfig {
  mode: 'intervals';
  rounds: number;
  workSeconds: number;
  restSeconds: number;
  prepSeconds: number;
}

export type WorkoutConfig = AmrapConfig | ForTimeConfig | EmomConfig | IntervalsConfig;

export interface TimerSnapshot {
  config: WorkoutConfig;
  phase: TimerPhase;
  isRunning: boolean;
  isPaused: boolean;
  /** Tiempo a mostrar en pantalla en milisegundos (restante o transcurrido según modo) */
  displayMs: number;
  /** Progreso normalizado [0, 1] o null si no aplica */
  progress: number | null;
  currentRound: number;
  totalRounds: number | null;
  /** True durante los últimos 3 segundos de countdown, work o rest */
  isWarningWindow: boolean;
}
```

### Diseño de la máquina de estados (`src/engine/workoutEngine.ts`)
- Mantiene internamente:
  - `phase`, `isPaused`, `currentRound`
  - `phaseStartedAtMs`: instante de inicio de la fase actual
  - `phasePausedAtMs` y `accumulatedPauseMs`: permiten pausar y reanudar indefinidamente sin perder milisegundos
  - `lastWarningSecondEmitted`: evita duplicar los pitidos de 3, 2, 1 aunque `tick(nowMs)` se llame a 60fps (`requestAnimationFrame` o intervalo de 50ms)
- Métodos puros / deterministas:
  - `createEngineState(config: WorkoutConfig): EngineState`
  - `start(state: EngineState, nowMs: number): { state: EngineState; cues: AudioCue[] }`
  - `pause(state: EngineState, nowMs: number): EngineState`
  - `resume(state: EngineState, nowMs: number): EngineState`
  - `reset(config: WorkoutConfig): EngineState`
  - `tick(state: EngineState, nowMs: number): { state: EngineState; cues: AudioCue[] }`
  - `getSnapshot(state: EngineState, nowMs: number): TimerSnapshot`

### Reglas exactas de emisión de avisos de audio (`AudioCue`)
- **Últimos 3 segundos** (`3`, `2`, `1` segundos restantes de `countdown`, `work` con duración finita, o `rest`): emite `'tick'` una sola vez al cruzar cada segundo entero (3s, 2s, 1s).
- **Transición `countdown` → `work`** (o inicio directo a `work` cuando `prepSeconds === 0`): emite `'go'`.
- **Transición `work` → `rest`**: emite `'rest'`.
- **Transición `rest` → `work` (nueva ronda)** o **ronda N → ronda N+1 en EMOM**: emite `'round'`.
- **Transición a `finished`**: emite `'finish'`.
- **For Time con time cap:** emite `'tick'` cuando faltan `3`, `2`, `1` segundos para alcanzar el cap, y `'finish'` al alcanzarlo. Sin time cap, solo emite `'go'` al empezar.

### Formato de tiempo (`src/engine/format.ts`)
- Para cuentas regresivas (`countdown`, `amrap`, `emom`, `intervals`): redondeo hacia arriba (`Math.ceil(ms / 1000)`) para que al iniciar `10s` muestre `00:10` durante el primer segundo completo y cambie a `00:00` exactamente al finalizar.
- Para cuentas ascendentes (`forTime`): redondeo hacia abajo (`Math.floor(ms / 1000)`) para que empiece en `00:00` y marque `00:01` al cumplirse el primer segundo completo.
- Formato `MM:SS` hasta `59:59`, y `H:MM:SS` a partir de `1:00:00`. En `countdown` de preparación, se muestran solo los segundos en grande (p. ej. `10`, `9`, ..., `1`) para máximo impacto visual.

---

## 5. Sistema de Audio (`src/audio/soundEngine.ts`)

Implementado con **Web Audio API** (sin archivos externos ni latencia de red):
- `SoundEngine` encapsula un único `AudioContext` creado de forma perezosa y desbloqueado automáticamente en el primer gesto del usuario (`pointerdown` / `keydown`).
- **Tonos diferenciados y claros en un gimnasio con ruido ambiente:**
  - `'tick'`: onda `triangle`/`sine` a `880 Hz`, duración `110 ms`.
  - `'go'`: tono agudo potente `1320 Hz`, duración `450 ms`.
  - `'round'`: tono medio-agudo `1100 Hz`, duración `350 ms`.
  - `'rest'`: tono más grave `520 Hz`, duración `400 ms` (fácil de distinguir sin mirar la pantalla).
  - `'finish'`: secuencia triple ascendente/marcada (`880 Hz` × 2 cortos + `1320 Hz` largo de `550 ms`).
- **Controles:**
  - Volumen `0.0` a `1.0` (por defecto `0.8`), mute booleano (`M`).
  - Método `playTest()` para el botón **"Probar sonido"** en la interfaz.
- **Tolerancia a fallos:** Si el navegador bloquea o no soporta Web Audio API, falla silenciosamente sin romper el cronómetro.

---

## 6. Presets y Persistencia (`src/storage/`)

### Esquema (`src/storage/types.ts`)
```ts
export interface WorkoutPreset {
  id: string;
  name: string;
  config: WorkoutConfig;
  createdAt: number;
}

export interface AppSettings {
  volume: number;       // 0..1
  muted: boolean;
  clock24h: boolean;
  showDate: boolean;
  lastMode: TimerMode;
}
```

### Claves en `localStorage`
- `zona99:presets:v1` — lista de `WorkoutPreset[]`
- `zona99:settings:v1` — `AppSettings`

### Presets iniciales precargados (si es la primera visita)
1. **Tabata Clásico** — Intervalos: 8 rondas, 0:20 trabajo / 0:10 descanso, 10s prep.
2. **HIIT 40/20** — Intervalos: 10 rondas, 0:40 trabajo / 0:20 descanso, 10s prep.
3. **EMOM 10'** — EMOM: 10 rondas de 1:00, 10s prep.
4. **AMRAP 12'** — AMRAP: 12:00, 10s prep.
5. **For Time (Cap 15')** — For Time: cap 15:00, 10s prep.

### Operaciones y seguridad
- **Crear / Guardar preset** desde la configuración actual en cualquier modo de entrenamiento (pide nombre y valida que no esté vacío).
- **Cargar preset** en 1 clic: cambia al modo correspondiente, carga la configuración, resetea el timer listo para pulsar Espacio/Iniciar y muestra el nombre del preset en la cabecera.
- **Eliminar preset** (y botón "Restaurar presets de ejemplo" si se queda vacío o el usuario quiere recuperarlos).
- **Exportar / Importar JSON:** descarga `zona99-presets.json` o importa un archivo JSON validando la estructura de cada preset con un validador estricto (`validatePresetList`). Si el archivo es inválido o `localStorage` está corrupto/bloqueado, no rompe la app: informa al usuario con un mensaje claro y mantiene/restaura valores seguros.

---

## 7. Modo TV, PWA y Offline

- **PWA (`vite-plugin-pwa`):**
  - `registerType: 'autoUpdate'`
  - Manifest con `name: "ZONA99 Crono"`, `short_name: "ZONA99"`, `theme_color: "#000000"`, `background_color: "#000000"`, `display: "standalone"`, iconos generados desde el isotipo oficial de ZONA99.
  - Precache de todos los assets (JS, CSS, fuentes locales, logos) para funcionar 100% sin WiFi.
- **Screen Wake Lock (`src/hooks/useWakeLock.ts`):**
  - Solicita `navigator.wakeLock.request('screen')` mientras la app está visible en modo reloj o con un cronómetro activo, y lo re-adquiere en `visibilitychange`.
  - Si el navegador no soporta Wake Lock o rechaza el permiso, degrada silenciosamente sin errores.
- **Fullscreen (`src/hooks/useFullscreen.ts`):**
  - Botón dedicado y tecla `F` usando la Fullscreen API estándar.

---

## 8. Estructura del Proyecto

```text
zona99crono/
├── public/
│   ├── logos/
│   │   ├── zona99-horizontal-dark.jpg
│   │   ├── zona99-horizontal-light.jpg
│   │   └── zona99-icon-dark.jpg
│   └── icons/
│       ├── icon-192.png
│       └── icon-512.png
├── src/
│   ├── engine/
│   │   ├── types.ts
│   │   ├── format.ts
│   │   ├── validation.ts
│   │   └── workoutEngine.ts
│   ├── audio/
│   │   └── soundEngine.ts
│   ├── storage/
│   │   ├── types.ts
│   │   ├── defaults.ts
│   │   ├── validation.ts
│   │   └── storage.ts
│   ├── hooks/
│   │   ├── useWorkoutTimer.ts
│   │   ├── useClock.ts
│   │   ├── useWakeLock.ts
│   │   ├── useFullscreen.ts
│   │   └── useIdleHide.ts
│   ├── components/
│   │   ├── TopBar.tsx
│   │   ├── TimerDisplay.tsx
│   │   ├── ControlBar.tsx
│   │   ├── ModeConfigModal.tsx
│   │   ├── PresetsDrawer.tsx
│   │   ├── DurationInput.tsx
│   │   └── SoundPopover.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── tests/
│   ├── engine/
│   │   ├── format.test.ts
│   │   └── workoutEngine.test.ts
│   └── storage/
│       └── storage.test.ts
├── docs/superpowers/specs/
│   └── 2026-12-02-zona99-crono-design.md
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### Fronteras de módulos
- `src/engine/` no importa nada de React, DOM ni `localStorage`.
- `src/storage/` no importa nada de React ni UI; recibe opcionalmente un objeto `Storage` inyectable para testear sin hacks globales.
- `src/audio/` solo expone `play(cue)`, `playTest()`, `setVolume(v)`, `setMuted(m)` y `unlock()`.
- `src/App.tsx` coordina estado de modo activo, presets y ajustes conectando hooks + componentes.

---

## 9. Estrategia de Testing y Verificación

1. **Tests unitarios con Vitest (`npm test`):**
   - `workoutEngine.test.ts`:
     - AMRAP: countdown → work → finished, emisión única de 3-2-1 y finish.
     - For Time: conteo ascendente sin cap y finalización exacta con cap + 3-2-1.
     - EMOM: múltiples rondas con transición exacta de ronda, emisión de `'round'` y final en la última ronda.
     - Intervalos: alternancia `work` ↔ `rest`, omisión de `rest` en última ronda, caso `restSeconds === 0`.
     - Pausa y reanudación en `countdown`, `work` y `rest` sin pérdida de precisión.
     - Inicio inmediato cuando `prepSeconds === 0`.
     - Saltos grandes de timestamp (simulando pestaña en segundo plano) sin colgarse ni omitir el fin.
   - `format.test.ts`: redondeos ascendente/descendente, cambio a `H:MM:SS`, visualización de countdown.
   - `storage.test.ts`: carga de presets por defecto, guardar/eliminar, exportar/importar JSON válido e inválido, recuperación ante JSON corrupto en `localStorage`.
2. **Type-check y build de producción:** `npx tsc --noEmit` y `npm run build` (verificando generación de manifest y service worker PWA).
3. **Verificación visual y funcional en navegador:** abrir el servidor de desarrollo y comprobar layout 16:9, los 5 modos, atajos de teclado, auto-ocultado de controles y guardado de presets.
