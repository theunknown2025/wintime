-- Migration: Add documents_complementaires_urls column to documents_juridique table
-- This column stores an array of URLs for complementary documents uploaded by admin

-- Add the column as JSONB to store an array of URLs
ALTER TABLE documents_juridique 
ADD COLUMN IF NOT EXISTS documents_complementaires_urls JSONB DEFAULT '[]'::jsonb;

-- Add comment for documentation
COMMENT ON COLUMN documents_juridique.documents_complementaires_urls IS 'JSON array of public URLs to complementary documents uploaded by admin';

