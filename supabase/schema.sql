-- Шпиль Таверны · HSRegina. Выполнить целиком в SQL Editor нового проекта Supabase.
-- Повторное выполнение сохраняет результаты и текущую настройку режима проверки.
begin;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

create table if not exists private.spire_settings (
  singleton boolean primary key default true check (singleton),
  verified_only boolean not null default false
);
insert into private.spire_settings (singleton) values (true) on conflict do nothing;

create table if not exists public.players (
  player_id bigint generated always as identity primary key,
  fingerprint bytea not null unique check (octet_length(fingerprint)=32),
  nickname text not null check (char_length(nickname) between 1 and 48),
  verified boolean not null,
  true_ending boolean not null default false,
  runs bigint not null default 0,
  wins bigint not null default 0 check (wins between 0 and runs),
  last_result_at timestamptz,
  created_at timestamptz not null default now()
);

-- Профиль хранит достижения независимо от срока жизни строки в журнале.
-- Старые рекорды остаются в таблице даже после обновления клиента.
alter table public.players add column if not exists peak boolean not null default false;
alter table public.players add column if not exists hero_ascension jsonb not null
  default '{"keeper":0,"chrono":0,"alchemist":0,"mech":0,"pirate":0,"dragon":0,"pack":0,"murloc":0}'::jsonb;
-- В v3 колонка уже есть. Меняем её default и дополняем только старые профили.
alter table public.players alter column hero_ascension set default
  '{"keeper":0,"chrono":0,"alchemist":0,"mech":0,"pirate":0,"dragon":0,"pack":0,"murloc":0}'::jsonb;
update public.players set hero_ascension=hero_ascension || '{"pack":0}'::jsonb
  where not (hero_ascension ? 'pack');
update public.players set hero_ascension=hero_ascension || '{"pirate":0}'::jsonb
  where not (hero_ascension ? 'pirate');
update public.players set hero_ascension = hero_ascension || '{"dragon":0}'::jsonb
  where not (hero_ascension ? 'dragon');
update public.players set hero_ascension = hero_ascension || '{"murloc":0}'::jsonb
  where not (hero_ascension ? 'murloc');

-- Итоговые счётчики и короткая сводка колоды. Ключ установки, исходный Telegram ID, initData и состояние боя не хранятся.
create table if not exists private.spire_runs (
  player_id bigint not null references public.players(player_id) on delete cascade,
  run_id uuid not null,
  payload_hash bytea not null,
  finished_at timestamptz not null,
  mode text not null check (mode in ('normal','daily')),
  hero text not null check (hero in ('keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc')),
  floor smallint not null check (floor between 0 and 47),
  win boolean not null,
  score integer not null check (score between 0 and 32500),
  primary key (player_id,run_id)
);
-- Расширяем ограничение и при повторной установке поверх v2.
alter table private.spire_runs drop constraint if exists spire_runs_hero_check;
alter table private.spire_runs add constraint spire_runs_hero_check check (hero in ('keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc'));
alter table private.spire_runs drop constraint if exists spire_runs_floor_check;
alter table private.spire_runs add constraint spire_runs_floor_check check (floor between 0 and 47);
alter table private.spire_runs drop constraint if exists spire_runs_score_check;
alter table private.spire_runs add constraint spire_runs_score_check check (score between 0 and 32500);
alter table private.spire_runs add column if not exists ascension smallint not null default 0
  check (ascension between 0 and 15);
create index if not exists spire_runs_finished on private.spire_runs(finished_at);
create index if not exists spire_runs_recent on private.spire_runs(player_id,finished_at desc);

create table if not exists public.daily_leaderboard (
  run_date date not null,
  player_id bigint not null references public.players(player_id) on delete cascade,
  hero text not null,
  floor smallint not null,
  win boolean not null,
  score integer not null,
  finished_at timestamptz not null,
  primary key (run_date,player_id)
);
alter table public.daily_leaderboard add column if not exists ascension smallint not null default 0
  check (ascension = 0);
