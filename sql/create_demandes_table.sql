-- Create the demandes table for storing form juridique choices
CREATE TABLE demandes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) NOT NULL,
  forme_juridique VARCHAR NOT NULL,
  structure VARCHAR,
  meeting_date TIMESTAMP WITH TIME ZONE,
  city VARCHAR,
  timeframe VARCHAR,
  status VARCHAR DEFAULT 'draft',
  step VARCHAR DEFAULT 'forme_juridique',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create an index for faster lookups by user
CREATE INDEX demandes_user_id_idx ON demandes(user_id);

-- Add RLS (Row Level Security) policies
ALTER TABLE demandes ENABLE ROW LEVEL SECURITY;

-- Create policy for users to see only their own demandes
CREATE POLICY "Users can view their own demandes" 
ON demandes FOR SELECT 
USING (auth.uid() = user_id);

-- Create policy for users to insert their own demandes
CREATE POLICY "Users can insert their own demandes" 
ON demandes FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create policy for users to update their own demandes
CREATE POLICY "Users can update their own demandes" 
ON demandes FOR UPDATE 
USING (auth.uid() = user_id); 