// Tablas de la tienda y la academia. Se crean solas la primera vez (idempotente).
// Montos siempre en centavos (enteros).
'use strict';
const SQL = `
CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by text
);

CREATE TABLE IF NOT EXISTS products (
  id text PRIMARY KEY,
  categoria text NOT NULL,
  nombre text NOT NULL,
  name_en text,
  descr text,
  descr_en text,
  precio_cents integer NOT NULL CHECK (precio_cents >= 0),
  alumna_cents integer CHECK (alumna_cents >= 0),
  curso text,
  curso_en text,
  variantes jsonb NOT NULL DEFAULT '[]',
  encargo boolean NOT NULL DEFAULT false,
  foto text NOT NULL DEFAULT '',
  disponible boolean NOT NULL DEFAULT true,
  activo boolean NOT NULL DEFAULT true,
  orden integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Fotos de productos (WebP cuadrada, ~800 px) guardadas en la base: sin servicios extra
CREATE TABLE IF NOT EXISTS product_photos (
  product_id text PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  data bytea NOT NULL,
  mime text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Existencias por producto y variante ('' = sin variante).
-- track = false: no se lleva control (no se inventan cantidades); true: se controla stock.
CREATE TABLE IF NOT EXISTS inventory (
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant text NOT NULL DEFAULT '',
  track boolean NOT NULL DEFAULT false,
  stock integer NOT NULL DEFAULT 0,
  reserved integer NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  low_threshold integer NOT NULL DEFAULT 2,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, variant)
);

CREATE TABLE IF NOT EXISTS inventory_moves (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  product_id text NOT NULL,
  variant text NOT NULL DEFAULT '',
  delta integer NOT NULL,
  reason text NOT NULL,
  order_id bigint,
  actor text
);

CREATE TABLE IF NOT EXISTS customers (
  id bigserial PRIMARY KEY,
  email text UNIQUE,
  nombre text,
  telefono text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id bigserial PRIMARY KEY,
  email text NOT NULL UNIQUE,
  nombre text NOT NULL,
  curso text,
  code text NOT NULL UNIQUE,
  activo boolean NOT NULL DEFAULT true,
  descuento_pct integer NOT NULL DEFAULT 10 CHECK (descuento_pct BETWEEN 0 AND 50),
  precios_kits boolean NOT NULL DEFAULT true,
  notas text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Verificación por correo (código de 6 dígitos) y sesiones de beneficio verificadas
CREATE TABLE IF NOT EXISTS student_otps (
  id bigserial PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  used boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS student_tokens (
  token_hash text PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Pedidos de la tienda (en línea, WhatsApp o presenciales)
CREATE TABLE IF NOT EXISTS orders (
  id bigserial PRIMARY KEY,
  number text UNIQUE,
  source text NOT NULL DEFAULT 'online',          -- online | whatsapp | presencial
  status text NOT NULL DEFAULT 'pending_payment', -- pending_payment | processing_payment | paid | preparing | ready | out_for_delivery | delivered | expired | payment_failed | cancelled | refunded | review
  attempt_id text UNIQUE,                         -- evita sesiones duplicadas por doble clic
  stripe_session_id text UNIQUE,
  stripe_payment_intent text,
  customer_id bigint REFERENCES customers(id),
  student_id bigint REFERENCES students(id),
  email text,
  nombre text,
  telefono text,
  modo text NOT NULL DEFAULT 'recoger',           -- recoger | entrega
  zip text,
  address jsonb,
  subtotal_cents integer NOT NULL DEFAULT 0,      -- después de descuentos, antes de impuestos
  discount_cents integer NOT NULL DEFAULT 0,
  delivery_cents integer NOT NULL DEFAULT 0,
  tax_cents integer NOT NULL DEFAULT 0,
  total_cents integer NOT NULL DEFAULT 0,
  payment_method text,                            -- stripe | efectivo | tarjeta | zelle | otro
  lang text NOT NULL DEFAULT 'es',
  notes text,
  review_reason text,
  inventory_state text NOT NULL DEFAULT 'none',   -- none | reserved | committed | released
  emails_sent jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status);

CREATE TABLE IF NOT EXISTS order_items (
  id bigserial PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  variant text NOT NULL DEFAULT '',
  nombre text NOT NULL,
  qty integer NOT NULL CHECK (qty > 0),
  regular_cents integer NOT NULL,
  unit_cents integer NOT NULL,
  rule text                                       -- null | alumna_10 | alumna_kit
);

-- Pagos (tienda y academia) para el historial
CREATE TABLE IF NOT EXISTS payments (
  id bigserial PRIMARY KEY,
  order_id bigint REFERENCES orders(id),
  enrollment_id bigint,
  kind text NOT NULL,                              -- tienda | deposito | saldo | completo | reembolso
  amount_cents integer NOT NULL,
  method text NOT NULL,                            -- stripe | efectivo | tarjeta | zelle | otro
  stripe_ref text UNIQUE,
  note text,
  actor text,
  at timestamptz NOT NULL DEFAULT now()
);

-- Eventos de Stripe ya procesados (no se procesa dos veces el mismo)
CREATE TABLE IF NOT EXISTS stripe_events (
  id text PRIMARY KEY,
  type text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  error text
);

-- Historial de cambios del panel
CREATE TABLE IF NOT EXISTS audit_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor text NOT NULL,
  action text NOT NULL,
  entity text,
  entity_id text,
  data jsonb
);
CREATE INDEX IF NOT EXISTS audit_at_idx ON audit_log (at DESC);

-- Panel: usuarias/os y sesiones
CREATE TABLE IF NOT EXISTS admin_users (
  id bigserial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  nombre text NOT NULL,
  pass_hash text,
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Límite de intentos (inicio de sesión, códigos de alumna)
CREATE TABLE IF NOT EXISTS rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL,
  window_start timestamptz NOT NULL
);

-- Correos enviados
CREATE TABLE IF NOT EXISTS email_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL,
  ref text,
  to_addr text NOT NULL,
  status text NOT NULL,
  error text,
  UNIQUE (kind, ref, to_addr)
);

-- Academia
CREATE TABLE IF NOT EXISTS courses (
  id text PRIMARY KEY,
  nombre text NOT NULL,
  name_en text,
  precio_cents integer NOT NULL,
  deposito_cents integer,                          -- null = sin depósito
  url text,
  activo boolean NOT NULL DEFAULT true,
  orden integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS course_sessions (
  id bigserial PRIMARY KEY,
  course_id text NOT NULL REFERENCES courses(id),
  nombre text NOT NULL,                            -- p. ej. "Grupo 1"
  fechas text NOT NULL,                            -- texto que ve la alumna
  fechas_en text,
  horario text,
  horario_en text,
  inicio date,
  capacidad integer NOT NULL CHECK (capacidad >= 0),
  activo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS enrollments (
  id bigserial PRIMARY KEY,
  number text UNIQUE,
  session_id bigint NOT NULL REFERENCES course_sessions(id),
  course_id text NOT NULL REFERENCES courses(id),
  nombre text NOT NULL,
  email text NOT NULL,
  telefono text,
  status text NOT NULL DEFAULT 'pending_payment',  -- pending_payment | reserved | paid | expired | cancelled | refunded
  plan text NOT NULL,                              -- deposito | completo
  precio_cents integer NOT NULL,
  pagado_cents integer NOT NULL DEFAULT 0,
  attempt_id text UNIQUE,
  stripe_session_id text UNIQUE,
  expires_at timestamptz,
  lang text NOT NULL DEFAULT 'es',
  notes text,
  emails_sent jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS enroll_session_idx ON enrollments (session_id, status);
-- Etapa 4 (academia): columnas nuevas, sin tocar datos existentes
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'online';     -- online | presencial | whatsapp
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS stripe_payment_intent text;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS politica_hash text;                        -- política aceptada antes de pagar
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS politica_at timestamptz;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS review_reason text;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS student_id bigint;
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;
CREATE INDEX IF NOT EXISTS enroll_email_idx ON enrollments (lower(email));
ALTER TABLE course_sessions ADD COLUMN IF NOT EXISTS notas text;
ALTER TABLE course_sessions ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
-- Links de pago del saldo (Stripe Checkout, válidos hasta 24 h)
CREATE TABLE IF NOT EXISTS enrollment_links (
  id bigserial PRIMARY KEY,
  enrollment_id bigint NOT NULL REFERENCES enrollments(id),
  stripe_session_id text UNIQUE,
  url text,
  amount_cents integer NOT NULL,
  status text NOT NULL DEFAULT 'open',              -- open | paid | expired | cancelled
  actor text,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payments_enroll_idx ON payments (enrollment_id);
-- Etapa 5 (catálogo): costo, SKU, código de barras, galería y fotos por variante. Solo agrega; no borra datos.
ALTER TABLE products ADD COLUMN IF NOT EXISTS costo_cents integer CHECK (costo_cents >= 0);   -- privado: nunca sale en /api/tienda
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS barcode text;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS costo_cents integer CHECK (costo_cents >= 0);  -- null = usa el costo del producto
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS sku text;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS barcode text;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS costo_cents integer;                          -- costo al momento de la venta (reportes)
CREATE TABLE IF NOT EXISTS product_images (
  id bigserial PRIMARY KEY,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant text,                                     -- null = foto general; texto = foto de esa variante
  data bytea NOT NULL,                              -- WebP hasta 1200 px
  thumb bytea,                                      -- WebP 400 px para listados
  mime text NOT NULL,
  bytes integer NOT NULL DEFAULT 0,
  orden integer NOT NULL DEFAULT 0,                 -- la primera (orden más bajo) es la principal
  actor text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_images_idx ON product_images (product_id, orden, id);
CREATE INDEX IF NOT EXISTS course_sessions_course_idx ON course_sessions (course_id);
ALTER TABLE course_sessions ADD COLUMN IF NOT EXISTS nombre_en text;
-- Origen de la foto (p. ej. importación del catálogo oficial) para no importarla dos veces
ALTER TABLE product_images ADD COLUMN IF NOT EXISTS source text;
-- Fotos de la versión anterior (una por producto) pasan a la galería, una sola vez
WITH old AS (DELETE FROM product_photos RETURNING product_id, data, mime),
moved AS (
  INSERT INTO product_images (product_id, data, mime, bytes, orden, actor)
  SELECT product_id, data, mime, length(data), 0, 'migración' FROM old RETURNING id, product_id
)
UPDATE products p SET foto = '/api/tienda?img=' || m.id FROM moved m WHERE p.id = m.product_id;
`;
module.exports = { SQL };
