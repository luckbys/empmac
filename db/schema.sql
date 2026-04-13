-- Esquema inicial para SaaS de locação de empilhadeiras

create table companies (
  id uuid primary key,
  name text not null,
  cnpj text,
  created_at timestamptz default now()
);

create table users (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  client_id uuid,
  full_name text not null,
  email text unique not null,
  role text not null check (role in ('admin','operator','technician','client')),
  is_active boolean default true,
  created_at timestamptz default now()
);

create table clients (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  legal_name text not null,
  document text not null,
  primary_contact text,
  phone text,
  email text,
  address text,
  created_at timestamptz default now()
);

alter table users
  add constraint fk_users_client
  foreign key (client_id) references clients(id);

create table forklifts (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  code text not null,
  model text not null,
  manufacturer text,
  load_capacity_kg integer,
  fuel_type text,
  hourmeter integer default 0,
  year integer,
  serial_number text,
  status text not null check (status in ('available','rented','maintenance','inactive')),
  current_location text,
  notes text,
  created_at timestamptz default now(),
  unique (company_id, code)
);

create table contracts (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  client_id uuid not null references clients(id),
  forklift_id uuid not null references forklifts(id),
  start_date date not null,
  end_date date not null,
  monthly_value numeric(12,2) not null,
  hour_allowance integer,
  excess_hour_price numeric(10,2),
  status text not null check (status in ('active','closing','expired','finished')),
  auto_renew boolean default false,
  notes text,
  created_at timestamptz default now()
);

create unique index ux_contract_active_forklift
  on contracts (forklift_id)
  where status in ('active','closing');

create table maintenance_orders (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  forklift_id uuid not null references forklifts(id),
  client_id uuid references clients(id),
  opened_by_user_id uuid references users(id),
  assigned_technician_id uuid references users(id),
  title text not null,
  problem_report text not null,
  priority text not null check (priority in ('low','medium','high','critical')),
  status text not null check (status in ('open','in_progress','waiting_parts','completed')),
  opened_at timestamptz default now(),
  completed_at timestamptz
);

create table maintenance_logs (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  maintenance_order_id uuid not null references maintenance_orders(id) on delete cascade,
  service_description text,
  parts_replaced text,
  hourmeter_reading integer,
  performed_at timestamptz default now()
);

create table contract_hours (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  contract_id uuid not null references contracts(id) on delete cascade,
  reference_month date not null,
  worked_hours integer not null default 0,
  exceeded_hours integer not null default 0,
  created_at timestamptz default now(),
  unique(contract_id, reference_month)
);

create table notifications (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  user_id uuid references users(id),
  type text not null,
  title text not null,
  message text not null,
  is_read boolean default false,
  metadata jsonb,
  created_at timestamptz default now()
);

-- Regras de negócio via trigger (exemplo)
-- 1) Empilhadeira em manutenção não pode ficar disponível sem fechamento de OS
-- 2) Empilhadeira alugada não pode ter outro contrato ativo
-- 3) Alertas de revisão/contrato podem ser gerados por job diário
