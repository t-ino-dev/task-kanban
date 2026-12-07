create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  created_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

-- 認証導入までの暫定措置: anon / authenticated に全操作を許可する
create policy "tasks_select_all" on public.tasks for select to anon, authenticated using (true);
create policy "tasks_insert_all" on public.tasks for insert to anon, authenticated with check (true);
create policy "tasks_update_all" on public.tasks for update to anon, authenticated using (true) with check (true);
create policy "tasks_delete_all" on public.tasks for delete to anon, authenticated using (true);
