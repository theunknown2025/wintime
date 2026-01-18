-- CORRECTED MySQL Schema for Hostinger
-- Properly converted from PostgreSQL Supabase schema
-- Addresses PostgreSQL vs MySQL differences

-- Enable UUID support for MySQL 8.0+
-- Note: MySQL 8.0+ has native UUID() function

-- Main users table (PostgreSQL → MySQL conversion)
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    phone VARCHAR(50),
    address TEXT,
    role ENUM('admin', 'user') DEFAULT 'user',
    profile_image_url TEXT,
    email_confirmed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- User profiles table
CREATE TABLE user_profiles (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(50),
    birth_date DATE,
    birth_place VARCHAR(255),
    nationality VARCHAR(100),
    id_document_type ENUM('passport', 'id_card', 'driving_license', 'residence_permit'),
    id_document_number VARCHAR(100),
    address TEXT,
    city VARCHAR(255),
    country VARCHAR(100),
    profile_photo TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Main demandes table
CREATE TABLE demandes (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    user_id CHAR(36) NOT NULL,
    forme_juridique VARCHAR(100) NOT NULL,
    structure VARCHAR(100),
    meeting_date TIMESTAMP NULL,
    city VARCHAR(255),
    timeframe VARCHAR(100),
    status VARCHAR(50) DEFAULT 'draft',
    step VARCHAR(50) DEFAULT 'forme_juridique',
    capital_social INT DEFAULT 0,
    step7_completed BOOLEAN DEFAULT FALSE,
    step8_completed BOOLEAN DEFAULT FALSE,
    payment_method TEXT,
    payment_amount DECIMAL(10,2),
    payment_status VARCHAR(50) DEFAULT 'pending',
    edited_by CHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (edited_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Denomination table
CREATE TABLE denomination (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    denomination_sociale TEXT,
    ice VARCHAR(15),
    certificat_negatif_url TEXT,
    certificat_negatif_path TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

-- Document creation table
-- NOTE: PostgreSQL JSONB → MySQL JSON conversion
CREATE TABLE document_creation (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    has_certificate BOOLEAN DEFAULT FALSE,
    certificate_file TEXT,
    -- PostgreSQL: company_names TEXT[] → MySQL: JSON array
    company_names JSON,
    location_type TEXT,
    domiciliation_trust_us BOOLEAN DEFAULT FALSE,
    domiciliation_file TEXT,
    bail_assistance BOOLEAN DEFAULT FALSE,
    bail_file TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

-- Sector activity table
CREATE TABLE secteur_activite (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    secteur TEXT,
    activite_principale TEXT,
    activite_secondaire TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

-- Redactions table
CREATE TABLE redactions (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    user_id CHAR(36) NOT NULL,
    status VARCHAR(20) DEFAULT 'draft',
    type_redaction ENUM('Email', 'Document') DEFAULT 'Document',
    etape_redaction INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    -- MySQL CHECK constraint (PostgreSQL equivalent)
    CONSTRAINT chk_etape_redaction CHECK (etape_redaction >= 1 AND etape_redaction <= 6)
);

-- Complementary elements table
CREATE TABLE comp_elements (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    file_path TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

-- Accounting services table
CREATE TABLE accounting_services (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL UNIQUE,
    wants_service BOOLEAN NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

-- Payments table
CREATE TABLE payments (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'MAD',
    status VARCHAR(50) DEFAULT 'pending',
    payment_method VARCHAR(50),
    transaction_id VARCHAR(255),
    payment_gateway VARCHAR(50),
    gateway_response JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

-- SARL AU Gerance tables
CREATE TABLE sarlau_gerance_associe (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    has_gerants_non_associes BOOLEAN DEFAULT FALSE,
    nombre_gerants INT DEFAULT 0,
    type_gerance ENUM('conjointe', 'disjointe'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

CREATE TABLE sarlau_gerance_gerants (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    sarlau_gerance_id CHAR(36) NOT NULL,
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255) NOT NULL,
    nationalite VARCHAR(100) NOT NULL,
    date_naissance DATE NOT NULL,
    lieu_naissance VARCHAR(255) NOT NULL,
    type_identite ENUM('cin', 'carte_sejour', 'passeport') NOT NULL,
    numero_identite VARCHAR(50) NOT NULL,
    date_validite DATE NOT NULL,
    adresse_postale TEXT NOT NULL,
    piece_identite_url TEXT,
    justificatif_domicile_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sarlau_gerance_id) REFERENCES sarlau_gerance_associe(id) ON DELETE CASCADE
);

-- SAS tables
CREATE TABLE sas_personne_physique_actionnaires (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    capital_social DECIMAL(15,2),
    nom VARCHAR(255) NOT NULL,
    prenom VARCHAR(255) NOT NULL,
    pourcentage DECIMAL(5,2) NOT NULL,
    nationalite VARCHAR(255) NOT NULL,
    date_naissance DATE NOT NULL,
    lieu_naissance VARCHAR(255) NOT NULL,
    type_identite ENUM('passeport', 'cin', 'carte_sejour') NOT NULL,
    numero_identite VARCHAR(255) NOT NULL,
    date_validite DATE NOT NULL,
    adresse_postale TEXT NOT NULL,
    piece_identite_url TEXT,
    justificatif_domicile_url TEXT,
    is_president BOOLEAN DEFAULT FALSE,
    is_directeur_general BOOLEAN DEFAULT FALSE,
    is_autre BOOLEAN DEFAULT FALSE,
    is_not_direction BOOLEAN DEFAULT FALSE,
    role VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

CREATE TABLE sas_personne_morale_actionnaires (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    nom_societe VARCHAR(255) NOT NULL,
    pourcentage DECIMAL(5,2) NOT NULL,
    numero_rc VARCHAR(255) NOT NULL,
    activite TEXT NOT NULL,
    statut_url TEXT,
    registre_commerce_url TEXT,
    is_president BOOLEAN DEFAULT FALSE,
    representant_nom VARCHAR(255) NOT NULL,
    representant_prenom VARCHAR(255) NOT NULL,
    representant_nationalite VARCHAR(255) NOT NULL,
    representant_date_naissance DATE NOT NULL,
    representant_lieu_naissance VARCHAR(255) NOT NULL,
    representant_type_identite ENUM('passeport', 'cin', 'carte_sejour') NOT NULL,
    representant_numero_identite VARCHAR(255) NOT NULL,
    representant_date_validite DATE NOT NULL,
    representant_adresse_postale TEXT NOT NULL,
    representant_piece_identite_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE
);

-- Messaging tables
CREATE TABLE conversations (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL,
    admin_id CHAR(36),
    subject VARCHAR(255),
    status ENUM('active', 'closed', 'archived') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE messages (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    conversation_id CHAR(36) NOT NULL,
    sender_id CHAR(36) NOT NULL,
    content TEXT NOT NULL,
    message_type ENUM('text', 'file', 'system') DEFAULT 'text',
    file_url TEXT,
    file_name VARCHAR(255),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Admin edits tracking
CREATE TABLE demande_admin_edits (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    demande_id CHAR(36) NOT NULL,
    admin_id CHAR(36) NOT NULL,
    changes JSON NOT NULL,
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE CASCADE
);

-- File storage tracking table (replaces Supabase Storage metadata)
CREATE TABLE file_storage (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    bucket VARCHAR(100) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size BIGINT,
    mime_type VARCHAR(100),
    user_id CHAR(36),
    demande_id CHAR(36),
    metadata JSON,
    public_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (demande_id) REFERENCES demandes(id) ON DELETE SET NULL,
    UNIQUE KEY unique_file (bucket, file_path)
);

-- Create indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_demandes_user_id ON demandes(user_id);
CREATE INDEX idx_demandes_status ON demandes(status);
CREATE INDEX idx_denomination_demande_id ON denomination(demande_id);
CREATE INDEX idx_document_creation_demande_id ON document_creation(demande_id);
CREATE INDEX idx_redactions_user_id ON redactions(user_id);
CREATE INDEX idx_redactions_type_etape ON redactions(type_redaction, etape_redaction);
CREATE INDEX idx_comp_elements_demande_id ON comp_elements(demande_id);
CREATE INDEX idx_accounting_services_demande_id ON accounting_services(demande_id);
CREATE INDEX idx_payments_demande_id ON payments(demande_id);
CREATE INDEX idx_sarlau_gerance_demande_id ON sarlau_gerance_associe(demande_id);
CREATE INDEX idx_sarlau_gerants_sarlau_id ON sarlau_gerance_gerants(sarlau_gerance_id);
CREATE INDEX idx_sas_physique_demande_id ON sas_personne_physique_actionnaires(demande_id);
CREATE INDEX idx_sas_morale_demande_id ON sas_personne_morale_actionnaires(demande_id);
CREATE INDEX idx_conversations_demande_id ON conversations(demande_id);
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_file_storage_bucket_path ON file_storage(bucket, file_path);
CREATE INDEX idx_file_storage_user_id ON file_storage(user_id);

-- Insert default admin user
INSERT INTO users (id, email, password_hash, first_name, last_name, role) 
VALUES ('admin-uuid-here', 'admin@wintime.com', '$2a$10$hashedpassword', 'Admin', 'User', 'admin')
ON DUPLICATE KEY UPDATE email = email;

-- Note: Row Level Security (RLS) from PostgreSQL needs to be implemented
-- at the application level in MySQL. Use user_id checks in your queries.


