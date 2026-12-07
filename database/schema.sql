CREATE TABLE IF NOT EXISTS users (
  user_id BIGSERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  mobile_number VARCHAR(24) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  address TEXT,
  mobile_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS products (
  product_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  product_name VARCHAR(180) NOT NULL,
  category VARCHAR(80) NOT NULL,
  brand VARCHAR(120),
  external_id VARCHAR(120),
  manufacturing_date DATE,
  expiry_date DATE NOT NULL,
  purchase_date DATE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  description TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS products_user_expiry_idx ON products(user_id, expiry_date);
CREATE TABLE IF NOT EXISTS notification_settings (
  setting_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
  sms_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reminder_enabled BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS notifications (
  notification_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  product_id BIGINT REFERENCES products(product_id) ON DELETE SET NULL,
  mobile_number VARCHAR(24) NOT NULL,
  notification_message TEXT NOT NULL,
  notification_type VARCHAR(20) NOT NULL,
  notification_date DATE NOT NULL DEFAULT CURRENT_DATE,
  delivery_status VARCHAR(20) NOT NULL DEFAULT 'queued',
  provider_message_id VARCHAR(120),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(product_id, notification_date, notification_type)
);
CREATE INDEX IF NOT EXISTS notifications_user_created_idx ON notifications(user_id, created_at DESC);
CREATE TABLE IF NOT EXISTS verification_codes (
  code_id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
