# Capítulo V: SmartFast AI – Inteligencia de Demanda y Validación Experimental

> [!NOTE]
> Toda la información cuantitativa, rutas de código, contratos de API y métricas de error presentadas en este documento provienen directamente de verificaciones ejecutadas sobre el repositorio `sistema-restaurante-campestre`, la base productiva PostgreSQL/Neon (`neondb`) y el laboratorio experimental aislado en memoria.

---

## 1. Arquitectura General y Separación de Entornos

El módulo **SmartFast AI – Inteligencia de Demanda** se diseñó de forma desacoplada respecto a la operación diaria del restaurante (`cliente`, `mozo`, `cajero`, `cocina KDS` y `auth`), garantizando lectura exclusiva sobre la capa transaccional real y aislamiento total de los experimentos de Machine Learning.

```mermaid
flowchart LR
  U["Administrador / Gerente / Superadmin"] --> UI["Dashboard /dashboard/smartfast-ai"]
  UI -->|"Pestaña A (NEON PRODUCCIÓN)"| API_REAL["GET /api/ai/demanda?dias=7..365"]
  UI -->|"Pestaña B (EXPERIMENTAL)"| API_LAB["GET /api/ai/laboratorio?dias=60..120"]

  API_REAL --> AUTH1["exigirSesion (RBAC)"]
  API_LAB --> AUTH2["exigirSesion (RBAC)"]

  AUTH1 --> SVC_REAL["demandaAiService.analizarDemanda"]
  SVC_REAL --> REPO["analytics-demanda.repository.ts (Solo lectura)"]
  REPO --> NEON[("PostgreSQL / Neon (neondb)")]
  SVC_REAL --> FEAT["lib/ml/demanda-features.ts"]
  SVC_REAL --> RF_REAL["lib/ml/random-forest-demand.ts"]

  AUTH2 --> LAB["ejecutarLaboratorioExperimental (Solo memoria)"]
  LAB --> FEAT
  LAB --> RF_LAB["lib/ml/random-forest-demand.ts"]
  CLI["scripts/simular-demanda-rf.ts"] --> LAB
```

### Principios de Diseño Implementados

1. **Separación estricta entre Producción y Laboratorio:**
   - **Entorno A — Analítica Real (`NEON PRODUCCIÓN`):** Consulta exclusivamente PostgreSQL/Neon a través de `repositories/analytics-demanda.repository.ts` y `services/demanda-ai.service.ts`. Excluye pedidos anulados (`Pedido != ANULADO`) y separa explícitamente **demanda comandada** frente a **ventas cobradas en Caja** (`Pago`). No inyecta ni mezcla datos sintéticos.
   - **Entorno B — Laboratorio de Machine Learning (`EXPERIMENTAL`):** Ejecuta simulaciones puramente en memoria en `lib/ml/laboratorio-experimental.ts` sin instanciar Prisma ni conectarse a Neon. Toda salida se etiqueta permanentemente como `EXPERIMENTAL · SIMULADO`.
2. **Normalización Horaria Determinista (`UTC -> America/Lima`):**
   - Implementada en `lib/ai-date.ts` con `ZONA_HORARIA_PERU = "America/Lima"` (`UTC-5` constante sin horario de verano).
   - Agrupa las transacciones en cinco franjas operativas continuas mediante `obtenerFranjaHorariaLima`:
     - `MADRUGADA` (`00:00-05:59`)
     - `MANANA` (`06:00-11:59`)
     - `ALMUERZO` (`12:00-15:59`)
     - `TARDE` (`16:00-18:59`)
     - `NOCHE` (`19:00-23:59`)
3. **Compuerta de Madurez Muestral (`Data Maturity Gate`):**
   - **Estado 1 (`RECOPILANDO_DATOS`):** Mientras no se cumplan simultáneamente $\ge 14$ días calendario con ventas reales en hora Lima y $\ge 50$ pedidos válidos, el sistema bloquea la emisión de pronósticos y retorna `recomendaciones: []` para evitar decisiones operativas basadas en sobreajuste sobre muestras mínimas.
   - **Estado 2 (`Modelo Estadístico Estacional`):** Se habilita al alcanzar $\ge 14$ días y $\ge 50$ pedidos válidos.
   - **Estado 3 (`Random Forest Regressor TS`):** Solo se entrena en producción al superar `60` días y `300` pedidos válidos, y **únicamente se activa como modelo ganador si supera al baseline estadístico en evaluación temporal**.

