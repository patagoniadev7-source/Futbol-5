-- Hora fija (D15, D50): series semanales por período de un mes.
CREATE TABLE series_hora_fija (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo text NOT NULL UNIQUE,
  cancha_id uuid NOT NULL REFERENCES canchas(id),
  dia_semana integer NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  inicio integer NOT NULL CHECK (inicio >= 0 AND inicio < 1440),
  duracion_min integer NOT NULL CHECK (duracion_min > 0),
  nombre text NOT NULL,
  telefono text NOT NULL,
  -- Fechas del período (Regla A). Al aprobar se guardan las omitidas y su motivo (D37, D38).
  fechas date[] NOT NULL,
  omitidas jsonb NOT NULL DEFAULT '[]',
  estado text NOT NULL CHECK (estado IN ('solicitada', 'aprobada', 'rechazada')),
  -- Renovación (D50, RF-13): la serie del período anterior.
  serie_anterior_id uuid REFERENCES series_hora_fija(id),
  creada_en timestamptz NOT NULL
);
CREATE INDEX series_hora_fija_estado ON series_hora_fija (cancha_id, estado);
CREATE INDEX series_hora_fija_telefono ON series_hora_fija (telefono);

ALTER TABLE reservas
  ADD CONSTRAINT reservas_serie_fk FOREIGN KEY (serie_id) REFERENCES series_hora_fija(id);
CREATE INDEX reservas_serie ON reservas (serie_id) WHERE serie_id IS NOT NULL;
