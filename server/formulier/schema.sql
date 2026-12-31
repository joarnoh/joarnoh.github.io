-- Aanvragen van de site van JH Studio. Los van Thuisinventaris: eigen schema dat niet via de API bereikbaar is.
-- De tabellen zijn voor niemand rechtstreeks te lezen of te vullen, alleen via de functies hieronder.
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

-- 2. Postvak. Alleen het account van de eigenaar, en alleen nadat er een code van zijn telefoon is ingevuld.
--    Het slot hangt aan één inlogsessie en gaat na twaalf uur vanzelf weer dicht. Het hoort alleen bij het postvak:
--    voor inloggen bij Thuisinventaris verandert er niets.
--    Elke update en delete heeft een where: via de API weigert Supabase (safeupdate) ze anders.
create table if not exists jh.slot (
  een boolean primary key default true check (een),
  geheim bytea check (octet_length(geheim) = 20),            -- gedeeld met de codes-app van de eigenaar (RFC 6238)
  laatste_stap bigint not null default 0,                    -- een code werkt maar één keer
  noodcodes text[] not null default '{}',                    -- alleen SHA-256, elke code werkt één keer
  sinds timestamptz,
  nieuw_geheim bytea check (octet_length(nieuw_geheim) = 20),-- wacht op de eerste goede code
  nieuw_sessie uuid,
  nieuw_tot timestamptz,
  fouten timestamptz[] not null default '{}'                 -- foute codes van de afgelopen 24 uur
);
insert into jh.slot default values on conflict do nothing;
create table if not exists jh.open_sessies (
  sessie uuid primary key,
  tot timestamptz not null
);
alter table jh.slot enable row level security;
alter table jh.open_sessies enable row level security;
revoke all on jh.slot, jh.open_sessies from public, anon, authenticated;

create or replace function jh.sessie() returns uuid
language sql stable security definer set search_path = '' as $$
  select s.id from auth.sessions s                           -- uitgelogd is meteen dicht
  where s.id = nullif(auth.jwt()->>'session_id', '')::uuid and s.user_id = auth.uid();
$$;

create or replace function jh.is_eigenaar() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from jh.instellingen where eigenaar = auth.uid());
$$;

create or replace function jh.is_open() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from jh.open_sessies o where o.sessie = jh.sessie() and o.tot > now())
     and exists (select 1 from jh.slot where geheim is not null);
$$;

create or replace function jh.eis_eigenaar() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if jh.is_eigenaar() is not true then
    raise exception 'Dit account heeft geen toegang tot het postvak.' using errcode = '42501';
  end if;
  if jh.is_open() is not true then
    raise exception 'Het postvak zit op slot.' using errcode = 'JH401';
  end if;
end $$;

create or replace function jh.code_bij(p_geheim bytea, p_stap bigint) returns text
language plpgsql immutable set search_path = '' as $$
declare h bytea := extensions.hmac(pg_catalog.int8send(p_stap), p_geheim, 'sha1'); o int := pg_catalog.get_byte(h, 19) & 15;
begin
  return lpad(((((get_byte(h, o) & 127)::bigint << 24) | (get_byte(h, o + 1) << 16) | (get_byte(h, o + 2) << 8) | get_byte(h, o + 3)) % 1000000)::text, 6, '0');
end $$;

create or replace function jh.base32(p bytea) returns text
language sql immutable set search_path = '' as $$
  select string_agg(substr('ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', substring(b from i * 5 + 1 for 5)::bit(5)::int + 1, 1), '' order by i)
  from (select string_agg(get_byte(p, k)::bit(8)::text, '' order by k) as b from generate_series(0, octet_length(p) - 1) k) q,
       generate_series(0, octet_length(p) * 8 / 5 - 1) i;
$$;

-- Hoe lang er gewacht moet worden: na 5 foute codes een kwartier, na 20 op een dag tot er weer ruimte is.
create or replace function jh.wachttijd(p timestamptz[]) returns int
language sql stable set search_path = '' as $$
  with f as (select t, row_number() over (order by t desc) n from unnest(p) t)
  select greatest(0, coalesce(max(ceil(extract(epoch from t + case n when 5 then interval '15 minutes' else interval '1 day' end - now()))), 0))::int
  from f where n in (5, 20);
$$;

