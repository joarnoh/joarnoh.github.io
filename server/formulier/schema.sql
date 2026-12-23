-- Aanvragen van de site van JH Studio. Los van Thuisinventaris: eigen schema dat niet via de API bereikbaar is.
-- De tabellen zijn voor niemand rechtstreeks te lezen of te vullen, alleen via de vier functies hieronder.
create schema if not exists jh;
revoke all on schema jh from public, anon, authenticated;

create table if not exists jh.instellingen (
  een boolean primary key default true check (een),
  sleutel_hash text not null check (sleutel_hash ~ '^[0-9a-f]{64}$'),   -- SHA-256 van de sleutel van de Worker
  eigenaar uuid references auth.users (id) on delete set null            -- wie het postvak mag openen
);
create table if not exists jh.aanvragen (
  id uuid primary key,
  ontvangen timestamptz not null default now(),
  naam text not null check (char_length(naam) between 1 and 60),
  mail text not null check (char_length(mail) between 6 and 260),
  idee text not null default '' check (char_length(idee) <= 1200),
  wat text[] not null default '{}' check (wat <@ array['Website','Motion','3D'] and cardinality(wat) <= 3),
  tijd text not null check (char_length(tijd) <= 40),
  pakket text not null default '' check (char_length(pakket) <= 20),
  status text not null default 'nieuw' check (status in ('nieuw','bezig','klaar'))
);
create index if not exists aanvragen_ontvangen on jh.aanvragen (ontvangen desc);
create table if not exists jh.pogingen (          -- alleen om te tellen; geen adres, wel een onherleidbaar merk
  bezoeker text not null check (bezoeker ~ '^[0-9a-f]{32}$'),
  tijd timestamptz not null default now()
);
create index if not exists pogingen_bezoeker on jh.pogingen (bezoeker, tijd);
create index if not exists pogingen_tijd on jh.pogingen (tijd);
alter table jh.instellingen enable row level security;
alter table jh.aanvragen enable row level security;
alter table jh.pogingen enable row level security;
revoke all on all tables in schema jh from public, anon, authenticated;

create or replace function jh.sleutel_klopt(p_sleutel text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from jh.instellingen
    where char_length(p_sleutel) between 40 and 200
      and sleutel_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_sleutel, 'UTF8')), 'hex'));
$$;

create or replace function jh.ruim_op() returns void
language sql security definer set search_path = '' as $$
  delete from jh.pogingen where tijd < now() - interval '1 day';
  delete from jh.aanvragen where ontvangen < now() - interval '12 months';
$$;

-- 1. Opslaan. Alleen de Worker kent de sleutel.
create or replace function public.jh_aanvraag_opslaan(p_sleutel text, p_aanvraag jsonb, p_bezoeker text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not jh.sleutel_klopt(p_sleutel) then return jsonb_build_object('ok', false, 'fout', 'geweigerd'); end if;
  v_id := (p_aanvraag->>'id')::uuid;
  -- Eén tegelijk, zodat verzoeken die op hetzelfde moment binnenkomen samen niet over de limiet gaan.
  perform pg_catalog.pg_advisory_xact_lock(74481, 1);
  if exists (select 1 from jh.aanvragen where id = v_id) then return jsonb_build_object('ok', true); end if;  -- opnieuw verstuurd na een haperende verbinding
  perform jh.ruim_op();
  if (select count(*) from jh.pogingen where bezoeker = p_bezoeker and tijd > now() - interval '1 hour') >= 3
  or (select count(*) from jh.pogingen where bezoeker = p_bezoeker) >= 6
  or (select count(*) from jh.pogingen where tijd > now() - interval '1 hour') >= 20
  or (select count(*) from jh.pogingen) >= 60
  or (select count(*) from jh.aanvragen where lower(mail) = lower(p_aanvraag->>'mail') and ontvangen > now() - interval '1 day') >= 3
  then return jsonb_build_object('ok', false, 'fout', 'limiet'); end if;
  insert into jh.pogingen (bezoeker) values (p_bezoeker);
  insert into jh.aanvragen (id, naam, mail, idee, wat, tijd, pakket)
  values (v_id, p_aanvraag->>'naam', p_aanvraag->>'mail', coalesce(p_aanvraag->>'idee', ''),
          coalesce(array(select jsonb_array_elements_text(p_aanvraag->'wat')), '{}'), p_aanvraag->>'tijd', coalesce(p_aanvraag->>'pakket', ''));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.jh_opruimen(p_sleutel text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not jh.sleutel_klopt(p_sleutel) then return jsonb_build_object('ok', false, 'fout', 'geweigerd'); end if;
  perform jh.ruim_op();
  return jsonb_build_object('ok', true);
end $$;

-- 2. Postvak. Alleen het account van de eigenaar.
create or replace function jh.eis_eigenaar() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from jh.instellingen where eigenaar = auth.uid()) then
    raise exception 'Dit account heeft geen toegang tot het postvak.' using errcode = '42501';
  end if;
end $$;

create or replace function public.jh_aanvragen_lezen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform jh.eis_eigenaar();
  return coalesce((select jsonb_agg(to_jsonb(a) order by a.ontvangen desc)
    from (select * from jh.aanvragen order by ontvangen desc limit 500) a), '[]'::jsonb);
end $$;

create or replace function public.jh_aanvraag_status(p_id uuid, p_status text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform jh.eis_eigenaar();
  update jh.aanvragen set status = p_status where id = p_id;
  return found;
end $$;

create or replace function public.jh_aanvraag_verwijderen(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform jh.eis_eigenaar();
  delete from jh.aanvragen where id = p_id;
  return found;
end $$;

revoke all on function jh.sleutel_klopt(text), jh.ruim_op(), jh.eis_eigenaar() from public, anon, authenticated;
revoke all on function public.jh_aanvraag_opslaan(text, jsonb, text), public.jh_opruimen(text),
  public.jh_aanvragen_lezen(), public.jh_aanvraag_status(uuid, text), public.jh_aanvraag_verwijderen(uuid) from public, anon, authenticated;
grant execute on function public.jh_aanvraag_opslaan(text, jsonb, text), public.jh_opruimen(text) to anon;
grant execute on function public.jh_aanvragen_lezen(), public.jh_aanvraag_status(uuid, text), public.jh_aanvraag_verwijderen(uuid) to authenticated;
