-- Base "saúde": unidades, médicos, pacientes, atendimentos — schema e domínio distintos do banco comercial.
create role relatorios_readonly with login password 'readonly_pass';

create table unidades (
  id bigserial primary key,
  codigo text not null unique,
  nome text not null,
  municipio text not null,
  uf char(2) not null,
  tipo text not null,
  leitos integer not null default 0,
  ativo boolean not null default true
);

create table medicos (
  id bigserial primary key,
  crm text not null,
  nome text not null,
  especialidade text not null,
  unidade_id bigint not null references unidades (id)
);

create table pacientes (
  id bigserial primary key,
  cpf_hash text not null,
  nome text not null,
  nascimento date not null,
  sexo char(1) not null check (sexo in ('M', 'F', 'O'))
);

create table atendimentos (
  id bigserial primary key,
  paciente_id bigint not null references pacientes (id),
  medico_id bigint not null references medicos (id),
  unidade_id bigint not null references unidades (id),
  triagem text not null,
  classificacao_risco smallint not null check (classificacao_risco between 1 and 5),
  inicio timestamptz not null,
  fim timestamptz,
  custo numeric(12, 2) not null
);

create index idx_atend_inicio on atendimentos (inicio desc);
create index idx_atend_unidade on atendimentos (unidade_id);
create index idx_atend_paciente on atendimentos (paciente_id);
create index idx_atend_medico on atendimentos (medico_id);
create index idx_atend_risco on atendimentos (classificacao_risco);
create index idx_medicos_unidade on medicos (unidade_id);
create index idx_medicos_especialidade on medicos (especialidade);
create index idx_pacientes_nasc on pacientes (nascimento);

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

grant usage on schema public to relatorios_readonly;
grant select on all tables in schema public to relatorios_readonly;
alter default privileges in schema public grant select on tables to relatorios_readonly;
