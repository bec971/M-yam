-- M'YAM — publication réelle des recettes et profils automatiques.
-- Migration appliquée au projet Supabase de production.

-- Champs supplémentaires pour les publications réelles de l'application M'YAM.
alter table public.recipes
  add column if not exists category text,
  add column if not exists portions integer,
  add column if not exists cook_time_minutes integer,
  add column if not exists is_student_tip boolean not null default false;

alter table public.recipes drop constraint if exists recipes_category_check;
alter table public.recipes add constraint recipes_category_check
  check (category is null or char_length(category) between 1 and 40);

alter table public.recipes drop constraint if exists recipes_portions_check;
alter table public.recipes add constraint recipes_portions_check
  check (portions is null or (portions >= 1 and portions <= 50));

alter table public.recipes drop constraint if exists recipes_cook_time_minutes_check;
alter table public.recipes add constraint recipes_cook_time_minutes_check
  check (cook_time_minutes is null or (cook_time_minutes >= 1 and cook_time_minutes <= 1440));

alter table public.recipes drop constraint if exists recipes_description_check;
alter table public.recipes add constraint recipes_description_check
  check (char_length(btrim(description)) between 1 and 3000);

alter table public.recipes drop constraint if exists recipes_ingredients_length_check;
alter table public.recipes add constraint recipes_ingredients_length_check
  check (char_length(ingredients) <= 5000);

alter table public.recipes drop constraint if exists recipes_steps_length_check;
alter table public.recipes add constraint recipes_steps_length_check
  check (char_length(steps) <= 5000);

create index if not exists recipes_author_id_created_at_idx on public.recipes (author_id, created_at desc);
create index if not exists recipes_created_at_idx on public.recipes (created_at desc);
create index if not exists comments_recipe_id_created_at_idx on public.comments (recipe_id, created_at);
create index if not exists likes_recipe_id_idx on public.likes (recipe_id);

-- Favoris (recettes enregistrées) par utilisateur.
create table if not exists public.saved_recipes (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

alter table public.saved_recipes enable row level security;
revoke all on public.saved_recipes from anon;
grant select, insert, delete on public.saved_recipes to authenticated;
grant all on public.saved_recipes to service_role;

drop policy if exists "lire" on public.saved_recipes;
create policy "lire" on public.saved_recipes for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "enregistrer" on public.saved_recipes;
create policy "enregistrer" on public.saved_recipes for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "retirer" on public.saved_recipes;
create policy "retirer" on public.saved_recipes for delete to authenticated
  using (user_id = (select auth.uid()));

-- Création automatique du profil à l'inscription.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw_name text;
  clean_name text;
begin
  raw_name := coalesce(
    nullif(btrim(new.raw_user_meta_data->>'display_name'), ''),
    nullif(btrim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), '')
  );
  clean_name := left(coalesce(raw_name, 'Nouveau membre'), 60);
  if char_length(btrim(clean_name)) = 0 then
    clean_name := 'Nouveau membre';
  end if;
  insert into public.profiles (id, display_name)
  values (new.id, btrim(clean_name))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, display_name)
select u.id,
  left(coalesce(
    nullif(btrim(u.raw_user_meta_data->>'display_name'), ''),
    nullif(btrim(u.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'Nouveau membre'
  ), 60)
from auth.users u
on conflict (id) do nothing;

drop policy if exists "creer_son_profil" on public.profiles;
create policy "creer_son_profil" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

-- Lecture publique des médias du bucket public "media".
drop policy if exists "media_lecture_publique" on storage.objects;
create policy "media_lecture_publique" on storage.objects for select to public
  using (bucket_id = 'media');

notify pgrst, 'reload schema';
