-- Poultry Management System: initial schema (PostgreSQL / Supabase).
-- Applied by "npm run migrate". Never edit this file after it has been applied;
-- add a new numbered file (002_....sql) instead.

-- ---------------------------------------------------------------- users
create table users (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (length(trim(name)) > 0),
  email         text not null,
  password_hash text not null,
  role          text not null check (role in ('administrator', 'manager', 'attendant', 'finance', 'viewer')),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);
create unique index users_email_key on users (lower(email));

-- One row per login. The cookie holds a random token; only its SHA-256 hash is stored.
create table sessions (
  token_hash text primary key,
  user_id    uuid not null references users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_id_idx on sessions (user_id);

-- -------------------------------------------------------------- batches
-- Current age is calculated: age_at_arrival_weeks + weeks since arrival_date.
-- Birds alive = initial_count - sum(mortality_records.deaths).
create table batches (
  id                   uuid primary key default gen_random_uuid(),
  bird_type            text not null check (bird_type in ('Broilers', 'Layers', 'Noilers')),
  initial_count        integer not null check (initial_count > 0),
  arrival_date         date not null,
  age_at_arrival_weeks integer not null check (age_at_arrival_weeks >= 0),
  status               text not null default 'active' check (status in ('active', 'archived')),
  created_by           uuid references users (id) on delete set null,
  created_at           timestamptz not null default now()
);

-- A batch with records cannot be deleted (no "on delete cascade"); archive it instead.
create table mortality_records (
  id          uuid primary key default gen_random_uuid(),
  batch_id    uuid not null references batches (id),
  recorded_on date not null,
  deaths      integer not null check (deaths > 0),
  cause       text not null check (length(trim(cause)) > 0),
  created_by  uuid references users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index mortality_records_batch_idx on mortality_records (batch_id, recorded_on);

-- layers_alive_on_date is saved with the record so the production percentage
-- of an old entry does not change when birds die later.
create table egg_records (
  id                   uuid primary key default gen_random_uuid(),
  batch_id             uuid not null references batches (id),
  recorded_on          date not null,
  eggs                 integer not null check (eggs >= 0),
  layers_alive_on_date integer not null check (layers_alive_on_date > 0),
  created_by           uuid references users (id) on delete set null,
  created_at           timestamptz not null default now(),
  unique (batch_id, recorded_on),
  check (eggs <= layers_alive_on_date)
);

-- ------------------------------------------------------------- finance
-- Income and expenditure share one table so net profit is a single query.
create table transactions (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('income', 'expenditure')),
  recorded_on date not null,
  category    text not null check (length(trim(category)) > 0),
  amount      numeric(14, 2) not null check (amount > 0),
  created_by  uuid references users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index transactions_kind_date_idx on transactions (kind, recorded_on);

-- ------------------------------------------------------------ vaccines
-- The template: which vaccine is due at what age, per bird type.
create table vaccine_schedule (
  id           uuid primary key default gen_random_uuid(),
  bird_type    text not null check (bird_type in ('Broilers', 'Layers', 'Noilers')),
  due_age_days integer not null check (due_age_days >= 0),
  age_label    text not null,
  name         text not null,
  note         text not null default '',
  unique (bird_type, due_age_days, name)
);

-- A row exists only when that vaccine has been given to that batch.
create table batch_vaccinations (
  batch_id     uuid not null references batches (id) on delete cascade,
  vaccine_id   uuid not null references vaccine_schedule (id) on delete cascade,
  completed_on date not null default current_date,
  completed_by uuid references users (id) on delete set null,
  primary key (batch_id, vaccine_id)
);

-- ------------------------------------------------------- feed formulas
create table feed_formulas (
  id         uuid primary key default gen_random_uuid(),
  stage      text not null check (length(trim(stage)) > 0),
  age_range  text not null,
  created_at timestamptz not null default now()
);

create table formula_ingredients (
  id         uuid primary key default gen_random_uuid(),
  formula_id uuid not null references feed_formulas (id) on delete cascade,
  name       text not null check (length(trim(name)) > 0),
  percent    numeric(5, 2) not null check (percent > 0 and percent <= 100),
  sort_order integer not null default 0
);
create unique index formula_ingredients_name_key on formula_ingredients (formula_id, lower(name));

-- ------------------------------------------------------------ security
-- Supabase automatically exposes tables in the "public" schema through its own
-- REST API. Turning on row level security with no policies blocks that API
-- completely. The Node server is unaffected: it connects as the table owner.
alter table users               enable row level security;
alter table sessions            enable row level security;
alter table batches             enable row level security;
alter table mortality_records   enable row level security;
alter table egg_records         enable row level security;
alter table transactions        enable row level security;
alter table vaccine_schedule    enable row level security;
alter table batch_vaccinations  enable row level security;
alter table feed_formulas       enable row level security;
alter table formula_ingredients enable row level security;
