create table if not exists profiles (
  address text primary key,
  name text not null default '',
  bio text not null default '',
  avatar text,
  banner text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists follows (
  follower text not null references profiles (address),
  followee text not null references profiles (address),
  created_at timestamptz not null default now(),
  primary key (follower, followee)
);

create index if not exists follows_followee_idx on follows (followee);

create table if not exists callouts (
  id text primary key,
  author text not null references profiles (address),
  body text not null,
  token_id text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists callouts_expires_idx on callouts (expires_at);
create index if not exists callouts_author_idx on callouts (author, created_at desc);

create table if not exists callout_likes (
  callout_id text not null references callouts (id) on delete cascade,
  address text not null,
  primary key (callout_id, address)
);

create table if not exists used_proofs (
  sig text primary key,
  expires_at timestamptz not null
);
