-- Create immatriculation table for storing Step 4 data
CREATE TABLE IF NOT EXISTS immatriculation (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
  date_depot DATE,
  numero_immatriculation VARCHAR(255),
  extrait_kbis_file_path TEXT,
  extrait_kbis_file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(demande_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS immatriculation_demande_id_idx ON immatriculation(demande_id);

-- Create trigger to update the updated_at column
CREATE OR REPLACE FUNCTION update_immatriculation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_immatriculation_timestamp
BEFORE UPDATE ON immatriculation
FOR EACH ROW
EXECUTE FUNCTION update_immatriculation_updated_at();

-- Add comment for documentation
COMMENT ON TABLE immatriculation IS 'Stores immatriculation data from Step 4 of the demand process'; 