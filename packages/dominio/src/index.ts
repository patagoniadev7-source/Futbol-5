// Núcleo de reglas de negocio. Sin dependencias de framework, base de datos ni red:
// recibe hechos y la hora actual, y devuelve decisiones. Ver README del paquete.
export * from './comun/tiempo';
export * from './comun/errores';
export * from './comun/codigo';
export * from './clientes/telefono';
export * from './clientes/bloqueo';
export * from './configuracion/tipos';
export * from './configuracion/validacion';
export * from './turnos/grilla';
export * from './reservas/tipos';
export * from './reservas/estados';
export * from './reservas/solicitud';
export * from './reservas/plazos';
export * from './reservas/cancelacion';
export * from './hora-fija/periodo';
export * from './hora-fija/serie';
