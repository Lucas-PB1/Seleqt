-- Repopula relatorios_test (mesmo volume que docker/postgres/init/001-relatorios-test.sql).
-- Rode: `pnpm db:populate` (repõe os dois) ou só este ficheiro com `postgres` no ar.

select pg_terminate_backend(pid)
from pg_stat_activity
where datname = current_database()
  and pid <> pg_backend_pid();

set max_parallel_workers_per_gather = 0;

begin;

truncate pedidos, clientes, vendedores restart identity cascade;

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

commit;
