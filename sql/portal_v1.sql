-- Portal Lojistas v1 (lojistas.indiaostore.com.br) · 26/11/2026
-- Só objetos novos com prefixo portal_. Não altera tabelas nem políticas do CRM.

-- 1. Quem acessa ----------------------------------------------------------
create table if not exists public.portal_equipe (
  email text primary key check (email = lower(email)),
  nome text not null,
  papel text not null check (papel in ('marketing','gestor')),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table if not exists public.portal_acessos (
  email text primary key check (email = lower(email)),
  conta_id uuid not null references public.contas(id) on delete cascade,
  nome_contato text,
  ativo boolean not null default true,
  criado_por text,
  criado_em timestamptz not null default now(),
  ultimo_acesso timestamptz
);
create index if not exists portal_acessos_conta_idx on public.portal_acessos(conta_id);

-- papel no portal: gestor (perfis gestor ou equipe gestor), marketing, vendas (perfis vendas: só acessos e relatório), lojista
create or replace function public.portal_papel()
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select 'gestor' from public.perfis where lower(email::text) = lower(auth.jwt()->>'email') and ativo and papel = 'gestor'),
    (select papel from public.portal_equipe where email = lower(auth.jwt()->>'email') and ativo),
    (select 'vendas' from public.perfis where lower(email::text) = lower(auth.jwt()->>'email') and ativo and papel = 'vendas'),
    (select 'lojista' from public.portal_acessos where email = lower(auth.jwt()->>'email') and ativo)
  )
$$;

create or replace function public.portal_conta()
returns uuid language sql stable security definer set search_path = public as $$
  select conta_id from public.portal_acessos where email = lower(auth.jwt()->>'email') and ativo
$$;

create or replace function public.portal_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.portal_papel() in ('gestor','marketing'), false)
$$;

-- 2. Produtos (vitrine) ---------------------------------------------------
create table if not exists public.portal_produtos (
  sku_base text primary key,
  nome text not null,
  categoria text not null,
  colecao text,
  cores text,
  tamanhos text,
  grade text,
  material text,
  selo text check (selo in ('novidade','mais_pedido')),
  foto text,
  ordem int not null default 100,
  ativo boolean not null default true
);

-- 3. Conteúdos ------------------------------------------------------------
create table if not exists public.portal_conteudos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  tema text not null default 'produto' check (tema in ('campanha','produto','data','shows','outro')),
  legenda text,
  tem_indiao boolean not null default false,
  tem_musica boolean not null default false,
  status text not null default 'rascunho' check (status in ('rascunho','aguardando_aprovo','liberado','expirado','ignorado')),
  kit_semana boolean not null default false,
  publicar_em date,
  expira_em date,
  origem text not null default 'upload' check (origem in ('upload','instagram')),
  ig_permalink text,
  criado_por text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  aprovado_por text,
  aprovado_em timestamptz
);

create table if not exists public.portal_arquivos (
  id uuid primary key default gen_random_uuid(),
  conteudo_id uuid not null references public.portal_conteudos(id) on delete cascade,
  formato text not null check (formato in ('feed_4x5','quadrado_1x1','stories_9x16','reels_9x16','outro')),
  tipo text not null check (tipo in ('imagem','video')),
  path text not null unique,
  nome_original text,
  largura int, altura int, bytes bigint,
  ordem int not null default 0,
  criado_em timestamptz not null default now()
);
create index if not exists portal_arquivos_conteudo_idx on public.portal_arquivos(conteudo_id);

create table if not exists public.portal_conteudo_skus (
  conteudo_id uuid not null references public.portal_conteudos(id) on delete cascade,
  sku_base text not null,
  primary key (conteudo_id, sku_base)
);
create index if not exists portal_conteudo_skus_sku_idx on public.portal_conteudo_skus(sku_base);

create table if not exists public.portal_materiais (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  path text not null unique,
  bytes bigint,
  ordem int not null default 100,
  ativo boolean not null default true,
  criado_por text,
  criado_em timestamptz not null default now()
);

-- 4. O que o lojista comprou (alimentado pelo Tiny) ------------------------
create table if not exists public.portal_compras (
  id bigint generated always as identity primary key,
  conta_id uuid not null references public.contas(id) on delete cascade,
  sku_base text not null,
  sku text not null,
  cor text, tamanho text,
  qtd numeric not null default 0,
  nf text,
  data date,
  origem text not null default 'tiny',
  unique (conta_id, nf, sku)
);
create index if not exists portal_compras_conta_idx on public.portal_compras(conta_id, sku_base);