### Inventario de Archivos del Módulo

| Capa | Archivo | Responsabilidad |
| :--- | :--- | :--- |
| Contrato de tipos | `types/demanda-ai.ts` | Tipos compartidos para analítica real y laboratorio |
| Utilidades temporales | `lib/ai-date.ts` | Conversión explícita UTC a `America/Lima` y franjas horarias |
| Extracción de variables | `lib/ml/demanda-features.ts` | 11 features predictivas, baseline estadístico y diccionario ML |
| Motor Random Forest | `lib/ml/random-forest-demand.ts` | Árboles CART (reducción de SSE $O(n \log n)$), split 3 vías y métricas |
| Laboratorio aislado | `lib/ml/laboratorio-experimental.ts` | Generador sintético de 90 días, tuning de grilla y benchmark |
| Repositorio real | `repositories/analytics-demanda.repository.ts` | Consultas de solo lectura a Neon excluyendo registros anulados |
| Servicio principal | `services/demanda-ai.service.ts` | Diagnóstico real, auditoría de calidad y orquestación predictiva |
| Endpoint Producción | `app/api/ai/demanda/route.ts` | `GET /api/ai/demanda?dias=7..365` protegido por rol |
| Endpoint Laboratorio | `app/api/ai/laboratorio/route.ts` | `GET /api/ai/laboratorio?dias=60..120` protegido por rol |
| Middleware HTTP | `middleware.ts` | Protección administrativa temprana de `/dashboard/smartfast-ai` |
| UI Dashboard | `app/dashboard/smartfast-ai/page.tsx` | Vista administrativa con selector de entornos A y B |
| UI Laboratorio | `components/dashboard/SmartFastAiLaboratorioTab.tsx` | Panel experimental de entrenamiento, validación y explicabilidad |
| Navegación | `lib/navigation.ts` | Registro del acceso lateral administrativo a SmartFast AI |
| Script CLI | `scripts/simular-demanda-rf.ts` | Benchmark reproducible por línea de comandos |

---

## 2. Metodología de Modelado y Validación Temporal

### 2.1 Variables Predictivas (`11` Características sin Fuga Futura)

Cada observación representa el par agregado `(producto, fechaLima, franjaHoraria)` definido en `lib/ml/demanda-features.ts` (`DICCIONARIO_VARIABLES_ML`):

| Índice | Variable | Descripción operativa |
| :---: | :--- | :--- |
| `0` | `producto` | Identificador numérico estable del plato dentro del catálogo evaluado |
| `1` | `categoria` | Agrupación culinaria del producto |
| `2` | `diaSemana` | Día ISO en hora `America/Lima` (`1` = Lunes a `7` = Domingo) |
| `3` | `franjaHoraria` | Bloque de servicio (`0` Madrugada a `4` Noche) |
| `4` | `horaRepresentativa` | Hora media histórica ponderada por volumen del segmento |
| `5` | `finDeSemana` | Indicador binario (`1` sábado/domingo, `0` lunes a viernes) |
| `6` | `lag7` | Unidades vendidas exactamente 7 días antes en el mismo producto, día y franja |
| `7` | `mediaMovil7d` | Promedio móvil de unidades demandadas por ocurrencia en los 7 días previos |
| `8` | `mediaMovil28d` | Promedio base de mediano plazo de los 28 días previos |
| `9` | `frecuenciaPedidos7d` | Cantidad de comandas que incluyeron el plato en los últimos 7 días |
| `10` | `precio` | Precio unitario vigente (`S/`) |

### 2.2 Modelo Estadístico Estacional vs. Random Forest Regressor

- **Baseline Estadístico (`predecirSegmentoEstadistico`):** Promedio ponderado por estacionalidad de `(producto, diaSemana, franjaHoraria)` combinado con el histórico reciente del producto sin requerir entrenamiento de árboles.
- **Random Forest Regressor (`RandomForestDemandRegressor`):** Implementado en TypeScript puro sin dependencias binarias externas para garantizar compatibilidad directa con Node.js y despliegue *serverless*:
  1. **Bootstrap determinista:** Cada árbol entrena sobre una muestra con reemplazo generada mediante PRNG `mulberry32` con semilla fija (`seed = 20261127`).
  2. **Subespacio aleatorio por nodo:** En cada división se evalúan $8$ de las $11$ variables predictivas, descorrelacionando los árboles.
  3. **Criterio CART por reducción de varianza (SSE):** Busca la variable y punto de corte óptimos ordenando valores y evaluando sumas prefijas en complejidad $O(n \log n)$ por característica.
  4. **Agregación:** Promedio no negativo de las hojas de todos los árboles del bosque.

