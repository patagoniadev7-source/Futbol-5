-- Esquema inicial. Las restricciones críticas viven en la base de datos, no solo en el código.

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE canchas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre text NOT NULL,
  telefono_dueno text NOT NULL DEFAULT '',
  config jsonb NOT NULL,
  creada_en timestamptz NOT NULL DEFAULT now()
);

-- D33, D48: separados de la configuración general; su cambio exige reautenticación.
CREATE TABLE datos_bancarios (
  cancha_id uuid PRIMARY KEY REFERENCES canchas(id) ON DELETE CASCADE,
  alias text NOT NULL,
  cbu text NOT NULL,
  banco text NOT NULL,
  titular text NOT NULL,
  actualizado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE reservas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE,
  cancha_id uuid NOT NULL REFERENCES canchas(id),
  fecha date NOT NULL,
  inicio integer NOT NULL CHECK (inicio >= 0 AND inicio < 1440),
  duracion_min integer NOT NULL CHECK (duracion_min > 0),
  nombre text NOT NULL,
  telefono text NOT NULL,
  medio text NOT NULL CHECK (medio IN ('transferencia', 'efectivo')),
  monto text NOT NULL CHECK (monto IN ('sena', 'total', 'completo_al_llegar')),
  ultimo_momento boolean NOT NULL,
  origen text NOT NULL CHECK (origen IN ('cliente', 'dueno')),
  estado text NOT NULL CHECK (estado IN (
    'pendiente', 'confirmada', 'liberada', 'rechazada',
    'cancelada_cliente_a_tiempo', 'cancelada_cliente_tardia', 'cancelada_dueno', 'completada'
  )),
  creada_en timestamptz NOT NULL,
  vence_en timestamptz,
  reglas jsonb NOT NULL,
  serie_id uuid,
  dispositivo_id text,
  aviso jsonb,
  -- Intervalo en hora local de la cancha. Se calcula en la base para que no pueda desincronizarse.
  periodo tsrange GENERATED ALWAYS AS (
    tsrange(fecha + make_interval(mins => inicio), fecha + make_interval(mins => inicio + duracion_min))
  ) STORED,
  -- RNF-01: imposible tener dos reservas que ocupan horario y se superponen en la misma cancha,
  -- aunque lleguen en paralelo. Los estados deben coincidir con ESTADOS_QUE_OCUPAN del dominio.
  CONSTRAINT reservas_sin_superposicion EXCLUDE USING gist (cancha_id WITH =, periodo WITH &&)
    WHERE (estado IN ('pendiente', 'confirmada', 'completada'))
);

CREATE INDEX reservas_cancha_fecha ON reservas (cancha_id, fecha);
CREATE INDEX reservas_pendientes ON reservas (vence_en) WHERE estado = 'pendiente';
CREATE INDEX reservas_telefono ON reservas (telefono);

CREATE TABLE eventos_reserva (
  id bigserial PRIMARY KEY,
  reserva_id uuid NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
  en timestamptz NOT NULL,
  texto text NOT NULL
);
CREATE INDEX eventos_reserva_reserva ON eventos_reserva (reserva_id);

-- RF-36
CREATE TABLE telefonos_bloqueados (
  clave text PRIMARY KEY, -- últimos 10 dígitos, ver claveTelefono()
  telefono text NOT NULL,
  motivo text NOT NULL,
  en timestamptz NOT NULL
);

-- RNF-06
CREATE TABLE auditoria (
  id bigserial PRIMARY KEY,
  en timestamptz NOT NULL,
  accion text NOT NULL,
  sensible boolean NOT NULL DEFAULT false
);
CREATE INDEX auditoria_en ON auditoria (en DESC);

-- D5, D30: un único dueño.
CREATE TABLE duenos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario text NOT NULL UNIQUE,
  hash_contrasena text NOT NULL,
  unico boolean NOT NULL DEFAULT true UNIQUE CHECK (unico),
  creado_en timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sesiones (
  hash_token text PRIMARY KEY, -- nunca se guarda el token en claro
  dueno_id uuid NOT NULL REFERENCES duenos(id) ON DELETE CASCADE,
  creada_en timestamptz NOT NULL,
  expira_en timestamptz NOT NULL
);

-- RNF-04: protección contra fuerza bruta.
CREATE TABLE intentos_ingreso (
  id bigserial PRIMARY KEY,
  clave text NOT NULL,
  en timestamptz NOT NULL
);
CREATE INDEX intentos_ingreso_clave ON intentos_ingreso (clave, en);
