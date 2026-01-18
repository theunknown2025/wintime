-- Add step7_completed and step8_completed columns to demandes table
ALTER TABLE demandes ADD COLUMN IF NOT EXISTS step7_completed BOOLEAN DEFAULT false;
ALTER TABLE demandes ADD COLUMN IF NOT EXISTS step8_completed BOOLEAN DEFAULT false;
ALTER TABLE demandes ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE demandes ADD COLUMN IF NOT EXISTS payment_amount NUMERIC;
ALTER TABLE demandes ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';

-- Add edited_by column to demandes table if it doesn't exist
ALTER TABLE demandes ADD COLUMN IF NOT EXISTS edited_by UUID REFERENCES users(id);

-- Create comp_elements table for complementary elements
CREATE TABLE IF NOT EXISTS comp_elements (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    file_path TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create accounting_services table for expert-comptable preferences
CREATE TABLE IF NOT EXISTS accounting_services (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    demande_id UUID NOT NULL UNIQUE REFERENCES demandes(id) ON DELETE CASCADE,
    wants_service BOOLEAN NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS comp_elements_demande_id_idx ON comp_elements(demande_id);
CREATE INDEX IF NOT EXISTS accounting_services_demande_id_idx ON accounting_services(demande_id);

-- Create or update a trigger function to update the 'updated_at' timestamp
CREATE OR REPLACE FUNCTION update_timestamp_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at on comp_elements table
DROP TRIGGER IF EXISTS update_comp_elements_timestamp ON comp_elements;
CREATE TRIGGER update_comp_elements_timestamp
BEFORE UPDATE ON comp_elements
FOR EACH ROW
EXECUTE FUNCTION update_timestamp_column();

-- Create triggers for updated_at on accounting_services table
DROP TRIGGER IF EXISTS update_accounting_services_timestamp ON accounting_services;
CREATE TRIGGER update_accounting_services_timestamp
BEFORE UPDATE ON accounting_services
FOR EACH ROW
EXECUTE FUNCTION update_timestamp_column();

-- Create function to get latest approved demandes
-- This function returns the most recent version of each approved demande
-- If admin has edited it, the admin version is returned; otherwise, the user's version
CREATE OR REPLACE FUNCTION get_latest_approved_demandes()
RETURNS TABLE(
  id UUID,
  user_id UUID,
  forme_juridique VARCHAR,
  structure VARCHAR,
  meeting_date TIMESTAMP WITH TIME ZONE,
  city VARCHAR,
  timeframe VARCHAR,
  status VARCHAR,
  step VARCHAR,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  capital_social INTEGER,
  step7_completed BOOLEAN,
  edited_by UUID,
  users JSONB
) LANGUAGE SQL AS $$
  WITH latest_demandes AS (
    SELECT DISTINCT ON (d.user_id) 
      d.*,
      ROW_TO_JSON(u.*) as user_data
    FROM demandes d
    LEFT JOIN users u ON d.user_id = u.id
    WHERE d.status = 'approved'
    ORDER BY d.user_id, d.updated_at DESC
  )
  SELECT 
    ld.id,
    ld.user_id,
    ld.forme_juridique,
    ld.structure,
    ld.meeting_date,
    ld.city,
    ld.timeframe,
    ld.status,
    ld.step,
    ld.created_at,
    ld.updated_at,
    ld.capital_social,
    ld.step7_completed,
    ld.edited_by,
    ld.user_data as users
  FROM latest_demandes ld
  ORDER BY ld.updated_at DESC;
$$;

-- Create function to get creation-ready demandes (approved or in_progress)
-- This function returns the most recent version of each creation-ready demande
-- If admin has edited it, the admin version is returned; otherwise, the user's version
CREATE OR REPLACE FUNCTION get_latest_creation_ready_demandes()
RETURNS TABLE(
  id UUID,
  user_id UUID,
  forme_juridique VARCHAR,
  structure VARCHAR,
  meeting_date TIMESTAMP WITH TIME ZONE,
  city VARCHAR,
  timeframe VARCHAR,
  status VARCHAR,
  step VARCHAR,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  capital_social INTEGER,
  step7_completed BOOLEAN,
  edited_by UUID,
  users JSONB
) LANGUAGE SQL AS $$
  WITH latest_demandes AS (
    SELECT DISTINCT ON (d.user_id) 
      d.*,
      ROW_TO_JSON(u.*) as user_data
    FROM demandes d
    LEFT JOIN users u ON d.user_id = u.id
    WHERE d.status IN ('approved', 'in_progress')
    ORDER BY d.user_id, d.updated_at DESC
  )
  SELECT 
    ld.id,
    ld.user_id,
    ld.forme_juridique,
    ld.structure,
    ld.meeting_date,
    ld.city,
    ld.timeframe,
    ld.status,
    ld.step,
    ld.created_at,
    ld.updated_at,
    ld.capital_social,
    ld.step7_completed,
    ld.edited_by,
    ld.user_data as users
  FROM latest_demandes ld
  ORDER BY ld.updated_at DESC;
$$; 