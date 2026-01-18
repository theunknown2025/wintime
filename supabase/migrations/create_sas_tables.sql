-- Create enum for identity types
CREATE TYPE identity_type AS ENUM ('passeport', 'cin', 'carte_sejour');

-- Create table for SAS capital and personne physique
CREATE TABLE sas_personne_physique_actionnaires (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    demande_id UUID REFERENCES demandes(id) ON DELETE CASCADE,
    capital_social DECIMAL(15, 2),
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255) NOT NULL,
    pourcentage DECIMAL(5, 2) NOT NULL,
    nationalite VARCHAR(255) NOT NULL,
    date_naissance DATE NOT NULL,
    lieu_naissance VARCHAR(255) NOT NULL,
    type_identite identity_type NOT NULL,
    numero_identite VARCHAR(255) NOT NULL,
    date_validite DATE NOT NULL,
    adresse_postale TEXT NOT NULL,
    piece_identite_url TEXT,
    justificatif_domicile_url TEXT,
    is_president BOOLEAN DEFAULT false,
    is_directeur_general BOOLEAN DEFAULT false,
    is_autre BOOLEAN DEFAULT false,
    is_not_direction BOOLEAN DEFAULT false,
    role VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create table for SAS personne morale
CREATE TABLE sas_personne_morale_actionnaires (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    demande_id UUID REFERENCES demandes(id) ON DELETE CASCADE,
    nom_societe VARCHAR(255) NOT NULL,
    pourcentage DECIMAL(5, 2) NOT NULL,
    numero_rc VARCHAR(255) NOT NULL,
    activite TEXT NOT NULL,
    statut_url TEXT,
    registre_commerce_url TEXT,
    is_president BOOLEAN DEFAULT false,
    -- Représentant légal information
    representant_nom VARCHAR(255) NOT NULL,
    representant_prenom VARCHAR(255) NOT NULL,
    representant_nationalite VARCHAR(255) NOT NULL,
    representant_date_naissance DATE NOT NULL,
    representant_lieu_naissance VARCHAR(255) NOT NULL,
    representant_type_identite identity_type NOT NULL,
    representant_numero_identite VARCHAR(255) NOT NULL,
    representant_date_validite DATE NOT NULL,
    representant_adresse_postale TEXT NOT NULL,
    representant_piece_identite_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers to both tables
CREATE TRIGGER update_sas_personne_physique_actionnaires_updated_at
    BEFORE UPDATE ON sas_personne_physique_actionnaires
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sas_personne_morale_actionnaires_updated_at
    BEFORE UPDATE ON sas_personne_morale_actionnaires
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add RLS policies
ALTER TABLE sas_personne_physique_actionnaires ENABLE ROW LEVEL SECURITY;
ALTER TABLE sas_personne_morale_actionnaires ENABLE ROW LEVEL SECURITY;

-- Create policies for sas_personne_physique_actionnaires
CREATE POLICY "Users can view their own sas_personne_physique_actionnaires"
    ON sas_personne_physique_actionnaires
    FOR SELECT
    USING (auth.uid() IN (
        SELECT user_id FROM demandes WHERE id = demande_id
    ));

CREATE POLICY "Users can insert their own sas_personne_physique_actionnaires"
    ON sas_personne_physique_actionnaires
    FOR INSERT
    WITH CHECK (auth.uid() IN (
        SELECT user_id FROM demandes WHERE id = demande_id
    ));

CREATE POLICY "Users can update their own sas_personne_physique_actionnaires"
    ON sas_personne_physique_actionnaires
    FOR UPDATE
    USING (auth.uid() IN (
        SELECT user_id FROM demandes WHERE id = demande_id
    ));

-- Create policies for sas_personne_morale_actionnaires
CREATE POLICY "Users can view their own sas_personne_morale_actionnaires"
    ON sas_personne_morale_actionnaires
    FOR SELECT
    USING (auth.uid() IN (
        SELECT user_id FROM demandes WHERE id = demande_id
    ));

CREATE POLICY "Users can insert their own sas_personne_morale_actionnaires"
    ON sas_personne_morale_actionnaires
    FOR INSERT
    WITH CHECK (auth.uid() IN (
        SELECT user_id FROM demandes WHERE id = demande_id
    ));

CREATE POLICY "Users can update their own sas_personne_morale_actionnaires"
    ON sas_personne_morale_actionnaires
    FOR UPDATE
    USING (auth.uid() IN (
        SELECT user_id FROM demandes WHERE id = demande_id
    )); 