-- Toetst een code van zes cijfers; geeft de stap terug, 0 als hij al gebruikt is, null als hij fout is.
create or replace function jh.stap_van(p_geheim bytea, p_code text, p_laatste bigint) returns bigint
language plpgsql stable set search_path = '' as $$
declare v_nu bigint := floor(extract(epoch from now()) / 30); v_uit bigint; i int;
begin
  if p_code !~ '^[0-9]{6}$' or p_geheim is null then return null; end if;
  for i in -1..1 loop
    if jh.code_bij(p_geheim, v_nu + i) = p_code then
      if v_nu + i > p_laatste then return v_nu + i; end if;
      v_uit := 0;
    end if;
  end loop;
  return v_uit;
end $$;

create or replace function jh.zet_open(p_sessie uuid) returns void
language sql security definer set search_path = '' as $$
  delete from jh.open_sessies where tot <= now();
  insert into jh.open_sessies (sessie, tot) values (p_sessie, now() + interval '12 hours')
  on conflict (sessie) do update set tot = excluded.tot;
$$;

create or replace function public.jh_postvak_stand() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s jh.slot;
begin
  if jh.is_eigenaar() is not true then return jsonb_build_object('eigenaar', false); end if;
  select * into s from jh.slot;
  return jsonb_build_object('eigenaar', true, 'code', s.geheim is not null, 'open', jh.is_open(),
    'noodcodes', cardinality(s.noodcodes), 'wacht', jh.wachttijd(s.fouten));
end $$;

-- Nieuwe sleutel voor de codes-app. Is er al een code, dan kan dit alleen als het postvak open is.
create or replace function public.jh_postvak_sleutel() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s jh.slot; v_sessie uuid := jh.sessie();
begin
  if jh.is_eigenaar() is not true or v_sessie is null then raise exception 'Dit account heeft geen toegang tot het postvak.' using errcode = '42501'; end if;
  select * into s from jh.slot for update;
  if s.geheim is not null and jh.is_open() is not true then raise exception 'Het postvak zit op slot.' using errcode = 'JH401'; end if;
  -- Dezelfde sessie krijgt dezelfde sleutel terug: de telefoon laadt de pagina soms opnieuw als je even in de codes-app bent.
  if s.nieuw_sessie is distinct from v_sessie or s.nieuw_tot is null or s.nieuw_tot <= now() then
    s.nieuw_geheim := extensions.gen_random_bytes(20);
    update jh.slot set nieuw_geheim = s.nieuw_geheim, nieuw_sessie = v_sessie, nieuw_tot = now() + interval '1 hour' where een;
  end if;
  return jsonb_build_object('sleutel', jh.base32(s.nieuw_geheim));
end $$;