alter table public.daily_leaderboard drop constraint if exists daily_leaderboard_hero_check;
alter table public.daily_leaderboard add constraint daily_leaderboard_hero_check
  check (hero in ('keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc'));
create index if not exists daily_spire_top on public.daily_leaderboard(run_date,score desc,finished_at,player_id);
create index if not exists daily_spire_player on public.daily_leaderboard(player_id,run_date desc);

create table if not exists public.alltime_leaderboard (
  player_id bigint primary key references public.players(player_id) on delete cascade,
  hero text not null,
  floor smallint not null,
  win boolean not null,
  score integer not null,
  finished_at timestamptz not null
);
alter table public.alltime_leaderboard add column if not exists ascension smallint not null default 0
  check (ascension between 0 and 15);
alter table public.alltime_leaderboard drop constraint if exists alltime_leaderboard_hero_check;
alter table public.alltime_leaderboard add constraint alltime_leaderboard_hero_check
  check (hero in ('keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc'));
create index if not exists hall_spire_top on public.alltime_leaderboard(score desc,finished_at,player_id);

-- Старые результаты сохраняют NULL. У каждой записи своя сборка, включая лучший итог недели.
alter table private.spire_runs add column if not exists loadout jsonb;
alter table public.daily_leaderboard add column if not exists loadout jsonb;
alter table public.alltime_leaderboard add column if not exists loadout jsonb;

create table if not exists private.spire_limits (
  minute_bucket bigint primary key,
  accepted integer not null
);

-- Без политик доступа по умолчанию RLS запрещает чтение и изменение строк.
-- Дополнительно снимаем привилегии, в том числе автоматические гранты Supabase.
alter table public.players enable row level security;
alter table public.daily_leaderboard enable row level security;
alter table public.alltime_leaderboard enable row level security;
alter table private.spire_settings enable row level security;
alter table private.spire_runs enable row level security;
alter table private.spire_limits enable row level security;
revoke all on public.players, public.daily_leaderboard, public.alltime_leaderboard,
  private.spire_settings, private.spire_runs, private.spire_limits
  from public, anon, authenticated, service_role;
revoke all on sequence public.players_player_id_seq from public, anon, authenticated, service_role;

create or replace function private.spire_number(obj jsonb, field_name text, low_val bigint, high_val bigint)
returns bigint language plpgsql immutable set search_path = '' as $$
declare
  n bigint;
begin
  if jsonb_typeof(obj -> field_name) is distinct from 'number'
     or (obj ->> field_name) !~ '^(0|[1-9][0-9]{0,13})$' then
    raise sqlstate 'PT400' using message='Ожидается целое число в поле ' || field_name;
  end if;
  n := (obj ->> field_name)::bigint;
  if n not between low_val and high_val then
    raise sqlstate 'PT400' using message='За пределами допустимых значений: ' || field_name;
  end if;
  return n;
end;
$$;

