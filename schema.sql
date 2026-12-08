-- PostgreSQL table for CloudOrder. Created automatically when the app starts.
CREATE TABLE IF NOT EXISTS orders (
  id          SERIAL PRIMARY KEY,
  customer    VARCHAR(100) NOT NULL,
  item        VARCHAR(100) NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  status      VARCHAR(20) NOT NULL DEFAULT 'New',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
