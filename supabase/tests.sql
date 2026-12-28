-- Запустить в SQL Editor тестового проекта ПОСЛЕ schema.sql.
-- Операции откатываются. Как обычно в PostgreSQL, значения счётчика identity могут быть пропущены.
begin;
update private.spire_settings set verified_only=false where singleton;
do $test$
declare
  k text := encode(extensions.gen_random_bytes(32),'hex');
  guest_fp bytea := private.spire_fingerprint(k,false);
  guest_fallback text := 'Странник '||substr(encode(guest_fp,'hex'),1,6);
  member_fallback text := 'Странник '||substr(encode(private.spire_fingerprint(k,true),'hex'),1,6);
  started timestamptz := statement_timestamp() - interval '3 minutes';
  day_key text := to_char(started at time zone 'Europe/Moscow','YYYY-MM-DD');
  digest_bytes bytea := extensions.digest(day_key,'sha256');
  -- Независимый расчёт по восьми hex-цифрам, включая старшие биты.
  hero_index int := 1 + ((('x' || left(encode(digest_bytes,'hex'),8))::bit(32)::bigint % 8)::int);
  data jsonb := jsonb_build_object(
    'runId',gen_random_uuid(),'startedAt',floor(extract(epoch from started)*1000)::bigint,
    'date',day_key,'mode','daily','seed',encode(digest_bytes,'hex'),
    'hero',(array['keeper','chrono','alchemist','mech','pack','pirate','dragon','murloc'])[hero_index],'ascension',0,
    'act',1,'totalFloor',1,'won',false,'score',70,'trueEnding',false,'shards','[]'::jsonb,
    'stats',jsonb_build_object('fights',1,'elites',0,'bosses',0,'perfect',0));
  gear jsonb := '{"title":"armada","build":"bastion","deckSize":12,"cards":[{"id":"slam","gold":true,"triplet":false}],"relics":["charm","ironVeil"]}'::jsonb;
  sample jsonb := gear->'cards'->0;
  current_day text := to_char(statement_timestamp() at time zone 'Europe/Moscow','YYYY-MM-DD');
  period text;
  attempt jsonb;
  response jsonb;
  guest bigint;
  member_id bigint;
  protected_table text;
  db_role text;
