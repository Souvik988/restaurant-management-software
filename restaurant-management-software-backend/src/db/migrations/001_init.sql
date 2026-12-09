-- Universal restaurant platform schema. Money is stored in paise (integer, 1/100 rupee).
-- Every business table carries org_id so one deployment can serve many clients.

create table orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique,
  legal_name text, gstin text, fssai text, phone text, email text, address text,
  currency text not null default 'INR', timezone text not null default 'Asia/Kolkata',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table outlets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null, code text not null, city text, address text, phone text,
  lat double precision, lng double precision,
  is_active boolean not null default true,
  opens_at text default '11:00', closes_at text default '23:30',
  delivery_radius_km numeric(5,1) not null default 6,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (org_id, code)
);

create table users (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  name text not null, email text not null, phone text,
  password_hash text not null, pin_hash text,
  role text not null check (role in ('owner','admin','manager','cashier','captain','chef','rider','accountant')),
  outlet_ids uuid[] not null default '{}', salary_paise int not null default 0,
  is_active boolean not null default true,
  last_login_at timestamptz, created_at timestamptz not null default now(),
  unique (org_id, email)
);
create table refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique, expires_at timestamptz not null, revoked boolean not null default false,
  created_at timestamptz not null default now()
);

-- Menu ------------------------------------------------------------------
create table menu_categories (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  name text not null, sort int not null default 0, is_active boolean not null default true
);
create table menu_items (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  category_id uuid references menu_categories(id) on delete set null,
  name text not null, description text, sku text,
  price_paise int not null check (price_paise >= 0), cost_paise int not null default 0 check (cost_paise >= 0),
  veg boolean not null default true, station text not null default 'Curry', prep_minutes int not null default 12,
  tax_rate numeric(5,2) not null default 5, tags text[] not null default '{}', image_url text,
  is_available boolean not null default true, sort int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index on menu_items (org_id, category_id);
create table outlet_items (
  outlet_id uuid not null references outlets(id) on delete cascade, item_id uuid not null references menu_items(id) on delete cascade,
  is_available boolean not null default true, price_override_paise int,
  primary key (outlet_id, item_id)
);
create table modifier_groups (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  item_id uuid not null references menu_items(id) on delete cascade,
  name text not null, required boolean not null default false, multi boolean not null default false
);
create table modifiers (
  id uuid primary key default gen_random_uuid(), group_id uuid not null references modifier_groups(id) on delete cascade,
  name text not null, price_paise int not null default 0
);

-- Inventory ---------------------------------------------------------------
create table vendors (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  name text not null, phone text, category text, lead_days int not null default 1, rating numeric(3,1) default 4.0,
  is_active boolean not null default true
);
create table ingredients (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  name text not null, unit text not null default 'kg', cost_paise int not null default 0,
  par_level numeric(12,3) not null default 0, vendor_id uuid references vendors(id) on delete set null,
  shelf_life_days int
);
create table recipes (
  item_id uuid not null references menu_items(id) on delete cascade, ingredient_id uuid not null references ingredients(id) on delete cascade,
  qty numeric(12,4) not null check (qty > 0), primary key (item_id, ingredient_id)
);
create table stock (
  outlet_id uuid not null references outlets(id) on delete cascade, ingredient_id uuid not null references ingredients(id) on delete cascade,
  qty numeric(14,3) not null default 0, primary key (outlet_id, ingredient_id)
);
create table stock_moves (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade, ingredient_id uuid not null references ingredients(id) on delete cascade,
  qty_delta numeric(14,3) not null, reason text not null check (reason in ('purchase','sale','wastage','count','transfer','return','opening')),
  ref text, note text, created_by uuid, created_at timestamptz not null default now()
);
create index on stock_moves (outlet_id, ingredient_id, created_at desc);
create table purchase_orders (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade, vendor_id uuid not null references vendors(id),
  status text not null default 'draft' check (status in ('draft','sent','received','cancelled')),
  total_paise int not null default 0, expected_on date, received_at timestamptz, created_by uuid, created_at timestamptz not null default now()
);
create table purchase_order_lines (
  id uuid primary key default gen_random_uuid(), po_id uuid not null references purchase_orders(id) on delete cascade,
  ingredient_id uuid not null references ingredients(id), qty numeric(14,3) not null check (qty > 0),
  unit_cost_paise int not null, received_qty numeric(14,3) not null default 0
);

-- Floor & customers --------------------------------------------------------
create table dining_tables (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade,
  name text not null, seats int not null default 4, section text default 'Main',
  status text not null default 'free' check (status in ('free','seated','eating','bill','cleaning','reserved')),
  x int default 0, y int default 0, unique (outlet_id, name)
);
create table customers (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  name text not null, phone text not null, email text, birthday date, tags text[] not null default '{}',
  wallet_paise int not null default 0, points int not null default 0, visits int not null default 0,
  spend_paise bigint not null default 0, last_order_at timestamptz, notes text,
  created_at timestamptz not null default now(), unique (org_id, phone)
);
create table reservations (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade, table_id uuid references dining_tables(id) on delete set null,
  customer_name text not null, phone text, party int not null default 2, at timestamptz not null,
  status text not null default 'booked' check (status in ('booked','seated','completed','no_show','cancelled')),
  notes text, created_at timestamptz not null default now()
);

-- Orders, KOT, payments -----------------------------------------------------
create table order_counters (outlet_id uuid not null references outlets(id) on delete cascade, day date not null, n int not null default 0, primary key (outlet_id, day));
create table coupons (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  code text not null, description text, type text not null check (type in ('percent','flat','free_delivery')),
  value int not null default 0, min_order_paise int not null default 0, max_discount_paise int,
  valid_from timestamptz, valid_to timestamptz, usage_limit int, used_count int not null default 0,
  per_customer_limit int, first_time_only boolean not null default false, channels text[] not null default '{}',
  is_active boolean not null default true, created_at timestamptz not null default now(), unique (org_id, code)
);
create table orders (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade,
  number int not null, business_day date not null default current_date,
  channel text not null default 'pos' check (channel in ('pos','qr','app','website','swiggy','zomato','ondc','magicpin','phone')),
  type text not null default 'dine_in' check (type in ('dine_in','takeaway','delivery')),
  status text not null default 'open' check (status in ('open','placed','accepted','preparing','ready','out_for_delivery','served','completed','cancelled')),
  table_id uuid references dining_tables(id) on delete set null, customer_id uuid references customers(id) on delete set null,
  guests int, server_id uuid, notes text, coupon_code text,
  subtotal_paise int not null default 0, discount_paise int not null default 0, service_paise int not null default 0,
  packing_paise int not null default 0, delivery_fee_paise int not null default 0, tax_paise int not null default 0,
  round_off_paise int not null default 0, total_paise int not null default 0, paid_paise int not null default 0,
  delivery_address jsonb, external_ref text, cancel_reason text, meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), closed_at timestamptz,
  unique (outlet_id, business_day, number)
);
create index on orders (org_id, created_at desc);
create index on orders (outlet_id, status);
create table kots (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade, order_id uuid not null references orders(id) on delete cascade,
  number int not null, station text not null,
  status text not null default 'new' check (status in ('new','cooking','ready','served','cancelled')),
  created_at timestamptz not null default now(), fired_at timestamptz, ready_at timestamptz, served_at timestamptz
);
create index on kots (outlet_id, status);
create table order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references orders(id) on delete cascade,
  item_id uuid references menu_items(id) on delete set null, kot_id uuid references kots(id) on delete set null,
  name text not null, station text not null default 'Curry', qty int not null check (qty > 0),
  price_paise int not null, cost_paise int not null default 0, tax_rate numeric(5,2) not null default 5,
  note text, modifiers jsonb not null default '[]'::jsonb, done boolean not null default false,
  voided boolean not null default false, void_reason text, created_at timestamptz not null default now()
);
create index on order_items (order_id);
create index on order_items (item_id);
create table payments (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  method text not null check (method in ('cash','card','upi','wallet','online','credit','other')),
  amount_paise int not null check (amount_paise > 0), reference text,
  status text not null default 'captured' check (status in ('pending','captured','failed','refunded')),
  created_at timestamptz not null default now()
);
create table refunds (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  order_id uuid not null references orders(id) on delete cascade,
  amount_paise int not null check (amount_paise > 0), reason text not null, to_wallet boolean not null default false,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid, decided_at timestamptz, note text, created_at timestamptz not null default now()
);

