create table if not exists public.profile_stats (
  id smallint primary key,
  views bigint not null default 0,
  likes bigint not null default 0,
  constraint only_profile_stats_row check (id = 1)
);

insert into public.profile_stats (id, views, likes)
values (1, 0, 0)
on conflict (id) do nothing;

alter table public.profile_stats enable row level security;

create or replace function public.get_profile_stats()
returns table (views bigint, likes bigint)
language sql
security definer
set search_path = public
as $$
  select s.views, s.likes
  from public.profile_stats s
  where s.id = 1;
$$;

create or replace function public.increment_profile_views()
returns table (views bigint, likes bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profile_stats (id, views, likes)
  values (1, 1, 0)
  on conflict (id) do update
  set views = public.profile_stats.views + 1;

  return query
  select s.views, s.likes
  from public.profile_stats s
  where s.id = 1;
end;
$$;

create or replace function public.increment_profile_likes()
returns table (views bigint, likes bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profile_stats
  set likes = likes + 1
  where id = 1;

  return query
  select s.views, s.likes
  from public.profile_stats s
  where s.id = 1;
end;
$$;

create or replace function public.decrement_profile_likes()
returns table (views bigint, likes bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profile_stats
  set likes = greatest(likes - 1, 0)
  where id = 1;

  return query
  select s.views, s.likes
  from public.profile_stats s
  where s.id = 1;
end;
$$;

revoke all on function public.get_profile_stats() from public;
revoke all on function public.increment_profile_views() from public;
revoke all on function public.increment_profile_likes() from public;
revoke all on function public.decrement_profile_likes() from public;

grant execute on function public.get_profile_stats() to anon, authenticated;
grant execute on function public.increment_profile_views() to anon, authenticated;
grant execute on function public.increment_profile_likes() to anon, authenticated;
grant execute on function public.decrement_profile_likes() to anon, authenticated;
