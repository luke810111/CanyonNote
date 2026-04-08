-- Migration: Add case-insensitive unique constraint on profiles.display_name
-- Supports V1.4.1.0 username uniqueness enforcement

-- Enable CITEXT extension for case-insensitive text comparison
CREATE EXTENSION IF NOT EXISTS citext;

-- Add unique index on lower(display_name) to prevent case-insensitive duplicates
-- (e.g. "Luke" and "luke" are treated as the same name)
CREATE UNIQUE INDEX profiles_display_name_unique
  ON profiles (LOWER(display_name));

-- Prevent 'Anonymous' from being used as a display_name
ALTER TABLE profiles
  ADD CONSTRAINT profiles_display_name_not_anonymous
  CHECK (LOWER(display_name) <> 'anonymous');