### 2.3 Protocolo *Walk-Forward* de 3 Vías y Métricas de Error

Para evitar fuga de información temporal (*data leakage*), `construirSplitCronologico3Vias` ordena estrictamente las fechas en `America/Lima` y particiona el horizonte en:
- **Entrenamiento ($\approx 60\%$):** Ajuste de los árboles del bosque y estadísticas base.
- **Validación ($\approx 20\%$):** Selección objetiva de hiperparámetros (grilla de número de árboles, profundidad máxima y mínimo de muestras por división).
- **Prueba Final ($\approx 20\%$):** Evaluación ciega y emparejada (`Baseline Estadístico` vs. `Random Forest seleccionado`).

Las métricas de error se calculan exactamente sobre las $N$ observaciones emparejadas de evaluación:

$$
\text{MAE} = \frac{1}{N} \sum_{i=1}^{N} \left| y_i - \hat{y}_i \right|
$$

$$
\text{RMSE} = \sqrt{\frac{1}{N} \sum_{i=1}^{N} \left( y_i - \hat{y}_i \right)^2}
$$

$$
\text{WAPE} = \frac{\sum_{i=1}^{N} \left| y_i - \hat{y}_i \right|}{\sum_{i=1}^{N} \left| y_i \right|} \times 100\%
$$

---

## 3. Resultados Verificados en Neon Producción (Entorno A)

En la auditoría ejecutada contra la base productiva `neondb` (`GET /api/ai/demanda?dias=180`, ventana `2026-06-01` a `2026-11-27`), el módulo verificó los siguientes valores reales sin alterar ningún registro transaccional:

| Indicador Real (`NEON PRODUCCIÓN`) | Valor Observado |
| :--- | :---: |
| Estado del motor | `RECOPILANDO_DATOS` |
| Pedidos válidos (`Pedido != ANULADO`) | `2` (`0` completados, `2` en curso, `0` anulados) |
| Periodo histórico en `America/Lima` | `2` días (`2026-11-24 16:30:51` a `2026-11-25 23:07:55`, `30.6` h reales) |
| Detalles válidos y unidades vendidas | `3` detalles válidos / `10` unidades en `3` productos |
| Demanda comandada total | `S/ 350.00` (`2026-11-24`: `S/ 270.00` [6 u.], `2026-11-25`: `S/ 80.00` [4 u.]) |
| Ventas cobradas en Caja (`Pago`) | `S/ 0.00` (`0` pagos registrados, `0` atenciones cerradas/pagadas de `3`) |
| Catálogo real | `7` productos totales (`1` activo, `6` inactivos) |
| Productos con mayor demanda | `royal` (`PLT-000001`, Activo, `4` u., `S/ 80.00`), `Arroz con Pato a la Chiclayana` (`PROD-005`, Inactivo, `3` u., `S/ 144.00`), `Ceviche Mixto Campestre` (`PROD-002`, Inactivo, `3` u., `S/ 126.00`) |
| Distribución horaria Lima | `16:00` (`1` ped., `6` u., `S/ 270.00`) y `23:00` (`1` ped., `4` u., `S/ 80.00`) |
| Hallazgos automáticos de calidad | `7` hallazgos detectados (insuficiencia muestral, cobros pendientes, atenciones sin pedido, productos inactivos) |
| Predicciones / Recomendaciones emitidas | `prediccionesDisponibles: false` / `0` recomendaciones (`recomendaciones: []`) |
| Random Forest en producción | `INACTIVO_SIN_DATOS_SUFICIENTES` (`activo: false`) |

### Evidencia Visual — Entorno A: Analítica Real (`NEON PRODUCCIÓN`)

![Dashboard SmartFast AI - Entorno A Analítica Real en Neon Producción](./evidencias/smartfast_ai_dashboard_full.png)

---

## 4. Resultados Experimentales del Laboratorio ML (Entorno B)

> [!WARNING]
> Todos los datos, pedidos, productos y métricas de esta sección corresponden **exclusivamente a un experimento simulado en memoria** (`lib/ml/laboratorio-experimental.ts`). **No representan ventas reales registradas en PostgreSQL/Neon**, y su propósito es validar la arquitectura de entrenamiento, validación temporal y compuerta comparativa antes de acumular histórico suficiente en producción.

