-- Add demande_type field to distinguish between standard and fast demandes
-- This migration adds a demande_type column to the demandes table

-- For PostgreSQL (Supabase)
ALTER TABLE demandes 
ADD COLUMN IF NOT EXISTS demande_type VARCHAR(20) DEFAULT 'standard' 
CHECK (demande_type IN ('standard', 'fast'));

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS demandes_demande_type_idx ON demandes(demande_type);

-- Update existing demandes to be 'standard' by default (if they don't have a type)
UPDATE demandes 
SET demande_type = 'standard' 
WHERE demande_type IS NULL;

