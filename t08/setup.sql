-- ============================================================
-- T08 WebAuthn(패스키) 테이블 + 권한
-- Supabase SQL Editor에 붙여넣고 RUN. (Edge Function은 webauthn/index.ts)
-- RLS는 켜되 anon/authenticated 정책 없음 → 클라이언트 직접 접근 차단.
-- Edge Function은 service_role 로 접근(아래 GRANT), 인가는 함수가 세션으로 처리.
-- ============================================================

create table if not exists pk_users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  created_at timestamptz default now()
);
create table if not exists pk_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references pk_users(id) on delete cascade,
  credential_id text unique not null,   -- base64url
  public_key text not null,             -- base64url (공개키만 저장, 개인키는 저장 안 함)
  counter bigint default 0,
  name text,
  created_at timestamptz default now()
);
create table if not exists pk_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references pk_users(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);
create table if not exists pk_challenges (
  id uuid primary key default gen_random_uuid(),
  username text,
  challenge text not null,
  kind text,                 -- reg | auth
  used boolean default false,-- 일회용 챌린지
  created_at timestamptz default now()
);
create table if not exists pk_sessions (
  token text primary key,
  user_id uuid references pk_users(id) on delete cascade,
  created_at timestamptz default now(),
  expires_at timestamptz
);

-- RLS 켜고 정책 없음 → anon/authenticated(= 브라우저의 publishable 키) 직접 접근 차단
alter table pk_users enable row level security;
alter table pk_credentials enable row level security;
alter table pk_items enable row level security;
alter table pk_challenges enable row level security;
alter table pk_sessions enable row level security;

-- Edge Function(service_role)만 접근 가능하도록 권한 부여
grant usage on schema public to service_role;
grant select, insert, update, delete on pk_users, pk_credentials, pk_items, pk_challenges, pk_sessions to service_role;