Para validar la capacidad real de entrenamiento, selección de hiperparámetros y comparación objetiva antes de acumular `> 60` días y `300` pedidos reales, se ejecutó el laboratorio sobre un dataset sintético de **90 días** con estacionalidad por fin de semana, franja horaria y tendencia de crecimiento (`+22%`):

- **Ventana experimental simulada:** `90` días calendario (`fechaInicioLima: 2026-08-29` a `fechaFinLima: 2026-11-26`), anclada determinísticamente en `referencia = 2026-11-27` (`new Date("2026-11-27T17:00:00-05:00")`) con semilla fija `seed = 20261127`.

### 4.1 Experimento Reproducible de Referencia y División *Walk-Forward*

Para garantizar reproducibilidad bit a bit entre ejecuciones de CLI, API y sustentación académica independientemente de la fecha calendario en que se ejecute el entorno, el laboratorio fija como configuración de referencia predeterminada:
- **Parámetros:** `diasSimulados = 90`, `seed = 20261127`, fecha ancla `referencia = 2026-11-27` (`2026-11-27T17:00:00-05:00`).
- **Horizonte generado [SIMULADO]:** fecha inicial `2026-08-29` y fecha final `2026-11-26` (con exclusión explícita de órdenes anuladas y separación total de Neon).
- **Pedidos simulados (no reales):** `2,273` generados (`2,184` válidos y `89` anulados excluidos).
- **Volumen simulado:** `6,282` detalles válidos, `11,781` unidades acumuladas y `1,337` observaciones `(producto, día, franja)`.
- **Productos simulados:** `EXP-PLT-001` Hamburguesa Royal (`2,795` u., `S/ 22`), `EXP-PLT-002` Ceviche Mixto Campestre (`2,050` u., `S/ 42`), `EXP-PLT-003` Parrilla Campestre Familiar (`2,009` u., `S/ 89`), `EXP-PLT-004` Lomo Saltado a la Leña (`2,105` u., `S/ 46`) y `EXP-PLT-005` Chicha Morada Jarra 1L (`2,822` u., `S/ 18`).

| Partición Cronológica | Rango de Fechas (`America/Lima`) | Días | Muestras | Proporción |
| :--- | :--- | :---: | :---: | :---: |
| Entrenamiento | `2026-08-29` → `2026-10-21` | `54` | `802` | `60%` |
| Validación | `2026-10-22` → `2026-11-08` | `18` | `270` | `20%` |
| Prueba Final | `2026-11-09` → `2026-11-26` | `18` | `265` | `20%` |

### 4.2 Ajuste de Hiperparámetros en Validación (`270` Muestras)

| Configuración Evaluada | MAE (Val) | RMSE (Val) | WAPE (Val) | Estado |
| :--- | :---: | :---: | :---: | :---: |
| `trees=25, depth=5, minSplit=4` | `1.409` | `2.148` | `14.47%` | Evaluada |
| **`trees=30, depth=7, minSplit=4`** | **`1.242`** | **`2.009`** | **`12.76%`** | **Seleccionada** |
| `trees=35, depth=9, minSplit=3` | `1.321` | `2.154` | `13.57%` | Evaluada |

- **Variación observada y justificación del tiempo de ejecución (`tiempoEntrenamientoMs`):** Las mediciones reales de reloj oscilaron entre `2,555 ms` y `3,251 ms` en CLI directo (`node node_modules/tsx/dist/cli.mjs scripts/simular-demanda-rf.ts`), `3,803 ms` en la vista del navegador y `3,568 ms`–`4,926 ms` a través del endpoint `/api/ai/laboratorio` bajo el servidor `next start`. Esta variación responde exclusivamente al cálculo con `Date.now() - tInicio` sujeto a la carga puntual de CPU y sobrecarga HTTP del proceso servidor en cada corrida; **no altera ninguna métrica predictiva ni estructura de los árboles**, las cuales permanecen determinísticamente idénticas gracias a la semilla fija `20261127` y la fecha ancla `2026-11-27`.

### 4.3 Comparación Emparejada en Prueba Final (`265` Muestras Simuladas)

| Modelo Evaluado (Datos Simulados) | MAE | RMSE | WAPE | Decisión de Compuerta |
| :--- | :---: | :---: | :---: | :--- |
| **Modelo Estadístico Estacional** | **`1.144`** | **`1.818`** | **`13.22 %`** | **Modelo Ganador (`MODELO_ESTADISTICO`)** |
| Random Forest Regressor (`30` árboles, prof. `7`) | `1.341` | `2.385` | `15.51 %` | No promovido (`diferenciaMaePct: -17.2%`, `activariaEnProduccion: false`) |

