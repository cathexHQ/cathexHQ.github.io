alter table callouts add column if not exists parent_id text;
alter table callouts add column if not exists image text;
alter table callouts add column if not exists symbol text;
alter table callouts add column if not exists token_name text;
alter table callouts add column if not exists logo_url text;
alter table callouts add column if not exists position_supra text;
alter table callouts add column if not exists views integer not null default 0;
alter table callouts alter column expires_at drop not null;

create index if not exists callouts_parent_idx on callouts (parent_id);

create table if not exists callout_reposts (
  callout_id text not null references callouts (id) on delete cascade,
  address text not null,
  primary key (callout_id, address)
);
