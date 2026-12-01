CREATE TABLE roles (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name          VARCHAR(100) NOT NULL,
  role_id       INT NOT NULL REFERENCES roles(id)
);

CREATE TABLE order_statuses (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE orders (
  id             SERIAL PRIMARY KEY,
  number         VARCHAR(20) UNIQUE NOT NULL,
  title          VARCHAR(200) NOT NULL,
  object_address VARCHAR(300) NOT NULL,
  status_id      INT NOT NULL REFERENCES order_statuses(id),
  manager_id     INT NOT NULL REFERENCES users(id),
  foreman_id     INT REFERENCES users(id),
  created_at     TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_orders_status  ON orders(status_id);
CREATE INDEX idx_orders_foreman ON orders(foreman_id);

CREATE TABLE order_status_history (
  id         SERIAL PRIMARY KEY,
  order_id   INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status_id  INT NOT NULL REFERENCES order_statuses(id),
  changed_by INT NOT NULL REFERENCES users(id),
  changed_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_history_order ON order_status_history(order_id);

CREATE TABLE comments (
  id         SERIAL PRIMARY KEY,
  order_id   INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id    INT NOT NULL REFERENCES users(id),
  text       TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
