-- PENUM PM บันทึกประชุม (PM 4.99.68): who may use the Edge Function "penum-meet" and how much each month.
-- Paste all of this into Supabase › SQL Editor › New query, then press Run. Safe to run again.
-- The API keys are NOT here: they are Edge Function secrets OPENAI_API_KEY (speech-to-text) and ANTHROPIC_API_KEY (summary).
-- Only devices signed in to a PENUM cloud company (pm_members, tools/pm-cloud-setup.sql) may use it, unless need_member is false.
-- Change the numbers in the "settings" section near the end and run that part again.

create table if not exists public.penum_meet_cfg(
  one boolean primary key default true check(one),
  on_ boolean not null default true,              -- false = recording summaries are switched off for everyone
  need_member boolean not null default true,      -- true = only members of a PENUM cloud company
  only_co uuid[] not null default '{}',           -- not empty = only these companies (uuid of pm_companies)
  min_co int not null default 1200,               -- minutes of audio per company per month (1200 = 20 hours)
  min_all int not null default 3000,              -- minutes of audio for the whole project per month
  sum_co int not null default 200);               -- summaries per company per month
alter table public.penum_meet_cfg enable row level security;
insert into public.penum_meet_cfg(one) values(true) on conflict do nothing;

create table if not exists public.penum_meet_use(
  month date not null,
  company text not null,                          -- company uuid, or 'dev:<user uuid>' when need_member is false and the device has none
  sec bigint not null default 0,
  nsum int not null default 0,
  tin bigint not null default 0,
  tout bigint not null default 0,
  primary key(month,company));
-- no policies: these tables cannot be read or written directly with the public key
alter table public.penum_meet_use enable row level security;

create or replace function public.penum_meet_co(p_company uuid) returns text language plpgsql stable security definer set search_path=public as $$
declare c penum_meet_cfg; co uuid;
begin
  if auth.uid() is null then return null; end if;
  select * into c from penum_meet_cfg where one;
  if p_company is not null and exists(select 1 from pm_members where company_id=p_company and user_id=auth.uid()) then co:=p_company;
  else select company_id into co from pm_members where user_id=auth.uid() limit 1; end if;
  if co is null then return case when c.need_member then null else 'dev:'||auth.uid() end; end if;
  if cardinality(c.only_co)>0 and not co=any(c.only_co) then return null; end if;
  return co::text;
end $$;

-- the Edge Function calls this with the person's own sign-in before each part of audio (p_kind 'tx', p_sec seconds)
-- and before each summary (p_kind 'sum')
create or replace function public.penum_meet_take(p_company uuid, p_kind text, p_sec int default 0) returns json language plpgsql security definer set search_path=public as $$
declare c penum_meet_cfg; co text; m date:=date_trunc('month',current_date)::date; u penum_meet_use; tot bigint;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into c from penum_meet_cfg where one;
  if not coalesce(c.on_,false) then return json_build_object('ok',false,'why','off'); end if;
  co:=penum_meet_co(p_company);
  if co is null then return json_build_object('ok',false,'why','member'); end if;
  insert into penum_meet_use(month,company) values(m,co) on conflict do nothing;
  select * into u from penum_meet_use where month=m and company=co for update;
  if p_kind='sum' then
    if u.nsum>=c.sum_co then return json_build_object('ok',false,'why','sum','max',c.sum_co); end if;
    update penum_meet_use set nsum=nsum+1 where month=m and company=co;
    return json_build_object('ok',true);
  end if;
  select coalesce(sum(sec),0) into tot from penum_meet_use where month=m;
  if u.sec+greatest(p_sec,0)>c.min_co*60 then return json_build_object('ok',false,'why','month','max',c.min_co,'used',round(u.sec/60.0)); end if;
  if tot+greatest(p_sec,0)>c.min_all*60 then return json_build_object('ok',false,'why','all','max',c.min_all); end if;
  update penum_meet_use set sec=sec+greatest(p_sec,0) where month=m and company=co;
  return json_build_object('ok',true,'used',round((u.sec+greatest(p_sec,0))/60.0),'max',c.min_co);
end $$;

-- tokens of each summary (for the monthly look below)
create or replace function public.penum_meet_used(p_company uuid, p_in bigint, p_out bigint) returns void language plpgsql security definer set search_path=public as $$
declare co text:=penum_meet_co(p_company);
begin
  if co is null then return; end if;
  update penum_meet_use set tin=tin+greatest(0,coalesce(p_in,0)), tout=tout+greatest(0,coalesce(p_out,0))
   where month=date_trunc('month',current_date)::date and company=co;
end $$;

-- what the page shows: this month's minutes and summaries for the person's company, and the limits
create or replace function public.penum_meet_info(p_company uuid) returns json language plpgsql stable security definer set search_path=public as $$
declare c penum_meet_cfg; co text; u penum_meet_use;
begin
  select * into c from penum_meet_cfg where one;
  co:=penum_meet_co(p_company);
  if co is not null then select * into u from penum_meet_use where month=date_trunc('month',current_date)::date and company=co; end if;
  return json_build_object('on',coalesce(c.on_,false),'member',co is not null,'min',round(coalesce(u.sec,0)/60.0),'max',c.min_co,'nsum',coalesce(u.nsum,0),'maxsum',c.sum_co);
end $$;

revoke all on function public.penum_meet_co(uuid) from public;
revoke all on function public.penum_meet_take(uuid,text,int) from public;
revoke all on function public.penum_meet_used(uuid,bigint,bigint) from public;
revoke all on function public.penum_meet_info(uuid) from public;
grant execute on function public.penum_meet_take(uuid,text,int) to authenticated;
grant execute on function public.penum_meet_used(uuid,bigint,bigint) to authenticated;
grant execute on function public.penum_meet_info(uuid) to authenticated;

-- ---- settings (edit and run again) ----
update public.penum_meet_cfg set on_=true, need_member=true, min_co=1200, min_all=3000, sum_co=200 where one;

-- ---- this month's use (run on its own to look) ----
-- select company, round(sec/60.0) minutes, nsum summaries, tin tokens_in, tout tokens_out
--   from public.penum_meet_use where month=date_trunc('month',current_date)::date order by sec desc;
select 'บันทึกประชุมพร้อมแล้ว' as status, min_co as minutes_per_company, sum_co as summaries_per_company from public.penum_meet_cfg;
