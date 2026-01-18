-- Create document_creation table for storing Step 3 data
CREATE TABLE IF NOT EXISTS document_creation (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
  has_certificate BOOLEAN NOT NULL,
  certificate_file TEXT,
  company_names TEXT[] DEFAULT '{}',
  location_type TEXT NOT NULL CHECK (location_type IN ('domiciliation', 'bail')),
  domiciliation_trust_us BOOLEAN,
  domiciliation_file TEXT,
  bail_assistance BOOLEAN,
  bail_file TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(demande_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS document_creation_demande_id_idx ON document_creation(demande_id);

-- Add comment for documentation
COMMENT ON TABLE document_creation IS 'Stores document creation data from Step 3 of the demand process'; 