> [!IMPORTANT]
> **Hallazgo experimental clave:** Sobre datos **simulados** (no ventas reales de Neon) dominados por estacionalidad regular y tendencia lineal creciente (`+22%`), el **Modelo Estadístico Estacional** superó al **Random Forest Regressor** en Prueba Final (`MAE 1.144` vs. `1.341`; `RMSE 1.818` vs. `2.385`; `WAPE 13.22 %` vs. `15.51 %`), debido a que los árboles CART promedian hojas acotadas al rango visto en entrenamiento y suavizan los picos crecientes recientes (como `Vie 2026-11-20` Lomo Saltado en Almuerzo: Real `13`, Estadístico `13.6`, Random Forest `9.8`). Por diseño seguro, **el ganador en este experimento es el Modelo Estadístico Estacional** y la compuerta de calidad mantiene inactivo a Random Forest hasta que demuestre menor error cuantitativo en validación temporal.

### 4.4 Ejemplos Emparejados en Prueba Final y Proyección Experimental

Muestra de `8` casos verificados de Prueba Final (`2026-11-09` a `2026-11-24`):

| Fecha (Lima) | Producto `[SIMULADO]` | Franja | Real | Estadístico | Random Forest | Error Est. / RF |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: |
| `2026-11-09` (Lun) | Hamburguesa Royal | Almuerzo | `4` | `4.2` | `4.8` | `0.2` / `0.8` |
| `2026-11-11` (Mié) | Hamburguesa Royal | Tarde | `3` | `2.8` | `2.9` | `0.2` / `0.1` |
| `2026-11-13` (Vie) | Lomo Saltado a la Leña | Tarde | `2` | `3.3` | `3.4` | `1.3` / `1.4` |
| `2026-11-15` (Dom) | Ceviche Mixto Campestre | Noche | `6` | `5.7` | `5.8` | `0.3` / `0.2` |
| `2026-11-18` (Mié) | Hamburguesa Royal | Almuerzo | `4` | `4.3` | `5.2` | `0.3` / `1.2` |
| `2026-11-20` (Vie) | Lomo Saltado a la Leña | Almuerzo | `13` | `13.6` | `9.8` | `0.6` / `3.2` |
| `2026-11-22` (Dom) | Ceviche Mixto Campestre | Tarde | `6` | `5.7` | `5.7` | `0.3` / `0.3` |
| `2026-11-24` (Mar) | Chicha Morada Jarra 1L | Tarde | `3` | `3.0` | `3.4` | `0.0` / `0.4` |

Proyección experimental a 7 días (`2026-11-27` a `2026-12-03`) generada con el modelo ganador (`MODELO_ESTADISTICO`) junto con `7` recomendaciones etiquetadas como `EXPERIMENTAL · SIMULADO` (`3` de preparación, `3` alertas de stock simulado y `1` nota de compuerta ML):

| Fecha (`America/Lima`) | Día | Unidades Est. (Estadístico) | Unidades Est. (Random Forest) | Importe Est. Ganador (`S/`) |
| :--- | :--- | :---: | :---: | :---: |
| `2026-11-27` | Viernes | `157.9` | `163.0` | `S/ 6,448.9` |
| `2026-11-28` | Sábado | `234.5` | `239.0` | `S/ 9,462.5` |
| `2026-11-29` | Domingo | `218.0` | `234.7` | `S/ 8,881.5` |
| `2026-11-30` | Lunes | `70.2` | `93.0` | `S/ 2,776.6` |
| `2026-12-01` | Martes | `80.9` | `106.5` | `S/ 3,198.5` |
| `2026-12-02` | Miércoles | `80.8` | `113.6` | `S/ 3,199.3` |
| `2026-12-03` | Jueves | `77.6` | `124.9` | `S/ 3,134.0` |

### Evidencia Visual — Entorno B: Laboratorio de Machine Learning (`EXPERIMENTAL`)

![Dashboard SmartFast AI - Entorno B Laboratorio de Machine Learning Experimental](./evidencias/smartfast_ai_lab_full.png)

---

## 5. Verificación Técnica, Seguridad y Controles Operativos

