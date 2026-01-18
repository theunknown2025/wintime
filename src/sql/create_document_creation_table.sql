-- Table for storing document creation data (Step 3)
CREATE TABLE document_creation (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
  has_certificate BOOLEAN NOT NULL,
  certificate_file_path VARCHAR,
  company_name_1 VARCHAR,
  company_name_2 VARCHAR,
  company_name_3 VARCHAR,
  location_type VARCHAR NOT NULL CHECK (location_type IN ('domiciliation', 'bail')),
  domiciliation_trust_us BOOLEAN,
  domiciliation_file_path VARCHAR,
  bail_assistance BOOLEAN,
  bail_file_path VARCHAR,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add index for quick lookup by demande_id
CREATE INDEX document_creation_demande_id_idx ON document_creation(demande_id);

-- Create trigger to update the updated_at column
CREATE OR REPLACE FUNCTION update_document_creation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_document_creation_timestamp
BEFORE UPDATE ON document_creation
FOR EACH ROW
EXECUTE FUNCTION update_document_creation_updated_at(); 