INSERT INTO roles (name) VALUES ('admin'), ('manager'), ('foreman');

INSERT INTO order_statuses (name) VALUES
  ('Новый'), ('В работе'), ('Ожидает материалы'), ('Завершён');

INSERT INTO users (email, password_hash, name, role_id) VALUES
  ('admin@test.ru',   '$2a$10$RD7qxtgaCjIbvdchwzkPeOfyNltdQ5VSzjQfvQEc02cgMDvUXq4Zm', 'Администратор', 1),
  ('manager@test.ru', '$2a$10$RD7qxtgaCjIbvdchwzkPeOfyNltdQ5VSzjQfvQEc02cgMDvUXq4Zm', 'Менеджер',      2),
  ('foreman@test.ru', '$2a$10$RD7qxtgaCjIbvdchwzkPeOfyNltdQ5VSzjQfvQEc02cgMDvUXq4Zm', 'Прораб Иванов', 3);

INSERT INTO orders (number, title, object_address, status_id, manager_id, foreman_id) VALUES
  ('ORD-001', 'Монтаж перекрытий', 'ул. Ленина, 10', 2, 2, 3),
  ('ORD-002', 'Отделка фасада',    'пр. Мира, 5',    1, 2, 3);
