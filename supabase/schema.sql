-- M'yam : réponses privées à l'enquête et messages de contact.
-- À exécuter dans l'éditeur SQL Supabase avant d'activer les formulaires.

create table if not exists public.enquete_reponses (
  id bigint generated always as identity primary key,
  situation text null check (situation is null or char_length(situation) <= 40),
  difficulty text null check (difficulty is null or char_length(difficulty) <= 1200),
  budget_repas text null check (budget_repas is null or char_length(budget_repas) <= 100),
  recipe_source text null check (recipe_source is null or char_length(recipe_source) <= 800),
  ready_to_publish boolean not null,
  ready_to_test boolean not null,
  name text null check (name is null or char_length(name) <= 100),
  contact text not null check (char_length(btrim(contact)) between 1 and 160),
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

create table if not exists public.messages_contact (
  id bigint generated always as identity primary key,
  name text null check (name is null or char_length(name) <= 100),
  contact text not null check (char_length(btrim(contact)) between 1 and 160),
  subject text not null check (char_length(btrim(subject)) between 1 and 150),
  message text not null check (char_length(btrim(message)) between 1 and 3000),
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

alter table public.enquete_reponses enable row level security;
alter table public.messages_contact enable row level security;

-- Le public peut uniquement soumettre avec consentement. Aucune politique
-- publique de lecture, modification ou suppression n'est définie.
drop policy if exists "Public can submit survey answers" on public.enquete_reponses;
create policy "Public can submit survey answers"
  on public.enquete_reponses
  for insert
  to anon
  with check (consent = true);

drop policy if exists "Public can submit contact messages" on public.messages_contact;
create policy "Public can submit contact messages"
  on public.messages_contact
  for insert
  to anon
  with check (consent = true);

-- Privilèges strictement limités aux colonnes que les formulaires envoient.
revoke all on table public.enquete_reponses from anon, authenticated;
revoke all on table public.messages_contact from anon, authenticated;
grant insert (situation, difficulty, budget_repas, recipe_source, ready_to_publish, ready_to_test, name, contact, consent)
  on table public.enquete_reponses to anon;
grant insert (name, contact, subject, message, consent)
  on table public.messages_contact to anon;

-- Les séquences d'identité ne sont pas lisibles ni modifiables par le public.
revoke all on sequence public.enquete_reponses_id_seq from anon, authenticated;
revoke all on sequence public.messages_contact_id_seq from anon, authenticated;
grant usage on sequence public.enquete_reponses_id_seq to anon;
grant usage on sequence public.messages_contact_id_seq to anon;