-- Отдаём в рейтинг только короткие идентификаторы и признаки улучшений.
-- Снимок необязателен. Более старые клиенты не присылают его вообще.
create or replace function private.spire_loadout(snapshot jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  item jsonb;
  deck_size int;
  id_pattern constant text := '^[A-Za-z0-9_]{1,40}$';
begin
  if snapshot is null or snapshot='null'::jsonb then return null; end if;
  if jsonb_typeof(snapshot)<>'object' or octet_length(snapshot::text)>2048 then
    raise sqlstate 'PT400' using message='Некорректная сборка.';
  end if;
  if not (snapshot ?& array['build','deckSize','cards','relics'])
     or (snapshot - array['build','deckSize','cards','relics','title']) <> '{}'::jsonb
     or (snapshot ? 'title' and (jsonb_typeof(snapshot->'title') is distinct from 'string' or
          (snapshot->>'title') collate "C" not in (
            'classic','first','elite','clean','boss','gold','collector','daily','win','trio',
            'squad','seven','fellowship','summit','peak','trueEnd','armada','drake','surf','hotStreak')))
     or jsonb_typeof(snapshot->'cards') is distinct from 'array'
     or jsonb_typeof(snapshot->'relics') is distinct from 'array'
     or (snapshot->'build'<>'null'::jsonb and
         (jsonb_typeof(snapshot->'build')<>'string' or (snapshot->>'build') collate "C" !~ id_pattern)) then
    raise sqlstate 'PT400' using message='Неверный формат сборки.';
  end if;
  deck_size := private.spire_number(snapshot,'deckSize',0,999);
  if jsonb_array_length(snapshot->'cards') > least(4,deck_size)
     or jsonb_array_length(snapshot->'relics')>24 then
    raise sqlstate 'PT400' using message='Превышен размер подборки карт или реликвий.';
  end if;
  for item in select value from jsonb_array_elements(snapshot->'cards') loop
    if jsonb_typeof(item->'id') is distinct from 'string'
       or (item->>'id') collate "C" !~ id_pattern
       or jsonb_typeof(item->'gold') is distinct from 'boolean'
       or jsonb_typeof(item->'triplet') is distinct from 'boolean' then
      raise sqlstate 'PT400' using message='Неверный формат карты.';
    end if;
    if (item - array['id','gold','triplet']) <> '{}'::jsonb then
      raise sqlstate 'PT400' using message='Лишние поля карты.';
    end if;
  end loop;
  for item in select value from jsonb_array_elements(snapshot->'relics') loop
    if jsonb_typeof(item)<>'string' or (item #>> '{}') collate "C" !~ id_pattern then
      raise sqlstate 'PT400' using message='Неверный идентификатор реликвии.';
    end if;
  end loop;
  return snapshot;
end;
$$;

create or replace function private.spire_fingerprint(player_key text, verified boolean)
returns bytea language plpgsql immutable set search_path = '' as $$
begin
  if player_key is null or player_key !~ '^[0-9a-f]{64}$' then
    raise sqlstate 'PT400' using message='Некорректный ключ игрока.';
  end if;
  -- Даже одинаковые входные ключи принадлежат разным профилям в гостевом и проверенном режимах.
  return extensions.digest(
    case when verified then 'HSRegina:v1:tg:' else 'HSRegina:v1:guest:' end || player_key,
    'sha256');
end;
$$;

-- Первые 4 байта SHA-256 даты как беззнаковое 32-битное число, старший байт первым.
create or replace function private.spire_daily_hero(digest_bytes bytea)
returns text language sql immutable strict set search_path = '' as $$
  select (array['keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc'])[
    1 + ((get_byte(digest_bytes,0)::bigint*16777216 + get_byte(digest_bytes,1)*65536
       + get_byte(digest_bytes,2)*256 + get_byte(digest_bytes,3)) % 8)::int
  ];
$$;

-- Имя для рейтинга задаётся игроком отдельно. Сравнение в локали C фиксирует
-- границы алфавитов независимо от настроек сервера. Разрешены только обычные пробелы.
create or replace function private.spire_game_name(raw_name text, fp bytea)
returns text language sql immutable set search_path = '' as $$
  with cleaned(value) as (
    select regexp_replace(regexp_replace(btrim(raw_name), '^@ *', ''), ' +', ' ', 'g') collate "C"
  )
  select case when char_length(value) between 2 and 24
                   and value !~ '[^A-Za-zА-Яа-яЁё0-9_ -]'
                   and value ~ '[A-Za-zА-Яа-яЁё0-9]'
                   and value !~* 'http'
              then value
              else 'Странник '||substr(encode(fp,'hex'),1,6) end
  from cleaned;
$$;

-- У старых имён нет надёжного признака происхождения. Заменяем их все, включая
-- похожие на игровые имена. Повторный запуск оставляет новые подписи и все очки.
alter table public.players add column if not exists game_name_set boolean not null default false;
update public.players set nickname=private.spire_game_name(null,fingerprint), game_name_set=true
  where not game_name_set;

create or replace function private.spire_submit(
  p_player_key text, p_run jsonb, p_verified boolean, p_username text
) returns jsonb language plpgsql volatile set search_path = '' as $$
declare
  v_now timestamptz := statement_timestamp();
  v_today date := (v_now at time zone 'Europe/Moscow')::date;
  v_fingerprint bytea := private.spire_fingerprint(p_player_key,p_verified);
  v_name text;
  v_player bigint;
  v_last timestamptz;
  v_previous bytea;
  v_hash bytea;
  v_run uuid;
  v_started bigint;
  v_date date;
  v_mode text := p_run->>'mode';
  v_hero text := p_run->>'hero';
  v_seed text := p_run->>'seed';
  v_daily bytea;
  v_stats jsonb := p_run->'stats';
  v_loadout jsonb;
  v_level int;
  v_regular_floor int;
  v_regular_bosses int;
  v_boss_rooms int;
  v_act int;
  v_floor int;
  v_win boolean;
  v_true boolean;
  v_shards jsonb := coalesce(p_run->'shards','[]'::jsonb);
  v_shard_count int;
  v_fights int;
  v_elites int;
  v_bosses int;
  v_perfect int;
  v_score int;
  v_bucket bigint := floor(extract(epoch from v_now)/60);
  v_count int;
begin
  if not p_verified and coalesce((select verified_only from private.spire_settings where singleton),true) then
    raise sqlstate 'PT403' using message='Для участия в рейтинге откройте игру через Telegram-бота.';
  end if;

  if jsonb_typeof(p_run) is distinct from 'object' or octet_length(p_run::text)>4096
    or jsonb_typeof(v_stats) is distinct from 'object'
    or jsonb_typeof(p_run->'won') is distinct from 'boolean'
    or jsonb_typeof(p_run->'runId') is distinct from 'string'
    or (p_run->>'runId') !~ '^[0-9a-fA-F]{8}([0-9a-fA-F]{24}|-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$'
    or v_mode is null or v_mode not in ('daily','normal')
    or v_hero is null or v_hero not in ('keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc')
    or jsonb_typeof(p_run->'seed') is distinct from 'string' or v_seed !~ '^[0-9a-f]{64}$' then
    raise sqlstate 'PT400' using message='Некорректные данные забега.';
  end if;
  v_loadout := private.spire_loadout(p_run -> 'loadout');
  v_run := (p_run->>'runId')::uuid;
  v_win := (p_run->>'won')::boolean;
  if jsonb_typeof(v_shards) is distinct from 'array' or
     jsonb_typeof(coalesce(p_run->'trueEnding','false'::jsonb)) is distinct from 'boolean' then
    raise sqlstate 'PT400' using message='Неверный формат тайной концовки.';
  end if;
  v_true := coalesce((p_run->>'trueEnding')::boolean,false);
  v_shard_count := jsonb_array_length(v_shards);
  if v_shard_count>3 or not (v_shards <@ '["rest","shop","elite"]'::jsonb)
     or v_shard_count<>(select count(distinct value) from jsonb_array_elements_text(v_shards)) then
    raise sqlstate 'PT400' using message='Неизвестный или повторный осколок.';
  end if;
  v_started := private.spire_number(p_run,'startedAt',1000000000000,9999999999999);
  v_date := (to_timestamp(v_started/1000.0) at time zone 'Europe/Moscow')::date;
  v_level := private.spire_number(p_run,'ascension',0,15);
  -- На XV в конце цитадели есть вторая комната босса, и лишь затем путь к Архонту.
  v_regular_floor := 45+(v_level=15)::int;
  v_regular_bosses := 3+(v_level=15)::int;
  v_act := private.spire_number(p_run,'act',1,4);
  v_floor := private.spire_number(p_run,'totalFloor',
    case when v_act=4 then v_regular_floor else 15*(v_act-1) end,
    case v_act when 4 then v_regular_floor+1 when 3 then v_regular_floor else 15*v_act end);
  v_boss_rooms := least(3,v_floor/15)+greatest(0,v_floor-45);
  v_fights := private.spire_number(v_stats,'fights',0,v_floor);
  v_elites := private.spire_number(v_stats,'elites',0,v_fights);
  v_bosses := private.spire_number(v_stats,'bosses',
    case when v_act=4 then v_regular_bosses when v_floor=46 then 3 else v_act-1 end,
    v_boss_rooms);
  v_perfect := private.spire_number(v_stats,'perfect',0,v_fights);

  if (p_run->>'date') is distinct from to_char(v_date,'YYYY-MM-DD')
     or v_date not between v_today-30 and v_today
     or v_started > extract(epoch from v_now)*1000+30000 then
    raise sqlstate 'PT400' using message='Дата или время начала забега не совпадают.';
  end if;
  if v_started + v_floor*1000 > extract(epoch from v_now)*1000+500 then
    raise sqlstate 'PT429' using message='Слишком быстро. Повторите отправку чуть позже.';
  end if;
  if v_mode='daily' then
    v_daily := extensions.digest(to_char(v_date,'YYYY-MM-DD'),'sha256');
    if v_date < v_today-1 or v_level<>0 or v_seed<>encode(v_daily,'hex')
      or v_hero<>private.spire_daily_hero(v_daily) then
      raise sqlstate 'PT400' using message='Неверный сид, дата, герой или Возвышение забега дня.';
    end if;
  end if;

  -- Первый этаж акта всегда боевой, 14-й всегда привал. Элиты возможны только на этажах 5–13.
  if v_fights < v_elites + v_bosses + least(3,(v_floor+13)/15)
     or v_fights > v_floor - (v_floor+1)/15 - (v_boss_rooms-v_bosses)
     or v_elites > (v_floor/15)*9 + greatest(0,least(9,v_floor%15-4))
     or ((v_shards ? 'elite') and v_elites<1)
     or (v_shards ? 'shop')::int + (v_shards ? 'rest')::int > v_floor-v_fights
     or (v_act=4 and v_shard_count<>3)
     or (v_act=3 and v_bosses=v_regular_bosses and v_shard_count=3)
     or v_true is distinct from (v_act=4 and v_floor=v_regular_floor+1 and v_bosses=v_regular_bosses+1)
     or v_win is distinct from ((v_bosses=v_regular_bosses and v_floor=v_regular_floor and v_act=3) or v_true) then
    raise sqlstate 'PT400' using message='Статистика боёв не соответствует пройденным этажам.';
  end if;
  v_score := ((v_floor*50 + v_fights*20 + v_elites*70 + v_bosses*200 +
               v_perfect*30 + case when v_win then 1000 else 0 end) * (100+10*v_level))/100;
  if private.spire_number(p_run,'score',0,32500) <> v_score then
    raise sqlstate 'PT400' using message='Счёт не совпадает с пересчётом на сервере.';
  end if;

  -- Параметр p_username оставлен для совместимости RPC и намеренно игнорируется.
  v_name := private.spire_game_name(
    case when jsonb_typeof(p_run->'displayName')='string' then p_run->>'displayName' end,
    v_fingerprint);
  -- Имя принадлежит профилю. Повторная отправка с другой подписью не меняет результат.
  v_hash := extensions.digest((p_run-'displayName')::text,'sha256');
  insert into public.players(fingerprint,nickname,verified,game_name_set) values(v_fingerprint,v_name,p_verified,true)
    on conflict(fingerprint) do nothing;
  select player_id,last_result_at into strict v_player,v_last
    from public.players where fingerprint=v_fingerprint for update;
  select payload_hash into v_previous from private.spire_runs where player_id=v_player and run_id=v_run;
  if found then
    -- До миграции подпись игрока входила в хеш результата.
    if v_previous<>v_hash and v_previous<>extensions.digest(p_run::text,'sha256') then
      raise sqlstate 'PT409' using message='Этот забег уже записан с другими результатами.';
    end if;
    return jsonb_build_object('ok',true,'score',v_score,'duplicate',true,'verified',p_verified);
  end if;

  if v_last > v_now-interval '5 seconds'
     or (select count(*) from private.spire_runs
           where player_id=v_player and finished_at>=v_now-interval '1 hour')>=60 then
    raise sqlstate 'PT429' using message='Слишком часто. Повторите отправку чуть позже.';
  end if;
  insert into private.spire_limits as lim(minute_bucket,accepted) values(v_bucket,1)
    on conflict(minute_bucket) do update set accepted=lim.accepted+1
    returning accepted into v_count;
  if v_count>1800 then
    raise sqlstate 'PT429' using message='Слишком часто. Повторите отправку чуть позже.';
  end if;
  if v_count=1 then
    delete from private.spire_limits where minute_bucket<v_bucket-2;
    delete from private.spire_runs where ctid in
      (select ctid from private.spire_runs where finished_at<v_now-interval '35 days' limit 1000);
  end if;

  insert into private.spire_runs(player_id,run_id,payload_hash,finished_at,mode,hero,floor,win,score,ascension,loadout)
    values(v_player,v_run,v_hash,v_now,v_mode,v_hero,v_floor,v_win,v_score,v_level,v_loadout);
  update public.players set nickname=v_name, game_name_set=true, last_result_at=v_now, true_ending=true_ending or v_true,
    peak=peak or (v_win and v_level=15),
    hero_ascension=case when v_win and v_mode='normal'
      then jsonb_set(hero_ascension,array[v_hero],
        to_jsonb(greatest((hero_ascension->>v_hero)::int,least(15,v_level+1))))
      else hero_ascension end,
    runs=runs+1,wins=wins+case when v_win then 1 else 0 end where player_id=v_player;
  if v_mode='daily' then
    insert into public.daily_leaderboard as best(run_date,player_id,hero,floor,win,score,finished_at,loadout)
      values(v_date,v_player,v_hero,v_floor,v_win,v_score,v_now,v_loadout)
    on conflict(run_date,player_id) do update set
      hero=excluded.hero,floor=excluded.floor,win=excluded.win,score=excluded.score,
      finished_at=excluded.finished_at,loadout=excluded.loadout
    where excluded.score>best.score;
  end if;
  insert into public.alltime_leaderboard as best(player_id,hero,floor,win,score,finished_at,ascension,loadout)
    values(v_player,v_hero,v_floor,v_win,v_score,v_now,v_level,v_loadout)
  on conflict(player_id) do update set hero=excluded.hero,floor=excluded.floor,ascension=excluded.ascension,
    win=excluded.win,score=excluded.score,finished_at=excluded.finished_at,loadout=excluded.loadout
  where excluded.score>best.score;
  return jsonb_build_object('ok',true,'score',v_score,'duplicate',false,'verified',p_verified);
end;
$$;

create or replace function private.spire_leaderboard(p_period text, p_player_key text, p_verified boolean)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_today date := (statement_timestamp() at time zone 'Europe/Moscow')::date;
  v_monday timestamptz := date_trunc('week',v_today::timestamp) at time zone 'Europe/Moscow';
  v_only boolean := coalesce((select verified_only from private.spire_settings where singleton),true);
  v_fingerprint bytea;
  v_items jsonb;
begin
  if p_period is null or p_period not in ('day','week','all') then
    raise sqlstate 'PT400' using message='Неизвестный период рейтинга.';
  end if;
  if p_player_key is not null then
    v_fingerprint := private.spire_fingerprint(p_player_key,p_verified);
  end if;
  with weekly as (
    select distinct on (r.player_id) r.player_id,r.hero,r.floor,r.win,r.score,r.finished_at,r.ascension,r.loadout
    from private.spire_runs r
    where p_period='week' and r.finished_at>=v_monday
    order by r.player_id,r.score desc,r.finished_at,r.run_id
  ), candidates as (
    select player_id,hero,floor,win,score,finished_at,ascension,loadout from public.daily_leaderboard
      where p_period='day' and run_date=v_today
    union all
    select player_id,hero,floor,win,score,finished_at,ascension,loadout from public.alltime_leaderboard where p_period='all'
    union all
    select player_id,hero,floor,win,score,finished_at,ascension,loadout from weekly
  ), top_list as (
    select c.*,private.spire_game_name(case when p.game_name_set then p.nickname end,p.fingerprint) as nickname,
      p.verified,p.true_ending,p.peak,coalesce(p.fingerprint=v_fingerprint,false) as me
    from candidates c join public.players p using(player_id)
    where not v_only or p.verified
    order by c.score desc,c.finished_at,c.player_id limit 50
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'name',nickname,'hero',hero,'floor',floor,'win',win,'score',score,'me',me,'verified',verified,
      'crown',true_ending,'peak',peak,'ascension',ascension,'loadout',loadout
    ) order by score desc,finished_at,player_id),'[]'::jsonb)
  into v_items from top_list;
  return jsonb_build_object('date',to_char(v_today,'YYYY-MM-DD'),'items',v_items);
