BEGIN;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_rol_check;
ALTER TABLE users ADD CONSTRAINT users_rol_check
  CHECK (rol IN ('ADMIN', 'GUARDA', 'INSTRUCTOR', 'ESTUDIANTE'));

ALTER TABLE equipment ADD COLUMN IF NOT EXISTS nombre VARCHAR(100);
ALTER TABLE equipment DROP CONSTRAINT IF EXISTS equipment_tipo_check;
ALTER TABLE equipment ADD CONSTRAINT equipment_tipo_check
  CHECK (tipo IN ('COMPUTADOR', 'MOUSE', 'TECLADO', 'CARGADOR', 'TELEVISOR', 'CONTROL_TV', 'OTRO'));

ALTER TABLE incidents ALTER COLUMN equipment_id DROP NOT NULL;
ALTER TABLE incidents ADD COLUMN IF NOT EXISTS room_id UUID REFERENCES rooms(id) ON DELETE RESTRICT;
ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_prioridad_check;
ALTER TABLE incidents ADD CONSTRAINT incidents_prioridad_check
  CHECK (prioridad IN ('BAJA', 'MEDIA', 'ALTA', 'CRITICA'));
ALTER TABLE incidents DROP CONSTRAINT IF EXISTS incidents_resource_check;
ALTER TABLE incidents ADD CONSTRAINT incidents_resource_check
  CHECK (equipment_id IS NOT NULL OR room_id IS NOT NULL);

COMMIT;
