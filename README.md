# AppFinanzas — Gestión Financiera Multi-Negocio y Personal (PWA)

Aplicación web progresiva (PWA) full-stack diseñada para llevar el control financiero diario de múltiples negocios y gastos personales desde dispositivos móviles y escritorio, con cálculo automático de saldos, seguimiento de tarjetas de crédito y análisis asistido por inteligencia artificial.

**Demo en vivo:** [https://app-finanzas-wheat-phi.vercel.app](https://app-finanzas-wheat-phi.vercel.app)

---

## Características principales

* **Gestión Multi-Negocio:** Permite administrar distintos emprendimientos de forma independiente desde un selector rápido, separando sus ventas, costos operativos y márgenes libres.
* **Registro de Movimientos con Fecha Local:** Captura de ventas por producto (cantidad y precio unitario), gastos operativos, gastos personales y traspasos entre cuentas con manejo de zona horaria local.
* **Control de Cuentas y Tarjetas de Crédito:** Seguimiento en tiempo real de efectivo disponible, saldo en débito, deuda total de crédito, compras a Meses Sin Intereses (MSI) y registro de abonos a tarjetas.
* **Calendario Diario y Resumen Anual:** Visualización mensual día por día de ingresos frente a egresos, cálculo automático de ganancia libre, eliminación segura de jornadas completas o gastos individuales y comparativa anual por mes.
* **Asesor Financiero con IA:** Integración con una Edge Function en Supabase que analiza las métricas actuales del negocio activo (ventas, gastos, liquidez y deuda) para generar recomendaciones prácticas.
* **Instalable como App Móvil (PWA):** Configurada con Service Worker (`ngsw-config.json`) e interfaz oscura optimizada para pantallas táctiles.

---

## Arquitectura y Stack Tecnológico

* **Frontend:** Angular 21.0.1 (Standalone Components, Signals, `computed`, `effect` y Route Guards), TypeScript y Bootstrap 5.
* **Backend y Base de Datos:** Supabase (PostgreSQL).
  * **Seguridad (RLS):** Políticas de Row Level Security activas en todas las tablas (`ventas`, `gastos_negocio`, `gastos_casa`, `tarjetas`, `pagos_tarjeta`, `traspasos`, `negocios` y `catalogos`) junto con guardias de ruta en el cliente para proteger las vistas privadas.
  * **Agregación en Base de Datos:** Vistas SQL (`vista_saldos_disponibles`, `vista_calendario_diario`, `vista_resumen_anual`) para calcular balances y métricas sin sobrecargar el cliente.
  * **Serverless:** Supabase Edge Functions (`asesor-ia`) para procesar el análisis financiero con IA.
* **Despliegue:** Vercel con integración continua desde GitHub.

---

## Estructura del Proyecto

```text
app-finanzas/
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── guards/          # Protección de rutas autenticadas (auth-guard)
│   │   │   ├── models/          # Interfaces y modelos de datos
│   │   │   └── services/        # Servicios reactivos (Auth, Supabase, Negocios, Dashboard, Movimientos, Tarjetas, Catálogos)
│   │   ├── features/
│   │   │   ├── dashboard/       # Resumen principal, calendario mensual, vista anual y Asesor IA
│   │   │   ├── movimientos/     # Registro rápido de ventas, gastos operativos, personales y traspasos
│   │   │   ├── tarjetas/        # Administración de tarjetas de crédito, MSI y pagos
│   │   │   ├── catalogos/       # Historial unificado y filtrado de gastos con eliminación
│   │   │   └── login/           # Autenticación de usuarios
│   │   └── shared/
│   │       └── components/
│   │           └── navbar/      # Barra de navegación inferior móvil
│   └── environments/            # Configuración de variables de entorno
├── supabase/
│   └── functions/               # Edge Functions de Supabase (asesor-ia)
└── ngsw-config.json             # Configuración de Service Worker para PWA