end;
$$;

-- Совместимость с предыдущим именем внутренней функции.
create or replace function private.spire_board(p_period text, p_player_key text, p_verified boolean)
returns jsonb language sql stable set search_path = '' as $$
  select private.spire_leaderboard(p_period,p_player_key,p_verified);
$$;

-- Только эти функции опубликованы через /rest/v1/rpc/. Статус проверки задаётся самой функцией.
create or replace function public.submit_run_score(p_player_key text,p_run jsonb)
returns jsonb language sql volatile security definer set search_path = '' as $$
  select private.spire_submit(p_player_key,p_run,false,null);
$$;

create or replace function public.submit_telegram_score(p_player_key text,p_username text,p_run jsonb)
returns jsonb language sql volatile security definer set search_path = '' as $$
  select private.spire_submit(p_player_key,p_run,true,null);
$$;

create or replace function public.get_leaderboard(p_period text default 'day',p_player_key text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select private.spire_leaderboard(p_period,p_player_key,false);
$$;

create or replace function public.get_telegram_leaderboard(p_period text,p_player_key text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select private.spire_leaderboard(p_period,p_player_key,true);
$$;

create or replace function public.keepalive()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ok',exists(select 1 from private.spire_settings where singleton),
    'date',to_char(statement_timestamp() at time zone 'Europe/Moscow','YYYY-MM-DD'));
$$;

revoke all on function private.spire_number(jsonb,text,bigint,bigint), private.spire_daily_hero(bytea),
  private.spire_game_name(text,bytea), private.spire_fingerprint(text,boolean), private.spire_submit(text,jsonb,boolean,text),
  private.spire_board(text,text,boolean), private.spire_leaderboard(text,text,boolean), private.spire_loadout(jsonb),
  public.submit_run_score(text,jsonb), public.get_leaderboard(text,text), public.keepalive(),
  public.submit_telegram_score(text,text,jsonb), public.get_telegram_leaderboard(text,text)
  from public, anon, authenticated, service_role;
grant execute on function public.submit_run_score(text,jsonb) to anon, authenticated;
grant execute on function public.get_leaderboard(text,text), public.keepalive()
  to anon, authenticated, service_role;
grant execute on function public.submit_telegram_score(text,text,jsonb),
  public.get_telegram_leaderboard(text,text) to service_role;

-- После настройки Edge Function включить только подтверждённых игроков вручную:
-- update private.spire_settings set verified_only=true where singleton;
-- Вернуть гостевой рейтинг:
-- update private.spire_settings set verified_only=false where singleton;
notify pgrst, 'reload schema';
commit;
