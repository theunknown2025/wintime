-- Migration: Add 'Assistant' role to users table check constraint
-- This updates the users_role_check constraint to allow 'Assistant' as a valid role value

-- Drop the existing check constraint
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

-- Add the new check constraint that includes 'Assistant'
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin', 'user', 'Assistant'));

