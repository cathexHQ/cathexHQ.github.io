-- Unique display names. Empty names stay allowed. Later duplicates are cleared
-- so the index can be created; the profile row itself is kept.
with ranked as (
  select address,
         row_number() over (partition by lower(name) order by created_at, address) as n
  from profiles
  where name <> ''
)
update profiles
set name = ''
where address in (select address from ranked where n > 1);

create unique index if not exists profiles_name_lower_uidx
  on profiles (lower(name))
  where name <> '';

create table if not exists messages (
  id text primary key,
  sender text not null references profiles (address),
  recipient text not null references profiles (address),
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_pair_idx on messages (sender, recipient, created_at);
create index if not exists messages_inbox_idx on messages (recipient, created_at desc);

create table if not exists notifications (
  id text primary key,
  recipient text not null references profiles (address),
  kind text not null,
  actor text not null,
  ref text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists notifications_recipient_idx on notifications (recipient, created_at desc);

create table if not exists announcements (
  id text primary key,
  title text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists announcement_reads (
  announcement_id text not null references announcements (id),
  address text not null,
  primary key (announcement_id, address)
);

insert into announcements (id, title, body)
values (
  'cathex-notices',
  'CATHEX',
  'Follows and private messages show up here. This list is only yours.'
)
on conflict (id) do nothing;
