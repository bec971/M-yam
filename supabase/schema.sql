-- M'yam : réponses privées à l'enquête de lancement.
-- À exécuter dans l'éditeur SQL Supabase avant de renseigner la configuration du site.

create table if not exists public.survey_responses (
  id bigint generated always as identity primary key,
  name text null check (name is null or char_length(name) <= 100),
  contact text not null check (char_length(btrim(contact)) between 1 and 160),
  difficulty text null check (difficulty is null or char_length(difficulty) <= 1200),
  recipe_source text null check (recipe_source is null or char_length(recipe_source) <= 800),
  ready_to_publish boolean not null,
  ready_to_test boolean not null,
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

alter table public.survey_responses enable row level security;

-- Politique unique : le rôle anonyme peut ajouter une réponse avec consentement.
-- Aucune politique de lecture, modification ou suppression n'est créée.
drop policy if exists "Public can submit survey responses" on public.survey_responses;
create policy "Public can submit survey responses"
  on public.survey_responses
  for insert
  to anon
  with check (consent = true);

-- On révoque les privilèges existants puis on accorde seulement INSERT.
revoke all on table public.survey_responses from anon, authenticated;
grant insert (name, contact, difficulty, recipe_source, ready_to_publish, ready_to_test, consent)
  on table public.survey_responses to anon;

-- INSERT sur une table avec colonne identity peut nécessiter l'accès à la séquence.
-- La séquence n'est pas exposée en lecture ou modification directe.
revoke all on sequence public.survey_responses_id_seq from anon, authenticated;
grant usage on sequence public.survey_responses_id_seq to anon;
