create type public.app_role as enum ('admin','user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users view own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

insert into public.user_roles (user_id, role) select id, 'admin' from auth.users on conflict do nothing;

drop policy "Authenticated users can update team scores" on public.team_scores;
drop policy "Authenticated users can insert team scores" on public.team_scores;
drop policy "Authenticated users can delete activities" on public.activity_log;
drop policy "Authenticated users can insert activities" on public.activity_log;
create policy "Admins update team scores" on public.team_scores for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "Admins insert team scores" on public.team_scores for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "Admins delete activities" on public.activity_log for delete to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "Admins insert activities" on public.activity_log for insert to authenticated with check (public.has_role(auth.uid(),'admin') and auth.uid() = created_by);