-- De eerste goede code zet de nieuwe sleutel aan. Geeft één keer acht noodcodes terug.
create or replace function public.jh_postvak_aanzetten(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s jh.slot; v_sessie uuid := jh.sessie(); v_stap bigint; v_nood text[];
begin
  if jh.is_eigenaar() is not true or v_sessie is null then raise exception 'Dit account heeft geen toegang tot het postvak.' using errcode = '42501'; end if;
  select * into s from jh.slot for update;
  if s.geheim is not null and jh.is_open() is not true then raise exception 'Het postvak zit op slot.' using errcode = 'JH401'; end if;
  if s.nieuw_geheim is null or s.nieuw_sessie is distinct from v_sessie or s.nieuw_tot <= now() then return jsonb_build_object('ok', false, 'fout', 'verlopen'); end if;
  if jh.wachttijd(s.fouten) > 0 then return jsonb_build_object('ok', false, 'fout', 'wacht', 'wacht', jh.wachttijd(s.fouten)); end if;
  v_stap := jh.stap_van(s.nieuw_geheim, p_code, 0);
  if v_stap is null then
    update jh.slot set fouten = array(select t from unnest(s.fouten) t where t > now() - interval '1 day') || now() where een;
    return jsonb_build_object('ok', false, 'fout', 'code');
  end if;
  select array_agg(left(jh.base32(extensions.gen_random_bytes(10)), 10)) into v_nood from generate_series(1, 8);
  update jh.slot set geheim = s.nieuw_geheim, laatste_stap = v_stap, sinds = now(), nieuw_geheim = null, nieuw_sessie = null, nieuw_tot = null, fouten = '{}',
    noodcodes = array(select encode(sha256(convert_to(n, 'UTF8')), 'hex') from unnest(v_nood) n) where een;
  delete from jh.open_sessies where sessie is not null;      -- andere apparaten vragen de nieuwe code
  perform jh.zet_open(v_sessie);
  return jsonb_build_object('ok', true, 'noodcodes', to_jsonb(v_nood));
end $$;

create or replace function public.jh_postvak_openen(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s jh.slot; v_sessie uuid := jh.sessie(); v_stap bigint; v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g')); v_hash text;
begin
  if jh.is_eigenaar() is not true or v_sessie is null then raise exception 'Dit account heeft geen toegang tot het postvak.' using errcode = '42501'; end if;
  select * into s from jh.slot for update;                   -- één tegelijk, zodat raden niet sneller gaat met veel verzoeken tegelijk
  if s.geheim is null then return jsonb_build_object('ok', false, 'fout', 'geen'); end if;
  if jh.wachttijd(s.fouten) > 0 then return jsonb_build_object('ok', false, 'fout', 'wacht', 'wacht', jh.wachttijd(s.fouten)); end if;
  if char_length(v_code) = 10 then
    v_hash := encode(sha256(convert_to(translate(v_code, '018', 'OIB'), 'UTF8')), 'hex');
    if v_hash = any (s.noodcodes) then
      update jh.slot set noodcodes = array_remove(noodcodes, v_hash), fouten = '{}' where een;
      perform jh.zet_open(v_sessie);
      return jsonb_build_object('ok', true, 'nood', true);
    end if;
  else
    v_stap := jh.stap_van(s.geheim, v_code, s.laatste_stap);
    if v_stap = 0 then return jsonb_build_object('ok', false, 'fout', 'gebruikt'); end if;
    if v_stap is not null then
      update jh.slot set laatste_stap = v_stap, fouten = '{}' where een;
      perform jh.zet_open(v_sessie);
      return jsonb_build_object('ok', true);
    end if;
  end if;
  update jh.slot set fouten = array(select t from unnest(s.fouten) t where t > now() - interval '1 day') || now() where een returning fouten into s.fouten;
  return jsonb_build_object('ok', false, 'fout', 'code', 'wacht', jh.wachttijd(s.fouten));
end $$;

create or replace function public.jh_postvak_sluiten() returns void
language sql security definer set search_path = '' as $$
  delete from jh.open_sessies where sessie = jh.sessie();
$$;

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

revoke all on all functions in schema jh from public, anon, authenticated;
revoke all on function public.jh_aanvraag_opslaan(text, jsonb, text), public.jh_opruimen(text),
  public.jh_postvak_stand(), public.jh_postvak_sleutel(), public.jh_postvak_aanzetten(text), public.jh_postvak_openen(text), public.jh_postvak_sluiten(),
  public.jh_aanvragen_lezen(), public.jh_aanvraag_status(uuid, text), public.jh_aanvraag_verwijderen(uuid) from public, anon, authenticated;
grant execute on function public.jh_aanvraag_opslaan(text, jsonb, text), public.jh_opruimen(text) to anon;
grant execute on function public.jh_postvak_stand(), public.jh_postvak_sleutel(), public.jh_postvak_aanzetten(text), public.jh_postvak_openen(text), public.jh_postvak_sluiten(),
  public.jh_aanvragen_lezen(), public.jh_aanvraag_status(uuid, text), public.jh_aanvraag_verwijderen(uuid) to authenticated;

/* ───── Feedback op Dakenrace: iedereen mag insturen, alleen de eigenaar leest (in het postvak) ───── */
create table if not exists jh.spel_feedback (
  id uuid primary key default gen_random_uuid(),
  ontvangen timestamptz not null default now(),
  spel text not null check (char_length(spel) <= 40),
  hartjes smallint not null check (hartjes between 0 and 5),
  tekst text not null default '' check (char_length(tekst) <= 1000),
  wereld text not null default '' check (char_length(wereld) <= 40),
  check (hartjes > 0 or tekst <> '')
);
alter table jh.spel_feedback enable row level security;
revoke all on jh.spel_feedback from public, anon, authenticated;
create index if not exists spel_feedback_ontvangen_idx on jh.spel_feedback (ontvangen desc);

create or replace function public.spel_feedback_sturen(p_hartjes int, p_tekst text, p_wereld text default '') returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  -- rem tegen misbruik: hooguit 60 berichten per uur en 5000 in totaal
  perform pg_advisory_xact_lock(7302611);
  delete from jh.spel_feedback where ontvangen < now() - interval '12 months';
  if (select count(*) from jh.spel_feedback where ontvangen > now() - interval '1 hour') >= 60
     or (select count(*) from jh.spel_feedback) >= 5000 then
    raise exception 'Er komt nu te veel feedback binnen.' using errcode = 'JH429';
  end if;
  insert into jh.spel_feedback (spel, hartjes, tekst, wereld)
  values ('Dakenrace', coalesce(p_hartjes, 0), left(btrim(coalesce(p_tekst, '')), 1000), left(coalesce(p_wereld, ''), 40));
  return true;
end $$;

create or replace function public.jh_feedback_lezen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform jh.eis_eigenaar();
  return coalesce((select jsonb_agg(to_jsonb(f) order by f.ontvangen desc)
    from (select * from jh.spel_feedback order by ontvangen desc limit 500) f), '[]'::jsonb);
end $$;

create or replace function public.jh_feedback_verwijderen(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform jh.eis_eigenaar();
  delete from jh.spel_feedback where id = p_id;
  return found;
end $$;

revoke all on function public.spel_feedback_sturen(int, text, text), public.jh_feedback_lezen(), public.jh_feedback_verwijderen(uuid) from public, anon, authenticated;
grant execute on function public.spel_feedback_sturen(int, text, text) to anon, authenticated;
grant execute on function public.jh_feedback_lezen(), public.jh_feedback_verwijderen(uuid) to authenticated;

/* ───── Ranglijst van Dakenrace: per speler en wereld alleen de beste score ───── */
create table if not exists jh.dakenrace_scores (
  speler uuid not null,
  wereld smallint not null check (wereld between 0 and 3), -- 3 is Eindeloos
  constraint dakenrace_scores_score_check check (score between 1 and case when wereld = 3 then 5000000 else 19999 end),
  naam text not null check (naam ~ '^[A-Za-z0-9À-ÖØ-öø-ÿ _-]{2,12}$'),
  score int not null,
  gemaakt timestamptz not null default now(),
  behaald timestamptz not null default now(),
  primary key (speler, wereld)
);
alter table jh.dakenrace_scores enable row level security;
revoke all on jh.dakenrace_scores from public, anon, authenticated;
create index if not exists dakenrace_scores_top_idx on jh.dakenrace_scores (wereld, score desc, behaald);

-- De speler-id is een geheim van het apparaat en komt nooit terug in het antwoord.
create or replace function public.dakenrace_ranglijst(p_wereld int, p_speler uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  with r as (select speler, naam, score, row_number() over (order by score desc, behaald, speler) as plek
             from jh.dakenrace_scores where wereld = p_wereld)
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('plek', plek, 'naam', naam, 'score', score, 'ik', speler is not distinct from p_speler) order by plek) from r where plek <= 10), '[]'::jsonb),
    'ik', (select jsonb_build_object('plek', plek, 'naam', naam, 'score', score) from r where speler = p_speler),
    'aantal', (select count(*) from r));
