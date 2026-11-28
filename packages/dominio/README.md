# @futbol5/dominio

Núcleo de reglas de negocio del sistema de reservas. No depende de Next.js, de la base de datos
ni de la red: recibe hechos (configuración, reservas que ocupan, hora actual) y devuelve decisiones.
Por eso se prueba de forma exhaustiva y rápida, y la aplicación puede cambiar de framework sin tocarlo.

| Módulo | Responsabilidad | Requisitos |
|---|---|---|
| `comun/tiempo` | Hora de Argentina, fechas, Regla A | RNF-09, D50 |
| `configuracion` | Parámetros del dueño y su validación | RF-26..RF-28 |
| `turnos/grilla` | Franjas del día, cierres, horizonte | D25, D39, D40, D56 |
| `reservas/estados` | Máquina de estados de la reserva | Sección 10 |
| `reservas/solicitud` | Solicitud del cliente y reserva manual | RF-03..RF-09, RF-25 |
| `reservas/plazos` | Motor de plazos, idempotente | RF-40..RF-42, RNF-10 |
| `reservas/cancelacion` | Ventana de cancelación y avisos | RF-10, RF-11, D12 |
| `hora-fija/periodo` | Períodos, renovación, omisión de fechas | D37, D38, D44, D50 |
| `hora-fija/serie` | Solicitud, renovación y reservas semanales de la serie | RF-12, RF-13, RF-34 |
| `clientes` | Teléfonos y bloqueo | RF-36 |

La garantía final contra la doble reserva (RNF-01) la da la base de datos; el dominio valida
antes para dar un mensaje claro.
