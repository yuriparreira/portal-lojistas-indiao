-- Portal Lojistas v1.4 · 26/11/2026 · Comercial (aplicado como migração portal_lojistas_v1_4)
-- 1. Instagram em grade: capa, tags de produto (SKU pai) e conteúdo ligado por post.
-- 2. Convite de lojista sem conta no CRM: o acesso guarda os dados da loja e é ligado sozinho
--    à conta quando ela aparece (CRM, carga do Tiny ou rotina diária), pelo CNPJ ou pelo e-mail.
--    Se o convidado tocar em "Quero"/"Repor" antes disso, a conta é criada no CRM (origem "Portal Lojistas (convite)").

-- 1. Instagram
alter table public.portal_instagram
  add column if not exists capa text,                       -- 'img/instagram/<código>.jpg' (no site) ou caminho no bucket portal
  add column if not exists skus text[] not null default '{}',
  add column if not exists conteudo_id uuid references public.portal_conteudos(id) on delete set null,
  add column if not exists publicado_em date,
  add column if not exists legenda text,
  add column if not exists tipo text;                       -- foto, reel, carrossel

-- 2. Acessos sem conta
alter table public.portal_acessos alter column conta_id drop not null;
alter table public.portal_acessos
  add column if not exists loja_nome text,
  add column if not exists cnpj text,
  add column if not exists cidade text,
  add column if not exists uf text,
  add column if not exists whatsapp text;
alter table public.portal_acessos drop constraint if exists portal_acessos_conta_id_fkey;
alter table public.portal_acessos add constraint portal_acessos_conta_id_fkey foreign key (conta_id) references public.contas(id) on delete set null;

create or replace function public.portal_achar_conta(p_cnpj text, p_email text)
returns uuid language sql stable security definer set search_path = public as $$
  with d as (select regexp_replace(coalesce(p_cnpj,''), '\D', '', 'g') doc, lower(coalesce(p_email,'')) em)
  select c.id from public.contas c, d
  where (length(d.doc) >= 11 and d.doc !~ '^0+$' and regexp_replace(coalesce(c.cnpj,''), '\D', '', 'g') = d.doc)
     or (d.em <> '' and lower(coalesce(c.email,'')) = d.em)
  order by (length(d.doc) >= 11 and regexp_replace(coalesce(c.cnpj,''), '\D', '', 'g') = d.doc) desc,
           exists (select 1 from public.pos_venda v where v.conta_id = c.id) desc, c.criado_em
  limit 1
$$;
revoke execute on function public.portal_achar_conta(text, text) from public, anon, authenticated;

-- acesso novo ou alterado sem conta: tenta achar a conta na hora
create or replace function public.portal_acessos_vincular()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.conta_id is null then new.conta_id := public.portal_achar_conta(new.cnpj, new.email); end if;
  return new;
end $$;
drop trigger if exists portal_acessos_vincular on public.portal_acessos;
create trigger portal_acessos_vincular before insert or update of conta_id, cnpj, email on public.portal_acessos
  for each row execute function public.portal_acessos_vincular();

-- conta nova ou com CNPJ/e-mail atualizado (CRM, Tiny): liga os acessos que estavam esperando
create or replace function public.contas_vincular_portal()
returns trigger language plpgsql security definer set search_path = public as $$
declare doc text := regexp_replace(coalesce(new.cnpj,''), '\D', '', 'g');
begin
  update public.portal_acessos a set conta_id = new.id
  where a.conta_id is null
    and ((length(doc) >= 11 and doc !~ '^0+$' and regexp_replace(coalesce(a.cnpj,''), '\D', '', 'g') = doc)
         or (coalesce(new.email,'') <> '' and a.email = lower(new.email)));
  return null;
end $$;
drop trigger if exists contas_vincular_portal on public.contas;
create trigger contas_vincular_portal after insert or update of cnpj, email on public.contas
  for each row execute function public.contas_vincular_portal();
revoke execute on function public.contas_vincular_portal() from public, anon, authenticated;
revoke execute on function public.portal_acessos_vincular() from public, anon, authenticated;

-- "Quero"/"Repor" de convidado sem conta: cria a conta no CRM e registra a interação
create or replace function public.portal_eventos_crm()
returns trigger language plpgsql security definer set search_path = public as $$
declare a record; cid uuid := new.conta_id;
begin
  -- a linha do evento não muda (a regra de inserção confere conta_id com o acesso); só a interação usa a conta criada
  if cid is null and new.tipo in ('repor','quero') then
    select * into a from public.portal_acessos where email = new.email;
    cid := a.conta_id;
    if cid is null and a.email is not null then
      insert into public.contas (nome, cnpj, cidade, uf, email, whatsapp, origem, criado_por)
      values (coalesce(nullif(a.loja_nome,''), nullif(a.nome_contato,''), a.email), nullif(a.cnpj,''), a.cidade, a.uf, a.email, a.whatsapp,
              'Portal Lojistas (convite)', 'portal')
      returning id into cid;
      update public.portal_acessos set conta_id = cid where email = a.email and conta_id is null;
    end if;
  end if;
  if new.tipo in ('repor','quero') and cid is not null then
    insert into public.interacoes (conta_id, quando, tipo, canal, evento, texto, por)
    values (cid, coalesce(new.criado_em, now()), 'nota', 'Portal lojistas',
            case new.tipo when 'repor' then 'Portal: quer repor' else 'Portal: quer comprar' end,
            'Clicou em "' || case new.tipo when 'repor' then 'Repor este produto' else 'Quero na minha loja' end || '" · ' || coalesce(new.sku_base,''),
            new.email);
  end if;
  return new;
end $$;
drop trigger if exists portal_eventos_crm on public.portal_eventos;
create trigger portal_eventos_crm before insert on public.portal_eventos
  for each row execute function public.portal_eventos_crm();

-- boot: convidado sem conta recebe os dados da loja do próprio convite
create or replace function public.portal_boot()
returns json language plpgsql security definer set search_path = public as $$
declare p text := public.portal_papel(); c uuid := public.portal_conta(); r json; em text := lower(auth.jwt()->>'email');
begin
  if p is null then return json_build_object('papel', null, 'email', auth.jwt()->>'email'); end if;
  if p = 'lojista' then
    update public.portal_acessos set ultimo_acesso = now() where email = em;
    if not exists (select 1 from public.portal_eventos where email = em and tipo = 'login' and criado_em > now() - interval '12 hours') then
      insert into public.portal_eventos(email, conta_id, tipo) values (em, c, 'login');
    end if;
  end if;
  select json_build_object(
    'papel', p,
    'email', auth.jwt()->>'email',
    'conta', coalesce(
       (select json_build_object('id', ct.id, 'nome', ct.nome, 'cidade', ct.cidade, 'uf', ct.uf,
               'cliente', exists (select 1 from public.pos_venda v where v.conta_id = ct.id)) from public.contas ct where ct.id = c),
       (select json_build_object('id', null, 'nome', coalesce(a.loja_nome, a.nome_contato), 'cidade', a.cidade, 'uf', a.uf, 'cliente', false)
          from public.portal_acessos a where a.email = em and p = 'lojista')),
    'nome', coalesce((select nome from public.portal_equipe where email = em),
                     (select nome from public.perfis where lower(email::text) = em),
                     (select nome_contato from public.portal_acessos where email = em))
  ) into r;
  return r;
end $$;
