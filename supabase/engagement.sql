-- Run in the Supabase SQL editor as project owner.
begin;
create schema if not exists website_engagement;
revoke all on schema website_engagement from public, anon, authenticated;
create table if not exists website_engagement.totals (
  id boolean primary key default true check (id),
  views bigint not null default 0 check (views >= 0)
);
insert into website_engagement.totals (id) values (true) on conflict do nothing;
create table if not exists website_engagement.likes (
  visitor_id uuid primary key
);
revoke all on all tables in schema website_engagement from public, anon, authenticated;
create or replace function public.site_engagement(p_action text, p_id uuid, p_liked boolean default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_views bigint;
  v_likes bigint;
  v_liked boolean;
begin
  if p_id is null then raise exception 'Visitor ID required'; end if;
  -- Serialize updates so each response contains consistent counts.
  select views into v_views from website_engagement.totals where id = true for update;
  if p_action = 'view' then
    update website_engagement.totals set views = views + 1 where id = true returning views into v_views;
  elsif p_action = 'like' and p_liked is not null then
    if p_liked then
      insert into website_engagement.likes(visitor_id) values (p_id) on conflict do nothing;
    else
      delete from website_engagement.likes where visitor_id = p_id;
    end if;
  elsif p_action is distinct from 'read' then
    raise exception 'Invalid action';
  end if;
  select count(*) into v_likes from website_engagement.likes;
  select exists(select 1 from website_engagement.likes where visitor_id = p_id) into v_liked;
  return jsonb_build_object('views', v_views, 'likes', v_likes, 'liked', v_liked);
end;
$$;
revoke all on function public.site_engagement(text, uuid, boolean) from public;
grant execute on function public.site_engagement(text, uuid, boolean) to anon, authenticated;
commit;
-- Public counters are best-effort; browser UUIDs are not verified identities.
-- For production abuse resistance, add server-side rate limiting or CAPTCHA.