-- Delivery ----------------------------------------------------------------
create table riders (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid references outlets(id) on delete set null,
  name text not null, phone text not null, vehicle text default 'Bike',
  status text not null default 'offline' check (status in ('offline','available','busy','pending_approval')),
  cash_held_paise int not null default 0, rating numeric(3,1) default 4.5, lat double precision, lng double precision,
  created_at timestamptz not null default now()
);
create table deliveries (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  order_id uuid not null unique references orders(id) on delete cascade, rider_id uuid references riders(id) on delete set null,
  status text not null default 'unassigned' check (status in ('unassigned','assigned','picked_up','delivered','failed')),
  distance_km numeric(6,2), fee_paise int not null default 0, cod_paise int not null default 0,
  eta_at timestamptz, assigned_at timestamptz, picked_at timestamptz, delivered_at timestamptz
);
create table zones (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade,
  name text not null, pincodes text[] not null default '{}', radius_km numeric(5,1), polygon jsonb,
  fee_paise int not null default 0, min_order_paise int not null default 0, eta_min int not null default 35,
  is_active boolean not null default true
);

-- Growth ------------------------------------------------------------------
create table wallet_tx (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  amount_paise int not null, kind text not null check (kind in ('credit','debit','refund','reward','spend','expiry')),
  note text, ref text, balance_after_paise int not null, created_by uuid, created_at timestamptz not null default now()
);
create index on wallet_tx (customer_id, created_at desc);
create table reviews (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  order_id uuid references orders(id) on delete set null, customer_id uuid references customers(id) on delete set null,
  rating int not null check (rating between 1 and 5), comment text, source text not null default 'app', reply text,
  created_at timestamptz not null default now()
);
create table campaigns (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  name text not null, channel text not null check (channel in ('whatsapp','sms','email','push')),
  segment text, template text, status text not null default 'draft' check (status in ('draft','scheduled','sent')),
  scheduled_at timestamptz, sent int not null default 0, converted int not null default 0, revenue_paise int not null default 0,
  created_at timestamptz not null default now()
);

