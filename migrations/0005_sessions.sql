create table if not exists wallet_sessions (
  token_hash text primary key,
  address text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists wallet_sessions_address_idx on wallet_sessions (address);
