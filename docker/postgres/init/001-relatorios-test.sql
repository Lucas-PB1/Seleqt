-- Base "comercial": clientes, vendedores, pedidos — volume alto para stress / relatórios.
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
  cliente_id bigint not null references clientes (id),
  vendedor_id bigint not null references vendedores (id),
  status text not null,
  total numeric(12, 2) not null,
  emitido_em timestamptz not null
);

create index idx_pedidos_emitido_em on pedidos (emitido_em desc);
create index idx_pedidos_cliente_id on pedidos (cliente_id);
create index idx_pedidos_vendedor_id on pedidos (vendedor_id);
create index idx_pedidos_status on pedidos (status);
create index idx_clientes_segmento on clientes (segmento);
create index idx_vendedores_regiao on vendedores (regiao);

insert into clientes (nome, segmento, ativo, criado_em)
select
  'Cliente ' || lpad(g::text, 6, '0'),
  (array['SaaS', 'Varejo', 'Industria', 'Servicos', 'Educacao', 'Agro', 'Gov'])[1 + (g % 7)],
  (g % 29 <> 0),
  (timestamp with time zone '2018-01-01 08:00:00-03' + (g * interval '11 hours'))
from generate_series(1, 12000) as g;

insert into vendedores (nome, regiao)
select
  'Vendedor ' || lpad(g::text, 4, '0'),
  (array['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'])[1 + (g % 5)]
from generate_series(1, 400) as g;

insert into pedidos (cliente_id, vendedor_id, status, total, emitido_em)
select
  1 + ((g - 1) % 12000),
  1 + ((g - 1) % 400),
  (array['pago', 'aberto', 'cancelado', 'devolvido', 'pendente'])[1 + (g % 5)],
  round((random() * 95000 + 25)::numeric, 2),
  (
    timestamp with time zone '2020-03-01 07:00:00-03'
    + make_interval(secs => (g % 86400)::double precision)
    + (g * interval '95 minutes')
    + (random() * 900) * interval '1 day'
  )
from generate_series(1, 95000) as g;

grant usage on schema public to relatorios_readonly;
grant select on all tables in schema public to relatorios_readonly;
alter default privileges in schema public grant select on tables to relatorios_readonly;
