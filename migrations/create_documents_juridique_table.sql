-- Migration: Create documents_juridique table
-- This table stores the URLs and status of legal documents generated for each demande

CREATE TABLE IF NOT EXISTS documents_juridique (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
    
    -- Processing status
    statuts_processed BOOLEAN DEFAULT FALSE,
    
    -- Document URLs (stored after PDF generation)
    statuts_url TEXT,
    contrat_domiciliation_url TEXT,
    pv_sas_sasau_url TEXT,
    mandat_url TEXT,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one record per demande
    UNIQUE(demande_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_documents_juridique_demande_id ON documents_juridique(demande_id);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_documents_juridique_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_documents_juridique_updated_at
    BEFORE UPDATE ON documents_juridique
    FOR EACH ROW
    EXECUTE FUNCTION update_documents_juridique_updated_at();

-- Add comments for documentation
COMMENT ON TABLE documents_juridique IS 'Stores legal document URLs and processing status for each demande';
COMMENT ON COLUMN documents_juridique.demande_id IS 'Reference to the demande this document set belongs to';
COMMENT ON COLUMN documents_juridique.statuts_processed IS 'Whether the statuts step has been processed by admin';
COMMENT ON COLUMN documents_juridique.statuts_url IS 'Public URL to the generated statuts PDF';
COMMENT ON COLUMN documents_juridique.contrat_domiciliation_url IS 'Public URL to the domiciliation contract PDF';
COMMENT ON COLUMN documents_juridique.pv_sas_sasau_url IS 'Public URL to the SAS/SASAU PV PDF';
COMMENT ON COLUMN documents_juridique.mandat_url IS 'Public URL to the mandat PDF'; 