-- Execute este bloco inteiro no SQL Editor do Supabase.
-- O bloco DO faz o editor receber uma única instrução SQL.
DO $catalog_setup$
BEGIN
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  title text not null,
  type text default 'Casa',
  neighborhood text,
  city text,
  state text default 'MG',
  price numeric default 0,
  built_area numeric default 0,
  bedrooms integer default 0,
  bathrooms integer default 0,
  parking integer default 0,
  features jsonb not null default '[]'::jsonb,
  details text default '',
  commercial_conditions text default '',
  drive_url text default '',
  image_url text default '',
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz not null default now()
);

alter table public.properties enable row level security;

-- Recria as políticas para que somente o e-mail administrador possa alterar dados.
drop policy if exists "Public can read properties" on public.properties;
drop policy if exists "Authenticated admins can insert properties" on public.properties;
drop policy if exists "Authenticated admins can update properties" on public.properties;
drop policy if exists "Authenticated admins can delete properties" on public.properties;

create policy "Public can read properties"
on public.properties for select
to anon, authenticated
using (true);

create policy "Only catalog admin can insert properties"
on public.properties for insert
to authenticated
with check ((auth.jwt() ->> 'email') = 'thagcs404@gmail.com');

create policy "Only catalog admin can update properties"
on public.properties for update
to authenticated
using ((auth.jwt() ->> 'email') = 'thagcs404@gmail.com')
with check ((auth.jwt() ->> 'email') = 'thagcs404@gmail.com');

create policy "Only catalog admin can delete properties"
on public.properties for delete
to authenticated
using ((auth.jwt() ->> 'email') = 'thagcs404@gmail.com');

-- Bucket público para exibir fotos; somente o administrador pode enviar, alterar ou excluir.
insert into storage.buckets (id, name, public)
values ('property-photos', 'property-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view property photos" on storage.objects;
drop policy if exists "Authenticated admins can upload property photos" on storage.objects;
drop policy if exists "Authenticated admins can update property photos" on storage.objects;
drop policy if exists "Authenticated admins can delete property photos" on storage.objects;

create policy "Public can view property photos"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'property-photos');

create policy "Only catalog admin can upload property photos"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'property-photos'
  and (auth.jwt() ->> 'email') = 'thagcs404@gmail.com'
);

create policy "Only catalog admin can update property photos"
on storage.objects for update
to authenticated
using (
  bucket_id = 'property-photos'
  and (auth.jwt() ->> 'email') = 'thagcs404@gmail.com'
)
with check (
  bucket_id = 'property-photos'
  and (auth.jwt() ->> 'email') = 'thagcs404@gmail.com'
);

create policy "Only catalog admin can delete property photos"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'property-photos'
  and (auth.jwt() ->> 'email') = 'thagcs404@gmail.com'
);

-- Primeiro imóvel-modelo. A foto enviada pode ser carregada pelo formulário após configurar o projeto.
insert into public.properties
(code, title, type, neighborhood, city, state, price, built_area, bedrooms, bathrooms, parking, features, details, commercial_conditions, drive_url, image_url, status)
values
('001', 'Casa no Villas Park 1', 'Casa', 'Villas Park 1', 'Vespasiano', 'MG',
 1900000, 278, 3, 5, 6, '["Piscina","Energia solar"]'::jsonb, '', '', '', '/casa-villas-park.webp', 'active')
on conflict (code) do nothing;

END;
$catalog_setup$;
