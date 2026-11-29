-- PENUM PM กล่องรับเอกสาร (document inbox, PM 4.99.93): ready-made document sets (.penfiles) sent to a company's PM, which the
-- company accepts into a project's แฟ้มเอกสารโครงการ with one click. Paste all of this into Supabase › SQL Editor › New query,
-- then press Run. Safe to run again.
--
-- How it stays private: PM makes a key pair (ECDH P-256) and keeps the private half in the company's own data. The box address
-- that PM shows is only the public half, like an e-mail address: whoever has it can drop a set in, nobody can read one.
-- A sender (tools/inbox-send.mjs) encrypts each set for that address (AES-GCM with a key only PM can work out), so ORIEN's
-- database holds sealed parts and sees only sizes and times. b is the first 16 bytes of sha256(public key) in hex, r is a random
-- token only PM knows (stored here as its sha256): PM needs it to list, read or delete what is in its box.
-- Limits: 30 sets waiting per box, 40 parts of 2 MB per set (about 60 MB of files), sets are removed after 30 days, and the
-- whole inbox stops taking new sets at 150 MB (the free database is shared with the link codes, feedback and licences).
create table if not exists public.pm_inbox_box(
  b text primary key,
  r text not null,
  at timestamptz not null default now());
create table if not exists public.pm_inbox(
  b text not null references public.pm_inbox_box(b) on delete cascade,
  id text not null,
  epk text not null,
  iv text not null,
  meta text not null,
  n int not null,
  size bigint not null default 0,
  at timestamptz not null default now(),
  primary key(b,id));
create table if not exists public.pm_inbox_part(
  b text not null,
  id text not null,
  i int not null,
  ct text not null,
  primary key(b,id,i),
  foreign key(b,id) references public.pm_inbox(b,id) on delete cascade);
-- no policies at all: only the functions below read or write them
alter table public.pm_inbox_box enable row level security;
alter table public.pm_inbox enable row level security;
alter table public.pm_inbox_part enable row level security;

create or replace function public.pm_inbox_h(p text) returns text language sql immutable as
$$ select encode(sha256(convert_to(coalesce(p,''),'UTF8')),'hex') $$;
create or replace function public.pm_inbox_ok(p_b text, p_r text) returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from pm_inbox_box where b=p_b and r=pm_inbox_h(p_r)) $$;

-- PM makes its box (again with the same token is fine)
create or replace function public.pm_inbox_new(p_b text, p_r text) returns boolean language plpgsql security definer set search_path=public as $$
begin
  if coalesce(p_b,'')!~'^[0-9a-f]{32}$' or coalesce(p_r,'')!~'^[A-Za-z0-9_-]{24,64}$' then raise exception 'bad entry'; end if;
  if (select count(*) from pm_inbox_box)>=20000 then raise exception 'full'; end if;
  insert into pm_inbox_box(b,r) values(p_b,pm_inbox_h(p_r)) on conflict(b) do nothing;
  if not pm_inbox_ok(p_b,p_r) then raise exception 'taken'; end if;
  return true;
end $$;

-- a sender starts a set: who it is for, the sender's public key, and the sealed list of what is in it
create or replace function public.pm_inbox_put(p_b text, p_id text, p_epk text, p_iv text, p_meta text, p_n int, p_size bigint) returns timestamptz
language plpgsql security definer set search_path=public as $$
declare t timestamptz:=now();
begin
  if coalesce(p_id,'')!~'^[0-9a-f]{32}$' or coalesce(p_epk,'')!~'^[A-Za-z0-9_-]{80,100}$' or coalesce(p_iv,'')!~'^[A-Za-z0-9_-]{16}$'
    or coalesce(p_meta,'')!~'^[A-Za-z0-9_.-]+$' or length(p_meta) not between 24 and 40000 or coalesce(p_n,0) not between 1 and 40 then raise exception 'bad entry'; end if;
  if not exists(select 1 from pm_inbox_box where b=p_b) then raise exception 'no such box'; end if;
  delete from pm_inbox where b=p_b and at<now()-interval '30 days';
  if (select count(*) from pm_inbox where b=p_b)>=30 then raise exception 'box full'; end if;
  if pg_total_relation_size('public.pm_inbox_part')>150000000 then raise exception 'full'; end if;
  insert into pm_inbox(b,id,epk,iv,meta,n,size,at) values(p_b,p_id,p_epk,p_iv,p_meta,p_n,greatest(coalesce(p_size,0),0),t);
  return t;