-- 5. Eventos (downloads, cliques) -----------------------------------------
create table if not exists public.portal_eventos (
  id bigint generated always as identity primary key,
  email text not null,
  conta_id uuid references public.contas(id) on delete set null,
  tipo text not null check (tipo in ('login','download','kit','copiar_legenda','whatsapp','repor','quero')),
  conteudo_id uuid references public.portal_conteudos(id) on delete set null,
  arquivo_id uuid references public.portal_arquivos(id) on delete set null,
  sku_base text,
  criado_em timestamptz not null default now()
);
create index if not exists portal_eventos_conta_idx on public.portal_eventos(conta_id, criado_em desc);
create index if not exists portal_eventos_conteudo_idx on public.portal_eventos(conteudo_id);

-- visível para o lojista: liberado, dentro da janela de datas
create or replace function public.portal_visivel(st text, pub date, exp date)
returns boolean language sql stable set search_path = public as $$
  select st = 'liberado'
     and (pub is null or pub <= (now() at time zone 'America/Sao_Paulo')::date)
     and (exp is null or exp >= (now() at time zone 'America/Sao_Paulo')::date)
$$;

-- 6. Regras de negócio em triggers ----------------------------------------
create or replace function public.portal_conteudos_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if new.status = 'liberado' and (tg_op = 'INSERT' or old.status is distinct from 'liberado') then
    if public.portal_papel() is distinct from 'gestor' then
      raise exception 'Só o gestor (Yuri) libera conteúdo para os lojistas';
    end if;
    new.aprovado_por := auth.jwt()->>'email';
    new.aprovado_em := now();
  end if;
  if new.tem_musica and new.status = 'liberado' and exists (
      select 1 from public.portal_arquivos a where a.conteudo_id = new.id and a.tipo = 'video') then
    raise exception 'Vídeo com música não vai para o lojista: suba a versão sem áudio e desmarque "tem música"';
  end if;
  return new;
end $$;
drop trigger if exists portal_conteudos_guard on public.portal_conteudos;
create trigger portal_conteudos_guard before insert or update on public.portal_conteudos
for each row execute function public.portal_conteudos_guard();

-- repor / quero viram interação no CRM (sinal para o vendedor)
create or replace function public.portal_eventos_crm()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tipo in ('repor','quero') and new.conta_id is not null then
    insert into public.interacoes (conta_id, quando, tipo, canal, evento, texto, por)
    values (new.conta_id, new.criado_em, 'nota', 'Portal lojistas',
            case new.tipo when 'repor' then 'Portal: quer repor' else 'Portal: quer comprar' end,
            'Clicou em "' || case new.tipo when 'repor' then 'Repor este produto' else 'Quero na minha loja' end || '" · ' || coalesce(new.sku_base,'') ,
            new.email);
  end if;
  return new;
end $$;
drop trigger if exists portal_eventos_crm on public.portal_eventos;
create trigger portal_eventos_crm after insert on public.portal_eventos
for each row execute function public.portal_eventos_crm();

-- 7. Boot do app ------------------------------------------------------------
create or replace function public.portal_boot()
returns json language plpgsql security definer set search_path = public as $$
declare p text := public.portal_papel(); c uuid := public.portal_conta(); r json;
begin
  if p is null then return json_build_object('papel', null, 'email', auth.jwt()->>'email'); end if;
  if p = 'lojista' then
    update public.portal_acessos set ultimo_acesso = now() where email = lower(auth.jwt()->>'email');
    if not exists (select 1 from public.portal_eventos where email = lower(auth.jwt()->>'email') and tipo = 'login'
                   and criado_em > now() - interval '12 hours') then
      insert into public.portal_eventos(email, conta_id, tipo) values (lower(auth.jwt()->>'email'), c, 'login');
    end if;
  end if;
  select json_build_object(
    'papel', p,
    'email', auth.jwt()->>'email',
    'conta', (select json_build_object('id', ct.id, 'nome', ct.nome, 'cidade', ct.cidade, 'uf', ct.uf) from public.contas ct where ct.id = c),
    'nome', coalesce((select nome from public.portal_equipe where email = lower(auth.jwt()->>'email')),
                     (select nome from public.perfis where lower(email::text) = lower(auth.jwt()->>'email')),
                     (select nome_contato from public.portal_acessos where email = lower(auth.jwt()->>'email')))
  ) into r;
  return r;
