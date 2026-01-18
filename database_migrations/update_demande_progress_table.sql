-- Update demande_progress table to use new step names based on nouvelle demande progress bar
-- This migration updates the column names to match the 10 steps from the progress bar

-- Add new columns for the 10 steps
ALTER TABLE demande_progress 
ADD COLUMN IF NOT EXISTS presentation BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS forme_juridique BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS elements_complementaires BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS paiement BOOLEAN DEFAULT FALSE;

-- Copy data from old columns to new columns (if they exist)
-- Only update if the new columns are null (first time migration)
UPDATE demande_progress SET
    presentation = COALESCE(introduction, FALSE),
    forme_juridique = FALSE,  -- This is a new step, set to false initially
    elements_complementaires = FALSE,  -- This is a new step, set to false initially  
    paiement = FALSE  -- This is a new step, set to false initially
WHERE presentation IS NULL OR forme_juridique IS NULL OR elements_complementaires IS NULL OR paiement IS NULL;

-- Remove old columns that are no longer needed
ALTER TABLE demande_progress 
DROP COLUMN IF EXISTS introduction,
DROP COLUMN IF EXISTS enregistrement_fiscale,
DROP COLUMN IF EXISTS immatriculation,
DROP COLUMN IF EXISTS publications_legales;

-- Add comments to document the new structure
COMMENT ON COLUMN demande_progress.presentation IS '🔍 Présentation - Comprendre le processus';
COMMENT ON COLUMN demande_progress.forme_juridique IS '🏛 Forme juridique - Choisir votre structure';
COMMENT ON COLUMN demande_progress.information_creation IS '📍 Informations sur la création - Ville et secteur d''activité';
COMMENT ON COLUMN demande_progress.secteur_activite IS '🎯 Secteur d''Activité - Définir votre activité';
COMMENT ON COLUMN demande_progress.document_creation IS '📄 Documents nécessaires - Certificat négatif et domiciliation';
COMMENT ON COLUMN demande_progress.actionnaires IS '👥 Actionnaires / Associés - Définir les membres';
COMMENT ON COLUMN demande_progress.gerance IS '👤 Gérance - Gérants non associés';
COMMENT ON COLUMN demande_progress.elements_complementaires IS '📝 Éléments complémentaires - Informations additionnelles';
COMMENT ON COLUMN demande_progress.paiement IS '💳 Paiement - Finaliser votre commande';
COMMENT ON COLUMN demande_progress.recapitulatif IS '✅ Récapitulatif - Validation finale';

-- Create function to automatically calculate progress statistics
CREATE OR REPLACE FUNCTION calculate_demande_progress() 
RETURNS TRIGGER AS $$
BEGIN
    -- Calculate completed steps
    NEW.completed_steps := (
        CASE WHEN NEW.presentation THEN 1 ELSE 0 END +
        CASE WHEN NEW.forme_juridique THEN 1 ELSE 0 END +
        CASE WHEN NEW.information_creation THEN 1 ELSE 0 END +
        CASE WHEN NEW.secteur_activite THEN 1 ELSE 0 END +
        CASE WHEN NEW.document_creation THEN 1 ELSE 0 END +
        CASE WHEN NEW.actionnaires THEN 1 ELSE 0 END +
        CASE WHEN NEW.gerance THEN 1 ELSE 0 END +
        CASE WHEN NEW.elements_complementaires THEN 1 ELSE 0 END +
        CASE WHEN NEW.paiement THEN 1 ELSE 0 END +
        CASE WHEN NEW.recapitulatif THEN 1 ELSE 0 END
    );
    
    -- Set total steps to 10
    NEW.total_steps := 10;
    
    -- Calculate percentage
    NEW.progress_percentage := ROUND((NEW.completed_steps::DECIMAL / NEW.total_steps) * 100);
    
    -- Update timestamp
    NEW.updated_at := NOW();
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update progress statistics
DROP TRIGGER IF EXISTS update_demande_progress_stats ON demande_progress;
CREATE TRIGGER update_demande_progress_stats
    BEFORE INSERT OR UPDATE ON demande_progress
    FOR EACH ROW
    EXECUTE FUNCTION calculate_demande_progress();

-- Update existing records to recalculate their progress
UPDATE demande_progress SET updated_at = NOW();