end $$;

-- one sealed part of a set, within an hour of starting it
create or replace function public.pm_inbox_part_put(p_b text, p_id text, p_i int, p_ct text) returns boolean
language plpgsql security definer set search_path=public as $$
declare it pm_inbox;
begin
  select * into it from pm_inbox where b=p_b and id=p_id;
  if it is null or it.at<now()-interval '1 hour' then raise exception 'no such set'; end if;
  if coalesce(p_i,-1) not between 0 and it.n-1 or coalesce(p_ct,'')!~'^[A-Za-z0-9_-]+$' or length(p_ct)>2100000 then raise exception 'bad entry'; end if;
  insert into pm_inbox_part(b,id,i,ct) values(p_b,p_id,p_i,p_ct) on conflict do nothing;
  return true;
end $$;

-- PM: the sets that came in whole (sets left half-sent for a day, and anything older than 30 days, are removed)
create or replace function public.pm_inbox_list(p_b text, p_r text) returns json language plpgsql security definer set search_path=public as $$
begin
  if not pm_inbox_ok(p_b,p_r) then raise exception 'not this box'; end if;
  delete from pm_inbox x where x.b=p_b and (x.at<now()-interval '30 days' or (x.at<now()-interval '1 day'
    and (select count(*) from pm_inbox_part p where p.b=x.b and p.id=x.id)<x.n));
  return coalesce((select json_agg(json_build_object('id',x.id,'epk',x.epk,'iv',x.iv,'meta',x.meta,'n',x.n,'size',x.size,'at',x.at) order by x.at)
    from pm_inbox x where x.b=p_b and (select count(*) from pm_inbox_part p where p.b=x.b and p.id=x.id)=x.n),'[]'::json);
end $$;
create or replace function public.pm_inbox_get(p_b text, p_r text, p_id text, p_i int) returns text language plpgsql stable security definer set search_path=public as $$
begin
  if not pm_inbox_ok(p_b,p_r) then raise exception 'not this box'; end if;
  return (select ct from pm_inbox_part where b=p_b and id=p_id and i=p_i);
end $$;
create or replace function public.pm_inbox_del(p_b text, p_r text, p_id text) returns boolean language plpgsql security definer set search_path=public as $$
begin
  if not pm_inbox_ok(p_b,p_r) then raise exception 'not this box'; end if;
  delete from pm_inbox where b=p_b and id=p_id;
  return true;
end $$;
-- PM: a new address (เปลี่ยนที่อยู่กล่อง): the old box and what is still in it go
create or replace function public.pm_inbox_drop(p_b text, p_r text) returns boolean language plpgsql security definer set search_path=public as $$
begin
  if not pm_inbox_ok(p_b,p_r) then raise exception 'not this box'; end if;
  delete from pm_inbox_box where b=p_b;
  return true;
end $$;

revoke all on function public.pm_inbox_h(text), public.pm_inbox_ok(text,text) from public, anon, authenticated;
revoke all on function public.pm_inbox_new(text,text), public.pm_inbox_put(text,text,text,text,text,int,bigint), public.pm_inbox_part_put(text,text,int,text),
  public.pm_inbox_list(text,text), public.pm_inbox_get(text,text,text,int), public.pm_inbox_del(text,text,text), public.pm_inbox_drop(text,text) from public;
grant execute on function public.pm_inbox_new(text,text), public.pm_inbox_put(text,text,text,text,text,int,bigint), public.pm_inbox_part_put(text,text,int,text),
  public.pm_inbox_list(text,text), public.pm_inbox_get(text,text,text,int), public.pm_inbox_del(text,text,text), public.pm_inbox_drop(text,text) to anon, authenticated;

select 'ตั้งค่ากล่องรับเอกสารเรียบร้อย' as "ผลลัพธ์", count(*) as "กล่องที่มีอยู่" from public.pm_inbox_box;
