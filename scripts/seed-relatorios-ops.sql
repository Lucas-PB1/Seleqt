-- Repopula relatorios_ops (saúde — mesmo volume que docker/postgres/init-ops/001-relatorios-ops.sql).
-- Rode: `pnpm db:populate` (repõe os dois) ou só este ficheiro com `postgres_ops` no ar.

-- Evita conflito com outras sessões (ex.: app em dev) durante TRUNCATE / inserts grandes.
select pg_terminate_backend(pid)
from pg_stat_activity
where datname = current_database()
  and pid <> pg_backend_pid();

set max_parallel_workers_per_gather = 0;
set parallel_leader_participation = off;

begin;

truncate atendimentos, pacientes, medicos, unidades restart identity cascade;

insert into unidades (codigo, nome, municipio, uf, tipo, leitos, ativo)
select
  'U-' || lpad(g::text, 4, '0'),
  'Unidade ' || g || ' — Rede Relatórios',
  (array['São Paulo', 'Recife', 'Belo Horizonte', 'Manaus', 'Curitiba', 'Salvador'])[1 + (g % 6)],
  (array['SP', 'PE', 'MG', 'AM', 'PR', 'BA'])[1 + (g % 6)],
  (array['hospital', 'upa', 'clinica', 'maternidade'])[1 + (g % 4)],
  20 + (g % 180),
  (g % 41 <> 0)
from generate_series(1, 220) as g;

insert into medicos (crm, nome, especialidade, unidade_id)
select
  'CRM-' || lpad(g::text, 6, '0'),
  'Dr(a). ' || 'Profissional ' || lpad(g::text, 5, '0'),
  (array[
    'Cardiologia',
    'Pediatria',
    'Clinica Geral',
    'Ortopedia',
    'Neurologia',
    'Psiquiatria',
    'Emergencia'
  ])[1 + (g % 7)],
  1 + ((g - 1) % 220)
from generate_series(1, 4200) as g;

insert into pacientes (cpf_hash, nome, nascimento, sexo)
select
  md5('paciente-synth-' || g::text),
  'Paciente ' || lpad(g::text, 7, '0'),
  (date '1955-01-01' + (((g * 11) % 24000) * interval '1 day')),
  (array['M', 'F', 'O'])[1 + (g % 3)]
from generate_series(1, 48000) as g;

insert into atendimentos (
  paciente_id,
  medico_id,
  unidade_id,
  triagem,
  classificacao_risco,
  inicio,
  fim,
  custo
)
select
  1 + ((g - 1) % 48000),
  m.id,
  m.unidade_id,
  (array[
    'dor toracica',
    'febre',
    'trauma leve',
    'check-up',
    'dispneia',
    'cefaleia',
    'gestante'
  ])[1 + (g % 7)],
  1 + (g % 5),
  slot.inicio,
  slot.inicio + ((20 + random() * 480)::text || ' minutes')::interval,
  round((random() * 28000 + 120)::numeric, 2)
from generate_series(1, 280000) as g
inner join medicos m on m.id = 1 + ((g - 1) % 4200)
cross join lateral (
  select
    (
      timestamp with time zone '2018-05-01 06:00:00-03'
      + (g * interval '53 minutes')
      + make_interval(secs => (random() * 7200)::double precision)
    ) as inicio
) as slot;

commit;
