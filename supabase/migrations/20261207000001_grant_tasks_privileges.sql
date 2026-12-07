-- RLS ポリシーだけではアクセスできないため、テーブル権限を付与する
grant select, insert, update, delete on public.tasks to anon, authenticated;
