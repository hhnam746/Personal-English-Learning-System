-- ====================================================================
-- VOP Recall — Learning Science Enrichment Migration
-- Adds: mnemonic_note, collocations, word_family to vocabularies
-- Target: Supabase Project oklgplwtpexmrtjfbsro
-- ====================================================================

BEGIN;

ALTER TABLE vocabularies
  ADD COLUMN IF NOT EXISTS mnemonic_note text,
  ADD COLUMN IF NOT EXISTS collocations text[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS word_family text[] DEFAULT '{}';

COMMIT;
