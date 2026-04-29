-- Repopula dados de exemplo no Postgres do docker-compose (relatorios_test).
-- Rode após `docker compose up -d`. Idempotente (truncate + insert).

BEGIN;

TRUNCATE pedidos, clientes, vendedores RESTART IDENTITY CASCADE;

INSERT INTO clientes (nome, segmento, ativo, criado_em) VALUES
  ('Aurora Labs', 'SaaS', true, '2025-01-12 10:00:00-03'),
  ('Casa Verde', 'Varejo', true, '2025-02-03 09:30:00-03'),
  ('Norte Energia', 'Industria', true, '2025-03-18 14:10:00-03'),
  ('Studio Prisma', 'Servicos', false, '2025-04-22 16:45:00-03');

INSERT INTO vendedores (nome, regiao) VALUES
  ('Marina Costa', 'Sudeste'),
  ('Rafael Lima', 'Nordeste'),
  ('Bianca Torres', 'Sul');

INSERT INTO pedidos (cliente_id, vendedor_id, status, total, emitido_em) VALUES
  (1, 1, 'pago', 12500.00, '2026-01-15 11:00:00-03'),
  (1, 2, 'pago', 8200.50, '2026-02-10 15:20:00-03'),
  (2, 2, 'aberto', 3100.00, '2026-02-28 09:00:00-03'),
  (3, 3, 'pago', 44200.90, '2026-03-04 13:30:00-03'),
  (3, 1, 'cancelado', 7600.00, '2026-03-22 17:15:00-03'),
  (2, 3, 'pago', 9800.75, '2026-04-08 10:40:00-03'),
  (1, 1, 'aberto', 4200.00, '2026-04-20 08:10:00-03');

COMMIT;
