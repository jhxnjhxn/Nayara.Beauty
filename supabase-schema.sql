-- ============================================================
-- NAYARA OLIVEIRA BEAUTY — Cole este SQL no Supabase
-- Dashboard → SQL Editor → New Query → Cole tudo → Run
-- ============================================================

create table profissionais (
  id serial primary key,
  nome text not null,
  funcao text not null,
  cor text default '#C084A0',
  emoji text default '💇',
  comissao_pct numeric default 40,
  ativo boolean default true
);

create table servicos (
  id serial primary key,
  nome text not null,
  preco numeric not null,
  duracao_min integer default 60,
  profissional_id integer references profissionais(id),
  ativo boolean default true
);

create table clientes (
  id serial primary key,
  nome text not null,
  telefone text,
  email text,
  observacoes text,
  total_gasto numeric default 0,
  ultima_visita date,
  criado_em timestamp default now()
);

create table agendamentos (
  id serial primary key,
  cliente_nome text not null,
  servico text not null,
  profissional_id integer references profissionais(id),
  data_hora text not null,
  status text default 'pendente',
  valor numeric default 0,
  criado_em timestamp default now()
);

create table financeiro (
  id serial primary key,
  tipo text not null,
  descricao text not null,
  valor numeric not null,
  profissional text default '—',
  data text not null,
  criado_em timestamp default now()
);

create table estoque (
  id serial primary key,
  nome text not null,
  categoria text,
  quantidade integer default 0,
  minimo integer default 1,
  unidade text default 'unid.',
  atualizado_em timestamp default now()
);

-- ─── Dados iniciais ──────────────────────────────────────────

insert into profissionais (nome, funcao, cor, emoji) values
  ('Nayara', 'Cabeleireira', '#C084A0', '💇'),
  ('Nail Designer', 'Nail Designer', '#A78BCA', '💅'),
  ('Lash Designer', 'Lash Designer', '#7BAFD4', '👁️');

insert into servicos (nome, preco, duracao_min, profissional_id) values
  ('Corte', 80, 60, 1), ('Tintura', 180, 120, 1), ('Luzes', 220, 150, 1),
  ('Hidratação', 90, 60, 1), ('Escova', 60, 45, 1),
  ('Manicure', 45, 45, 2), ('Pedicure', 50, 50, 2), ('Gel', 90, 60, 2),
  ('Fibra de vidro', 120, 90, 2), ('Unhas decoradas', 70, 60, 2),
  ('Extensão de cílios', 180, 120, 3), ('Design de sobrancelha', 40, 30, 3),
  ('Henna', 55, 30, 3), ('Laminação', 130, 90, 3);

insert into clientes (nome, telefone, total_gasto, ultima_visita) values
  ('Ana Paula', '(21) 99999-1111', 320, '2026-06-12'),
  ('Carla Souza', '(21) 99999-2222', 180, '2026-06-10'),
  ('Fernanda Lima', '(21) 99999-3333', 540, '2026-06-05'),
  ('Juliana Reis', '(21) 99999-4444', 440, '2026-06-14');

insert into agendamentos (cliente_nome, servico, profissional_id, data_hora, status, valor) values
  ('Ana Paula', 'Corte', 1, '2026-06-17 09:00', 'confirmado', 80),
  ('Carla Souza', 'Manicure', 2, '2026-06-17 10:00', 'confirmado', 45),
  ('Fernanda Lima', 'Extensão de cílios', 3, '2026-06-17 11:00', 'pendente', 180),
  ('Juliana Reis', 'Luzes', 1, '2026-06-17 13:00', 'confirmado', 220),
  ('Patricia Mendes', 'Gel', 2, '2026-06-17 14:00', 'pendente', 90);

insert into financeiro (tipo, descricao, valor, profissional, data) values
  ('entrada', 'Corte – Ana Paula', 80, 'Nayara', '16/06'),
  ('entrada', 'Manicure – Carla', 45, 'Nail Designer', '16/06'),
  ('saida', 'Compra de tintas', 120, '—', '15/06'),
  ('entrada', 'Luzes – Juliana', 220, 'Nayara', '14/06'),
  ('saida', 'Cola e acessórios lash', 85, '—', '13/06');

insert into estoque (nome, categoria, quantidade, minimo, unidade) values
  ('Tinta louro 7.1', 'Coloração', 3, 5, 'unid.'),
  ('Máscara de hidratação', 'Tratamento', 8, 3, 'unid.'),
  ('Acetona', 'Nail', 2, 4, 'frascos'),
  ('Cola para cílios', 'Lash', 6, 2, 'unid.'),
  ('Esmalte gel', 'Nail', 15, 5, 'unid.');

-- ─── Liberar acesso público (RLS) ────────────────────────────
alter table profissionais enable row level security;
alter table servicos enable row level security;
alter table clientes enable row level security;
alter table agendamentos enable row level security;
alter table financeiro enable row level security;
alter table estoque enable row level security;

create policy "acesso publico" on profissionais for all using (true) with check (true);
create policy "acesso publico" on servicos for all using (true) with check (true);
create policy "acesso publico" on clientes for all using (true) with check (true);
create policy "acesso publico" on agendamentos for all using (true) with check (true);
create policy "acesso publico" on financeiro for all using (true) with check (true);
create policy "acesso publico" on estoque for all using (true) with check (true);
