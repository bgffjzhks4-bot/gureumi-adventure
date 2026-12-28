-- ============================================================
-- T07 Plan-Do-See 다이어리 2 : 테이블 + 행수준 접근제어(RLS)
-- Supabase SQL Editor에 그대로 붙여넣고 RUN.
-- 소유자(auth.uid())만 자기 행을 읽고/쓰게 강제한다 → 서버측 접근 제어.
-- ============================================================

-- 계획
create table if not exists pds_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  period_start date,
  period_end date,
  priority text default 'mid',
  success_criteria text,
  estimate_min int default 0,
  next_improvement text,
  history jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- 할 일
create table if not exists pds_todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid references pds_plans(id) on delete cascade,
  title text not null,
  due date,
  priority text default 'mid',
  tags text[] default '{}',
  estimate_min int default 0,
  status text default 'doing',
  deleted boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 실행 기록
create table if not exists pds_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  todo_id uuid references pds_todos(id) on delete cascade,
  start_at timestamptz,
  end_at timestamptz,
  actual_min int default 0,
  block_reason text,
  idempotency_key text,
  created_at timestamptz default now()
);
-- 중복 완료/기록 방지: 사용자별 idempotency_key 유니크
create unique index if not exists pds_runs_idem on pds_runs(user_id, idempotency_key);

-- 5일 관찰 기록(일차/규칙변경)
create table if not exists pds_obs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text,            -- start | day | rule_change
  label text,           -- '1일차' 등
  note text,
  metric_value numeric,
  created_at timestamptz default now()
);

-- ---- RLS 켜기 ----
alter table pds_plans enable row level security;
alter table pds_todos enable row level security;
alter table pds_runs  enable row level security;
alter table pds_obs   enable row level security;

-- ---- 정책: 본인 행만 (읽기/쓰기 모두) ----
drop policy if exists own_plans on pds_plans;
drop policy if exists own_todos on pds_todos;
drop policy if exists own_runs  on pds_runs;
drop policy if exists own_obs   on pds_obs;

create policy own_plans on pds_plans for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_todos on pds_todos for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_runs on pds_runs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_obs on pds_obs for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
