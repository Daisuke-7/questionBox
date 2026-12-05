-- ============================================================
-- テトリス ランキング（1人1件＝自己ベストのみ保存）
-- ============================================================
create table if not exists public.tetris_scores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  score int not null check (score >= 0),
  achieved_at timestamptz not null default now()
);

-- RLSを有効化し、ポリシーは作らない＝画面から直接は誰も読み書きできない
-- （必ず下の関数を通す。user_idとニックネームが結び付いて見えるのを防ぐため）
alter table public.tetris_scores enable row level security;

-- スコア登録：自己ベストを超えたときだけ更新。更新したら true を返す
create or replace function public.submit_tetris_score(p_score int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old int;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  if p_score is null or p_score < 0 or p_score > 10000000 then
    raise exception 'invalid score';
  end if;

  select score into v_old from public.tetris_scores where user_id = auth.uid();

  if v_old is null or p_score > v_old then
    insert into public.tetris_scores (user_id, score, achieved_at)
    values (auth.uid(), p_score, now())
    on conflict (user_id) do update
      set score = excluded.score, achieved_at = excluded.achieved_at;
    return true;
  end if;
  return false;
end;
$$;

-- ランキング取得：上位10件。ニックネームはプロフィールの現在の名前
create or replace function public.get_tetris_ranking()
returns table (rank_no int, nickname text, score int, achieved_at timestamptz, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  select
    (row_number() over (order by s.score desc, s.achieved_at asc))::int,
    coalesce(p.nickname, '名無しさん'),
    s.score,
    s.achieved_at,
    (s.user_id = auth.uid())
  from public.tetris_scores s
  left join public.profiles p on p.id = s.user_id
  order by s.score desc, s.achieved_at asc
  limit 10;
$$;

-- ログイン済みユーザーだけが実行できる
revoke execute on function public.submit_tetris_score(int) from public, anon;
revoke execute on function public.get_tetris_ranking() from public, anon;
grant execute on function public.submit_tetris_score(int) to authenticated;
grant execute on function public.get_tetris_ranking() to authenticated;