-- Finance & people ---------------------------------------------------------
create table expenses (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid references outlets(id) on delete set null, category text not null, amount_paise int not null check (amount_paise > 0),
  note text, paid_via text default 'cash', incurred_on date not null default current_date, created_by uuid,
  created_at timestamptz not null default now()
);
create table attendance (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade, outlet_id uuid references outlets(id) on delete set null,
  day date not null default current_date, clock_in timestamptz, clock_out timestamptz,
  status text not null default 'present' check (status in ('present','late','absent','leave','off')), unique (user_id, day)
);
create table cash_sessions (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  outlet_id uuid not null references outlets(id) on delete cascade, opened_by uuid, opening_paise int not null default 0,
  closing_counted_paise int, expected_paise int, opened_at timestamptz not null default now(), closed_at timestamptz
);

-- Customer app theme / storefront (served to the Apna Dhaba app) -------------
create table themes (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  name text not null, tokens jsonb not null default '{}'::jsonb, sections jsonb not null default '[]'::jsonb,
  banners jsonb not null default '[]'::jsonb, status text not null default 'draft' check (status in ('draft','published','archived')),
  active_from timestamptz, active_to timestamptz, published_at timestamptz, created_at timestamptz not null default now()
);

-- Platform ------------------------------------------------------------------
create table api_keys (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  name text not null, prefix text not null, key_hash text not null unique, scopes text[] not null default '{}',
  last_used_at timestamptz, revoked boolean not null default false, created_at timestamptz not null default now()
);
create table webhooks (
  id uuid primary key default gen_random_uuid(), org_id uuid not null references orgs(id) on delete cascade,
  url text not null, events text[] not null default '{}', secret text not null, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table audit_log (
  id bigserial primary key, org_id uuid not null, user_id uuid, action text not null, entity text, entity_id text,
  meta jsonb not null default '{}'::jsonb, ip text, created_at timestamptz not null default now()
);
create index on audit_log (org_id, created_at desc);