end $$;

-- relatório (equipe e vendas)
create or replace function public.portal_relatorio(dias int default 30)
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if public.portal_papel() not in ('gestor','marketing','vendas') then raise exception 'sem acesso'; end if;
  return json_build_object(
    'lojistas_ativos', (select count(distinct conta_id) from public.portal_eventos where criado_em > now() - make_interval(days => dias) and conta_id is not null),
    'downloads', (select count(*) from public.portal_eventos where tipo in ('download','kit') and criado_em > now() - make_interval(days => dias)),
    'interesses', (select count(*) from public.portal_eventos where tipo in ('repor','quero') and criado_em > now() - make_interval(days => dias)),
    'top', (select coalesce(json_agg(t), '[]'::json) from (
        select c.titulo, count(*) n from public.portal_eventos e join public.portal_conteudos c on c.id = e.conteudo_id
        where e.tipo in ('download','kit') and e.criado_em > now() - make_interval(days => dias)
        group by c.titulo order by n desc limit 5) t),
    'lojistas', (select coalesce(json_agg(t), '[]'::json) from (
        select ct.nome, a.email, a.ultimo_acesso,
          (select count(*) from public.portal_eventos e where e.conta_id = a.conta_id and e.tipo in ('download','kit') and e.criado_em > now() - make_interval(days => dias)) downloads,
          (select count(*) from public.portal_eventos e where e.conta_id = a.conta_id and e.tipo in ('repor','quero') and e.criado_em > now() - make_interval(days => dias)) interesses,
          (select max(v.ultimo_pedido) from public.pos_venda v where v.conta_id = a.conta_id) ultimo_pedido
        from public.portal_acessos a join public.contas ct on ct.id = a.conta_id where a.ativo
        order by a.ultimo_acesso desc nulls last) t)
  );
end $$;

-- clientes do CRM para liberar acesso (gestor e vendas)
create or replace function public.portal_clientes()
returns json language plpgsql stable security definer set search_path = public as $$
begin
  if public.portal_papel() not in ('gestor','vendas') then raise exception 'sem acesso'; end if;
  return (select coalesce(json_agg(t order by t.nome), '[]'::json) from (
    select distinct on (ct.id) ct.id, ct.nome, ct.cidade, ct.uf, ct.email, ct.whatsapp, v.status
    from public.pos_venda v join public.contas ct on ct.id = v.conta_id order by ct.id) t);
end $$;

-- 8. RLS -------------------------------------------------------------------
alter table public.portal_equipe enable row level security;
alter table public.portal_acessos enable row level security;
alter table public.portal_produtos enable row level security;
alter table public.portal_conteudos enable row level security;
alter table public.portal_arquivos enable row level security;
alter table public.portal_conteudo_skus enable row level security;
alter table public.portal_materiais enable row level security;
alter table public.portal_compras enable row level security;
alter table public.portal_eventos enable row level security;

create policy equipe_ler on public.portal_equipe for select to authenticated using ((select public.portal_staff()));
create policy equipe_gestor on public.portal_equipe for all to authenticated using ((select public.portal_papel()) = 'gestor') with check ((select public.portal_papel()) = 'gestor');

create policy acessos_ler on public.portal_acessos for select to authenticated
  using ((select public.portal_papel()) in ('gestor','vendas') or email = lower((select auth.jwt()->>'email')));
create policy acessos_admin on public.portal_acessos for all to authenticated
  using ((select public.portal_papel()) in ('gestor','vendas')) with check ((select public.portal_papel()) in ('gestor','vendas'));

create policy produtos_ler on public.portal_produtos for select to authenticated using ((select public.portal_papel()) is not null);
create policy produtos_staff on public.portal_produtos for all to authenticated using ((select public.portal_staff())) with check ((select public.portal_staff()));

create policy conteudos_ler on public.portal_conteudos for select to authenticated
  using ((select public.portal_staff()) or ((select public.portal_papel()) is not null and public.portal_visivel(status, publicar_em, expira_em)));