$$;

create or replace function public.dakenrace_score_sturen(p_speler uuid, p_wereld int, p_naam text, p_score int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_naam text := regexp_replace(btrim(coalesce(p_naam, '')), '\s+', ' ', 'g');
begin
  if p_speler is null or p_wereld is null or p_wereld not between 0 and 3 or p_score is null
     or p_score not between 1 and (case when p_wereld = 3 then 5000000 else 19999 end) then
    raise exception 'Ongeldige score.' using errcode = '22023';
  end if;
  if v_naam !~ '^[A-Za-z0-9À-ÖØ-öø-ÿ _-]{2,12}$'
     or regexp_replace(lower(v_naam), '[^a-z]', '', 'g') ~ '(kanker|kut|hoer|neuk|fuck|shit|bitch|nazi|hitler|porn|penis|nigg)' then
    raise exception 'Deze naam kan niet.' using errcode = 'JH422';
  end if;
  perform pg_advisory_xact_lock(7302612);
  if not exists (select 1 from jh.dakenrace_scores where speler = p_speler and wereld = p_wereld)
     and ((select count(*) from jh.dakenrace_scores where gemaakt > now() - interval '1 hour') >= 300
          or (select count(*) from jh.dakenrace_scores) >= 20000) then
    raise exception 'Het is nu te druk.' using errcode = 'JH429';
  end if;
  insert into jh.dakenrace_scores as s (speler, wereld, naam, score) values (p_speler, p_wereld, v_naam, p_score)
  on conflict (speler, wereld) do update set score = excluded.score, behaald = now() where excluded.score > s.score;
  update jh.dakenrace_scores set naam = v_naam where speler = p_speler and naam <> v_naam;
  return public.dakenrace_ranglijst(p_wereld, p_speler);
end $$;

revoke all on function public.dakenrace_ranglijst(int, uuid), public.dakenrace_score_sturen(uuid, int, text, int) from public, anon, authenticated;
grant execute on function public.dakenrace_ranglijst(int, uuid), public.dakenrace_score_sturen(uuid, int, text, int) to anon, authenticated;
