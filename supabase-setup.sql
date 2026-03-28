-- =============================================
-- COMMISSION TRACKER - DATABASE SETUP
-- Run this ENTIRE script in Supabase SQL Editor
-- =============================================

-- 1. USERS TABLE
create table if not exists users (
  id text primary key,
  username text unique not null,
  password text not null,
  name text not null,
  role text not null check (role in ('admin', 'staff')),
  college text not null
);

-- 2. BATCHES TABLE
create table if not exists batches (
  id text primary key,
  name text not null,
  college text not null,
  created_at date default current_date
);

-- 3. AGENTS TABLE
create table if not exists agents (
  id text primary key,
  name text not null,
  phone text default '',
  college text not null
);

-- 4. STUDENTS TABLE
create table if not exists students (
  id text primary key,
  name text not null,
  batch_id text references batches(id) on delete cascade,
  agent_id text references agents(id) on delete set null,
  commission numeric not null default 0,
  college text not null,
  created_at date default current_date
);

-- 5. PAYMENTS TABLE (attachment_url points to Supabase Storage)
create table if not exists payments (
  id text primary key,
  student_id text references students(id) on delete cascade,
  amount numeric not null,
  date date default current_date,
  note text default '',
  attachment_url text,
  attachment_name text,
  college text not null
);

-- 6. INSERT DEFAULT USERS
insert into users (id, username, password, name, role, college) values
  ('admin', 'admin', 'admin123', 'Administrator', 'admin', 'all'),
  ('staff_mca', 'staff_mca', 'pass123', 'BR MCA Staff', 'staff', 'mca'),
  ('staff_agri1', 'staff_agri1', 'pass123', 'GNT BR Staff', 'staff', 'agri1'),
  ('staff_agri2', 'staff_agri2', 'pass123', 'NRPM BR Staff', 'staff', 'agri2')
on conflict (id) do nothing;

-- 7. ROW LEVEL SECURITY
alter table users enable row level security;
alter table batches enable row level security;
alter table agents enable row level security;
alter table students enable row level security;
alter table payments enable row level security;

create policy "Allow all on users" on users for all using (true) with check (true);
create policy "Allow all on batches" on batches for all using (true) with check (true);
create policy "Allow all on agents" on agents for all using (true) with check (true);
create policy "Allow all on students" on students for all using (true) with check (true);
create policy "Allow all on payments" on payments for all using (true) with check (true);

-- 8. INDEXES
create index if not exists idx_students_batch on students(batch_id);
create index if not exists idx_students_agent on students(agent_id);
create index if not exists idx_students_college on students(college);
create index if not exists idx_payments_student on payments(student_id);
create index if not exists idx_batches_college on batches(college);
create index if not exists idx_agents_college on agents(college);

-- 9. CREATE STORAGE BUCKET FOR ATTACHMENTS
-- NOTE: This must also be done via the Supabase dashboard (see SETUP-GUIDE.md Step 2b)
-- The SQL below is a backup method
insert into storage.buckets (id, name, public) values ('attachments', 'attachments', true)
on conflict (id) do nothing;

-- Allow anyone to upload/read from attachments bucket
create policy "Allow public read on attachments" on storage.objects for select using (bucket_id = 'attachments');
create policy "Allow public insert on attachments" on storage.objects for insert with check (bucket_id = 'attachments');
create policy "Allow public delete on attachments" on storage.objects for delete using (bucket_id = 'attachments');