create policy conteudos_staff on public.portal_conteudos for all to authenticated using ((select public.portal_staff())) with check ((select public.portal_staff()));

create policy arquivos_ler on public.portal_arquivos for select to authenticated
  using ((select public.portal_staff()) or exists (select 1 from public.portal_conteudos c where c.id = conteudo_id and public.portal_visivel(c.status, c.publicar_em, c.expira_em)));
create policy arquivos_staff on public.portal_arquivos for all to authenticated using ((select public.portal_staff())) with check ((select public.portal_staff()));

create policy skus_ler on public.portal_conteudo_skus for select to authenticated
  using ((select public.portal_staff()) or exists (select 1 from public.portal_conteudos c where c.id = conteudo_id and public.portal_visivel(c.status, c.publicar_em, c.expira_em)));
create policy skus_staff on public.portal_conteudo_skus for all to authenticated using ((select public.portal_staff())) with check ((select public.portal_staff()));

create policy materiais_ler on public.portal_materiais for select to authenticated
  using ((select public.portal_staff()) or ((select public.portal_papel()) is not null and ativo));
create policy materiais_staff on public.portal_materiais for all to authenticated using ((select public.portal_staff())) with check ((select public.portal_staff()));

create policy compras_ler on public.portal_compras for select to authenticated
  using ((select public.portal_papel()) in ('gestor','marketing','vendas') or conta_id = (select public.portal_conta()));
create policy compras_gestor on public.portal_compras for all to authenticated
  using ((select public.portal_papel()) = 'gestor') with check ((select public.portal_papel()) = 'gestor');

create policy eventos_inserir on public.portal_eventos for insert to authenticated
  with check (email = lower((select auth.jwt()->>'email')) and (conta_id is null or conta_id = (select public.portal_conta())) and (select public.portal_papel()) is not null);
create policy eventos_ler on public.portal_eventos for select to authenticated using ((select public.portal_papel()) in ('gestor','marketing','vendas'));

-- 9. Storage ---------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portal', 'portal', false, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','application/pdf'])
on conflict (id) do nothing;

create policy portal_obj_ler on storage.objects for select to authenticated
  using (bucket_id = 'portal' and (select public.portal_papel()) is not null);
create policy portal_obj_inserir on storage.objects for insert to authenticated
  with check (bucket_id = 'portal' and (select public.portal_staff()));
create policy portal_obj_alterar on storage.objects for update to authenticated
  using (bucket_id = 'portal' and (select public.portal_staff()));
create policy portal_obj_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'portal' and (select public.portal_staff()));

grant execute on function public.portal_boot(), public.portal_relatorio(int), public.portal_clientes(),
  public.portal_papel(), public.portal_conta(), public.portal_staff() to authenticated;
revoke execute on function public.portal_boot(), public.portal_relatorio(int), public.portal_clientes() from anon;

-- Ajustes aplicados depois (migrations portal_lojistas_v1_grants, _guard_edicao, _revoke_trigger_fns):
-- grant select, insert, update, delete nas tabelas portal_* para authenticated (eventos: só select e insert); nada para anon.
-- portal_conteudos_guard: edição por não-gestor de conteúdo liberado volta para 'aguardando_aprovo'.
-- revoke execute das funções de trigger para public, anon e authenticated.

-- v1.1 (migration portal_lojistas_v1_1_vender_instagram): coluna portal_produtos.vender; tabela portal_instagram (links de posts para embed);
-- produtos da Coleção 1, bonés antigos e fivelas FIXP001-003 cadastrados (vender=false quando sem estoque).
-- Compras: 237 linhas carregadas em portal_compras a partir dos relatórios "Notas Fiscais por Operação" do Tiny (2025 e jan-out/2026), origem 'tiny-relatorio-nf'.

-- v1.2 (migration portal_lojistas_v1_2_arquivo_cor): portal_arquivos.cor, lida do nome do arquivo (SKU-Cor-NN-vista).

-- v1.3 (migration portal_lojistas_v1_3_prospects): portal_contas_busca(q) para liberar prospects e leads (gestor e vendas);
-- portal_boot devolve conta.cliente (tem pós-venda). App: pixel Meta 1691999068866486 só para lojista logado
-- (PageView, ViewContent, LojistaQuero, LojistaRepor, LojistaDownload; sem dados pessoais).
