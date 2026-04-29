create role relatorios_readonly with login password 'readonly_pass';

create table clientes (
  id bigserial primary key,
  nome text not null,
  segmento text not null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table vendedores (
  id bigserial primary key,
  nome text not null,
  regiao text not null
);

create table pedidos (
  id bigserial primary key,
  cliente_id bigint not null references clientes(id),
  vendedor_id bigint not null references vendedores(id),
  status text not null,
  total numeric(12, 2) not null,
  emitido_em timestamptz not null
);

insert into clientes (nome, segmento, ativo, criado_em) values
  ('Aurora Labs', 'SaaS', true, '2025-01-12 10:00:00-03'),
  ('Casa Verde', 'Varejo', true, '2025-02-03 09:30:00-03'),
  ('Norte Energia', 'Industria', true, '2025-03-18 14:10:00-03'),
  ('Studio Prisma', 'Servicos', false, '2025-04-22 16:45:00-03');

insert into vendedores (nome, regiao) values
  ('Marina Costa', 'Sudeste'),
  ('Rafael Lima', 'Nordeste'),
  ('Bianca Torres', 'Sul');

insert into pedidos (cliente_id, vendedor_id, status, total, emitido_em) values
  (1, 1, 'pago', 12500.00, '2026-01-15 11:00:00-03'),
  (1, 2, 'pago', 8200.50, '2026-02-10 15:20:00-03'),
  (2, 2, 'aberto', 3100.00, '2026-02-28 09:00:00-03'),
  (3, 3, 'pago', 44200.90, '2026-03-04 13:30:00-03'),
  (3, 1, 'cancelado', 7600.00, '2026-03-22 17:15:00-03'),
  (2, 3, 'pago', 9800.75, '2026-04-08 10:40:00-03'),
  (1, 1, 'aberto', 4200.00, '2026-04-20 08:10:00-03');

grant usage on schema public to relatorios_readonly;
grant select on all tables in schema public to relatorios_readonly;
alter default privileges in schema public grant select on tables to relatorios_readonly;