| Prueba Ejecutada | Alcance | Resultado Verificado |
| :--- | :--- | :---: |
| Validación estática integral (`npx prisma validate && npx tsc --noEmit && npm run lint && npm run build`) | Esquema Prisma, tipado TS, ESLint y compilación de rutas Next.js | Código `0` (`0` errores TS, `0` errores ESLint, `0` warnings nuevos) |
| Control de acceso HTTP y RBAC (`middleware.ts`, `/api/ai/demanda` y `/api/ai/laboratorio`) | Protección SSR en `/dashboard/smartfast-ai` (`esRutaAdministrativa`) y verificación en `exigirSesion` (`SUPERADMIN`, `ADMINISTRADOR`, `GERENTE`) | `307 -> /login` sin sesión en dashboard; `401` sin sesión en APIs; `403` configurado por rol; `200` para `SUPERADMIN` |
| Validación de parámetros HTTP | Rangos `?dias=7..365` (demanda), `?dias=60..120` y `?referencia=YYYY-MM-DD` (laboratorio) | `400` ante parámetros inválidos (`?dias=2`, `?dias=10`) |
| No regresión de operación en vivo | Autenticación, Cliente QR, Mozo, Cajero/Caja, Cocina, Entregas, Mesas, Pedidos, Productos y Categorías (`27` rutas) | `27/27` en `HTTP 200 OK`; Neon sin modificaciones |

---

## 6. Limitaciones Actuales y Plan de Activación Progresiva en Producción

1. **Insuficiencia histórica actual en Neon:** Con solo `2` pedidos válidos en `2` días calendario y `0` pagos cerrados en Caja, el sistema permanece en **Estado 1 (`RECOPILANDO_DATOS`)** por integridad científica y operativa.
2. **Propiedad matemática observada de Random Forest en series con tendencia:** Como quedó demostrado en el laboratorio experimental, los árboles de regresión pura no extrapolan tendencias monótonas fuera del rango entrenado. La compuerta comparativa protege a producción manteniendo el **Modelo Estadístico Estacional** cuando este exhiba menor error en Prueba Final.
3. **Hoja de ruta de activación automática en el restaurante:**
   - **Etapa 1 (Actual):** Operación diaria con registro completo de comandas y cierres de Caja hasta completar `>= 14` días y `>= 50` pedidos válidos.
   - **Etapa 2:** Habilitación automática del **Modelo Estadístico Estacional** con pronósticos reales de demanda a 7 días y recomendaciones operativas verificadas.
   - **Etapa 3:** Al superar `60` días y `300` pedidos válidos reales, entrenamiento automático de **Random Forest Regressor** sobre datos de Neon con promoción condicionada exclusivamente a vencer en MAE/RMSE/WAPE al baseline estadístico.

---

## 7. Conclusiones

1. **Separación segura entre operación real y experimentación:** SmartFast AI garantiza cero contaminación sobre PostgreSQL/Neon mediante dos entornos explícitamente separados (**Analítica Real** de solo lectura vs. **Laboratorio Experimental** aislado en memoria), protegiendo la continuidad operativa de `Cliente`, `Mozo`, `Cajero`, `Cocina (KDS)` y `Autenticación` con acceso administrativo reforzado tanto en `middleware.ts` (`/dashboard/smartfast-ai`) como en las APIs `/api/ai/*`.
2. **Honestidad científica mediante compuerta de madurez y calidad:** Frente a una base real incipiente (`2` pedidos válidos en `2` días), el motor permanece correctamente en `RECOPILANDO_DATOS` sin emitir pronósticos ficticios (`recomendaciones: []`). Asimismo, en el experimento reproducible de `90` días (`2026-08-29` a `2026-11-26`, fecha ancla `2026-11-27`, `seed = 20261127`), la validación cronológica *walk-forward* demostró que el **Modelo Estadístico Estacional** (`MAE 1.144`, `RMSE 1.818`, `WAPE 13.22 %`) superó a **Random Forest Regressor** (`MAE 1.341`, `RMSE 2.385`, `WAPE 15.51 %`), por lo que la compuerta conserva el modelo estadístico como ganador y evita promocionar un algoritmo más complejo sin mejora objetiva demostrada.
3. **Reproducibilidad y trazabilidad académica verificada:** Al anclar por defecto CLI y API sobre `new Date("2026-11-27T17:00:00-05:00")` con semilla determinista `20261127`, todas las cifras del experimento simulado son reproducibles en futuras ejecuciones con independencia del día calendario, mientras la variación en `tiempoEntrenamientoMs` queda explicada por las condiciones de ejecución de CPU y servidor sin alterar las métricas predictivas.