begin
  if exists (select from public.players where not game_name_set) then
    raise exception 'Unmigrated profile';
  end if;
  if private.spire_game_name('  @  Ёж    и    ёлка-1_2   ',guest_fp) is distinct from 'Ёж и ёлка-1_2'
    or private.spire_game_name('А1',guest_fp) is distinct from 'А1'
    or private.spire_game_name(repeat('Щ',24),guest_fp) is distinct from repeat('Щ',24)
    or private.spire_game_name('23',guest_fp) is distinct from '23' then
    raise exception 'Invalid normalization of a game name';
  end if;
  if exists(select from unnest(array[null,'','Я',' @x ',' _- ','@@Лис','@ @Лис','А.Б',
    'www.test','t.me/test','fooHTTPbar','https','Зов<>','🦊 Ёж','Игрок!',repeat('Я',25),
    E'рыба\nкит',E'\tЛис',U&'Ё\200Bж',U&'Ё\202Eж',U&'Ё\00A0ж']) bad(value)
    where private.spire_game_name(bad.value,guest_fp) is distinct from guest_fallback) then
    raise exception 'Unsafe nickname accepted';
  end if;
  if exists (select from public.players where not (hero_ascension ?& array['pack','pirate','dragon','murloc'])) then
    raise exception 'Missing hero migration';
  end if;
  if exists (
    select from (values ('2026-01-01','dragon'),
      ('2026-01-02','pack'),
      ('2026-01-03','keeper'),
      ('2026-01-04','mech'),
      ('2026-01-06','chrono'),
      ('2026-01-10','murloc'),
      ('2026-01-20','pirate'),
      ('2026-01-26','alchemist')) as dates(day,hero)
    where private.spire_daily_hero(extensions.digest(day,'sha256')) is distinct from hero
  ) then raise exception 'Daily schedule differs from the client'; end if;
  foreach db_role in array array['anon','authenticated'] loop
    foreach protected_table in array array['public.players','public.daily_leaderboard','public.alltime_leaderboard',
                                          'private.spire_settings','private.spire_runs','private.spire_limits'] loop
      if has_table_privilege(db_role,protected_table,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
        or not (select relrowsecurity from pg_catalog.pg_class where oid=protected_table::regclass) then
        raise exception 'Unexpected privilege or missing RLS on %',protected_table;
      end if;
    end loop;
    if has_function_privilege(db_role,'public.submit_telegram_score(text,text,jsonb)','EXECUTE')
       or has_function_privilege(db_role,'public.get_telegram_leaderboard(text,text)','EXECUTE')
       or has_function_privilege(db_role,'private.spire_submit(text,jsonb,boolean,text)','EXECUTE')
       or has_function_privilege(db_role,'private.spire_game_name(text,bytea)','EXECUTE')
       or has_function_privilege(db_role,'private.spire_loadout(jsonb)','EXECUTE')
       or has_function_privilege(db_role,'private.spire_leaderboard(text,text,boolean)','EXECUTE')
       or has_function_privilege(db_role,'private.spire_board(text,text,boolean)','EXECUTE')
       or has_function_privilege(db_role,'private.spire_daily_hero(bytea)','EXECUTE') then
      raise exception 'Excessive privileges for %',db_role;
    end if;
  end loop;

  if to_regclass('public.daily_spire_player') is null then
    raise exception 'Missing daily_spire_player';
  end if;
  -- Разрешены достижимые границы, неизвестная ветка и старые записи.
  if private.spire_loadout('null') is not null or private.spire_loadout(null) is not null or
      private.spire_loadout('{"build":null,"deckSize":0,"cards":[],"relics":[]}') is null then
    raise exception 'Missing or empty loadout mishandled';
  end if;
  attempt := jsonb_build_object('build',repeat('A',40),'deckSize',999,
    'cards',array_fill(sample,array[4]),'relics',array_fill(repeat('X',40),array[24]));
  if private.spire_loadout(attempt) is distinct from attempt then
    raise exception 'Maximum loadout was truncated';
  end if;
  foreach attempt in array array[
    '[]'::jsonb, '"build"'::jsonb, '{}'::jsonb,
    gear || '{"title":null}', gear || '{"title":1}', gear || '{"title":"<svg>"}',
    gear || '{"title":"secret"}', gear || jsonb_build_object('title',repeat('X',41)),
    gear - 'build', gear || '{"build":1}', gear || '{"build":"a-b"}',
    gear || jsonb_build_object('build',repeat('a',41)),
    gear || '{"deckSize":"2"}', gear || '{"deckSize":0}', gear || '{"deckSize":1000}',
    gear || '{"deckSize":true}', gear || '{"deckSize":2.5}', gear || '{"nickname":"hidden"}',
    gear || '{"cards":{}}', gear || '{"cards":[null]}', gear || '{"cards":["slam"]}',
    gear || jsonb_build_object('cards',array_fill(sample,array[5])),
    gear || jsonb_build_object('cards',jsonb_build_array(sample - 'triplet')),
    gear || jsonb_build_object('cards',jsonb_build_array(sample || '{"triplet":0}')),
    gear || jsonb_build_object('cards',jsonb_build_array(sample || '{"gold":"true"}')),
    gear || jsonb_build_object('cards',jsonb_build_array(sample || '{"id":"<style>"}')),
    gear || jsonb_build_object('cards',jsonb_build_array(sample || '{"extra":true}')),
    gear || '{"relics":null}', gear || '{"relics":[1]}', gear || '{"relics":[""]}',
    gear || '{"relics":["неизвестно"]}', gear || '{"relics":["<script>"]}',
    gear || jsonb_build_object('relics',array_fill('charm'::text,array[25]))
  ] loop
    begin
      perform public.submit_run_score(k,data || jsonb_build_object('loadout',attempt));
      raise exception 'Invalid loadout passed validation %',attempt;
    exception when sqlstate 'PT400' then null;
    end;
  end loop;

  foreach attempt in array array[
    data || '{"score":9999}'::jsonb,
    data || jsonb_build_object('seed',repeat('0',64)),
    data || jsonb_build_object('hero',case when data->>'hero'='pack' then 'mech' else 'pack' end),
    data || '{"mode":"normal","hero":"unknown"}'::jsonb,
    data || '{"ascension":1}'::jsonb,
    data || '{"act":3}'::jsonb,
    data || '{"shards":["elite"]}'::jsonb,
    data || '{"trueEnding":true}'::jsonb,
    data || '{"shards":["shop","shop"]}'::jsonb,
    data || '{"startedAt":0}'::jsonb
  ] loop
    begin
      perform public.submit_run_score(k,attempt);
      raise exception 'Invalid score passed validation';
    exception when sqlstate 'PT400' then null;
    end;
  end loop;
  data := data || jsonb_build_object('displayName',' @  Ёж   Звонарь  ');
  response := public.submit_run_score(k,data);
  if response <> '{"ok":true,"duplicate":false,"verified":false,"score":70}'::jsonb then
    raise exception 'Guest score mismatch';
  end if;
  if public.submit_run_score(k,data)->>'duplicate' <> 'true' then
    raise exception 'Retry was not idempotent';
  end if;
  select player_id into strict guest from public.players
    where fingerprint=guest_fp and not verified and nickname='Ёж Звонарь' and game_name_set;
  -- Имя без @ тоже могло прийти из Telegram. Даже до подмены значения
  -- на диске старую строку нельзя вернуть в публичном рейтинге.
  update public.players set nickname='Личное имя',game_name_set=false where player_id=guest;
  if not exists(select from jsonb_array_elements(public.get_leaderboard('all',k)->'items') row_data
    where row_data->>'me'='true' and row_data->>'name'=guest_fallback and row_data->>'score'='70') then
    raise exception 'Legacy profile was not anonymized';
  end if;

  if not exists(select from public.players where player_id=guest and
    hero_ascension='{"keeper":0,"chrono":0,"alchemist":0,"mech":0,"pirate":0,"dragon":0,"pack":0,"murloc":0}'::jsonb) then
    raise exception 'New profiles must start with eight zeroes';
  end if;
  if not exists(select from private.spire_runs where player_id=guest and loadout is null) or
     not exists(select from jsonb_array_elements(public.get_leaderboard('all',k)->'items') row_data
       where row_data->>'me'='true' and row_data->'loadout'='null'::jsonb) then
    raise exception 'Legacy result lost';
  end if;
  begin
    perform public.submit_run_score(k,data || jsonb_build_object('loadout',gear));
    raise exception 'Reuse of a run ID with another loadout';
  exception when sqlstate 'PT409' then null;
  end;
  begin
    perform public.submit_run_score(k,data || '{"score":120,"totalFloor":2}'::jsonb);
    raise exception 'Run ID was reused';
  exception when sqlstate 'PT409' then null;
  end;
  begin
    perform public.submit_run_score(k,data || jsonb_build_object('runId',gen_random_uuid()));
    raise exception 'Rate limiter did not fire';
  exception when sqlstate 'PT429' then null;
  end;
  update public.players set last_result_at=null where player_id=guest;
  perform public.submit_run_score(k,data || jsonb_build_object('runId',gen_random_uuid(),'totalFloor',2,'score',120,'loadout',gear,'displayName',42));
  if not exists(select from public.players where player_id=guest and nickname=guest_fallback) then
    raise exception 'Numeric JSON value accepted as displayName';
  end if;
  update public.players set last_result_at=null where player_id=guest;
  perform public.submit_run_score(k,data || jsonb_build_object('runId',gen_random_uuid(),'displayName','Лис-7'));
  if public.submit_run_score(k,data || '{"displayName":"Старый псевдоним"}'::jsonb)->>'duplicate'<>'true' then
    raise exception 'A changed display name broke idempotency';
  end if;
  if not exists(select 1 from public.daily_leaderboard where player_id=guest and run_date=day_key::date and score=120 and loadout=gear)
     or not exists(select 1 from public.alltime_leaderboard where player_id=guest and score=120 and loadout=gear)
     or not exists(select from private.spire_runs where player_id=guest and score=120 and loadout=gear)
     or not exists(select 1 from public.players where player_id=guest and runs=3 and not true_ending) then
    raise exception 'Daily or all-time best, or deduplication failed';
  end if;

  foreach period in array array['day','week','all'] loop
    -- В первые три минуты суток тестовый поход начался вчера.
    if period='day' and day_key<>current_day then continue; end if;
    if not exists(select from jsonb_array_elements(public.get_leaderboard(period,k)->'items') row_data
                  where row_data->>'me'='true' and row_data->'loadout'=gear and row_data->>'score'='120'
                    and row_data->>'name'='Лис-7') then
      raise exception 'Wrong loadout in % ranking', period;
    end if;
  end loop;
  update private.spire_settings set verified_only=true where singleton;
  begin
    perform public.submit_run_score(k,data);
    raise exception 'Guest submitted while verified_only enabled';
  exception when sqlstate 'PT403' then null;
  end;

  -- Все три осколка, 4 победы над боссами, 20 боёв, 1 элита, 2 чистые победы.
  attempt := data || jsonb_build_object('mode','normal','hero','pack','act',4,'totalFloor',46,
    'shards','["shop","elite","rest"]'::jsonb,'trueEnding',true,'won',true,'score',4630,
    'stats',jsonb_build_object('fights',20,'elites',1,'bosses',4,'perfect',2));
  begin
    perform public.submit_telegram_score(k,null,attempt || '{"shards":["shop","elite"]}'::jsonb);
    raise exception 'Secret ending without three shards';
  exception when sqlstate 'PT400' then null;
  end;
  response := public.submit_telegram_score(k,':Личное имя',attempt - 'displayName');
  if response->>'verified'<>'true' then raise exception 'Verified score rejected'; end if;
  select player_id into strict member_id from public.players
    where fingerprint=private.spire_fingerprint(k,true) and verified and true_ending and nickname=member_fallback;
  if member_id=guest then raise exception 'Guest identity collision'; end if;
  update public.players set last_result_at=null where player_id=member_id;
  perform public.submit_telegram_score(k,'private_nick',data || jsonb_build_object('runId',gen_random_uuid(),'displayName','  @Орбита   18 '));
  if not exists(select 1 from public.players where player_id=member_id and true_ending and runs=2 and nickname='Орбита 18'
    and hero_ascension='{"keeper":0,"chrono":0,"alchemist":0,"mech":0,"pirate":0,"dragon":0,"pack":1,"murloc":0}'::jsonb) then
    raise exception 'Crown was not preserved';
  end if;
  if exists(select 1 from jsonb_array_elements(public.get_leaderboard('all',k)->'items') row_data
            where row_data->>'verified'='false' or row_data->>'me'='true') then
    raise exception 'Guest bypassed verified-only rankings';
  end if;
  if not exists(select 1 from jsonb_array_elements(public.get_telegram_leaderboard('week',k)->'items') row_data
               where row_data->>'me'='true' and row_data->>'hero'='pack' and row_data->>'crown'='true' and row_data->>'score'='4630') then
    raise exception 'Verified weekly rank mismatch';
  end if;
  foreach period in array array['day','week','all'] loop
    if period='day' and day_key<>current_day then continue; end if;
    if not exists(select from jsonb_array_elements(public.get_telegram_leaderboard(period,k)->'items') row_data
                  where row_data->>'me'='true' and row_data->>'name'='Орбита 18') then
      raise exception 'Verified game name missing in % ranking', period;
    end if;
  end loop;
  -- XV: первый босс Цитадели ещё не завершает поход, даже с тремя осколками.
  attempt := data || jsonb_build_object('runId',gen_random_uuid(),'mode','normal','hero','pirate',
    'ascension',15,'act',3,'totalFloor',45,'won',false,'score',8400,
    'shards','["shop","elite","rest"]'::jsonb,
    'stats',jsonb_build_object('fights',19,'elites',1,'bosses',3,'perfect',2));
  update public.players set last_result_at=null where player_id=member_id;
  perform public.submit_telegram_score(k,'spire_member',attempt);
  if exists(select from public.players where player_id=member_id and peak) then
    raise exception 'Lost XV attempt granted peak';
  end if;
  foreach response in array array[
    attempt || '{"ascension":16}'::jsonb,
    attempt || '{"ascension":-1}'::jsonb,
    attempt || '{"won":true,"score":10900,"shards":[]}'::jsonb,
    attempt || '{"act":4}'::jsonb,
    attempt || '{"act":4,"totalFloor":46,"trueEnding":true,"won":true,"score":11575,
                 "stats":{"fights":20,"elites":1,"bosses":4,"perfect":2}}'::jsonb,
    attempt || '{"totalFloor":47}'::jsonb,
    attempt || '{"mode":"daily"}'::jsonb,
    attempt || '{"totalFloor":46,"ascension":14}'::jsonb,
    attempt || '{"score":32501}'::jsonb
  ] loop
    begin
      perform public.submit_telegram_score(k,'spire_member',response);
      raise exception 'Invalid XV result accepted';
    exception when sqlstate 'PT400' then null;
    end;
  end loop;
  -- Обычная победа на XV — четыре босса за 46 этажей.
  attempt := attempt || jsonb_build_object('runId',gen_random_uuid(),'totalFloor',46,
    'shards','[]'::jsonb,'won',true,'score',11575,
    'stats',jsonb_build_object('fights',20,'elites',1,'bosses',4,'perfect',2));
  update public.players set last_result_at=null where player_id=member_id;
  perform public.submit_telegram_score(k,'spire_member',attempt);
  if not exists(select from public.players where player_id=member_id and peak and true_ending
    and (hero_ascension->>'pirate')::int=15 and (hero_ascension->>'pack')::int=1
    and (select count(*) from jsonb_each_text(hero_ascension) v where v.value='0')=6) then
    raise exception 'Peak, crown or individual ascension record missing';
  end if;
  -- Победа над Архонтом на XV — 47 этажей и пять боссов.
  gear := '{"build":"broadside","deckSize":23,"cards":[{"id":"paidShot","gold":true,"triplet":true}],"relics":["brassFuse"]}'::jsonb;
  attempt := attempt || jsonb_build_object('runId',gen_random_uuid(),'act',4,'totalFloor',47,
    'shards','["shop","elite","rest"]'::jsonb,'trueEnding',true,'score',12250,'loadout',gear,
    'stats',jsonb_build_object('fights',21,'elites',1,'bosses',5,'perfect',2));
  update public.players set last_result_at=null where player_id=member_id;
  perform public.submit_telegram_score(k,'spire_member',attempt);
  update public.players set last_result_at=null where player_id=member_id;
  perform public.submit_telegram_score(k,'spire_member',data || jsonb_build_object('runId',gen_random_uuid()));
  if not exists(select from jsonb_array_elements(public.get_telegram_leaderboard('all',k)->'items') row_data
    where row_data->>'me'='true' and row_data->>'crown'='true' and row_data->>'peak'='true'
      and row_data->>'hero'='pirate' and row_data->>'ascension'='15' and row_data->>'floor'='47' and row_data->>'score'='12250'
      and row_data->'loadout'=gear) then
    raise exception 'Peak not retained after daily run';
  end if;
  -- Победа Вождя меняет только его ступень. Титул и реликвия попадают в рейтинг.
  gear := '{"title":"surf","build":"handbuff","deckSize":10,"cards":[],"relics":["conch"]}'::jsonb;
  attempt := attempt || jsonb_build_object('runId',gen_random_uuid(),'hero','murloc','loadout',gear,
    'score',12325,'stats',jsonb_build_object('fights',21,'elites',1,'bosses',5,'perfect',3));
  update public.players set last_result_at=null where player_id=member_id;
  perform public.submit_telegram_score(k,null,attempt);
  if not exists(select from public.players where player_id=member_id
    and hero_ascension @> '{"murloc":15,"pirate":15,"pack":1}'::jsonb)
     or not exists(select from public.alltime_leaderboard where player_id=member_id and hero='murloc' and loadout=gear)
     or not exists(select from private.spire_runs where player_id=member_id and hero='murloc' and score=12325) then
    raise exception 'Missing Murloc win, loadout or individual ascension';
  end if;
end;
$test$;

set local role anon;
select public.keepalive();
select public.get_leaderboard('day');
reset role;
set local role service_role;
select public.get_leaderboard('day',repeat('0',64));
reset role;
rollback;
