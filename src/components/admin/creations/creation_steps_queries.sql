-- Creation Steps Database Queries
-- This file contains useful SQL queries for the creation steps tables

-- 1. Get all creation data for a specific demande
SELECT 
  d.id as demande_id,
  d.user_id,
  u.email as user_email,
  -- Step 1: Denomination
  den.denomination_sociale,
  den.ice,
  den.certificat_negatif_url,
  -- Step 3: Enregistrement Fiscale
  ef.quittance_file_url,
  ef.contrat_domiciliation_file_url,
  -- Step 4: Immatriculation
  im.date_depot,
  im.numero_immatriculation,
  im.extrait_kbis_file_url,
  -- Step 5: Publications Légales
  pl.numero_journal,
  pl.date_publication_journal,
  pl.numero_bulletin,
  pl.date_publication_bulletin,
  pl.annonce_journal_file_url,
  pl.annonce_bulletin_file_url,
  -- Step 6: Finalisation
  f.numero_tp,
  f.identifiant_fiscal,
  f.numero_cnss,
  f.date_finalisation,
  f.modele_j_file_url,
  f.attestation_tp_file_url,
  f.bulletin_notification_file_url,
  f.affiliation_cnss_file_url
FROM demandes d
LEFT JOIN users u ON d.user_id = u.id
LEFT JOIN denomination den ON d.id = den.demande_id
LEFT JOIN enregistrement_fiscale ef ON d.id = ef.demande_id
LEFT JOIN immatriculation im ON d.id = im.demande_id
LEFT JOIN publications_legales pl ON d.id = pl.demande_id
LEFT JOIN finalisation f ON d.id = f.demande_id
WHERE d.id = $1;

-- 2. Get creation progress for all demandes
SELECT 
  d.id,
  d.user_id,
  u.email,
  -- Check which steps are completed (have data)
  CASE WHEN den.id IS NOT NULL THEN true ELSE false END as step_1_completed,
  CASE WHEN doc.id IS NOT NULL THEN true ELSE false END as step_2_completed,
  CASE WHEN ef.id IS NOT NULL THEN true ELSE false END as step_3_completed,
  CASE WHEN im.id IS NOT NULL THEN true ELSE false END as step_4_completed,
  CASE WHEN pl.id IS NOT NULL THEN true ELSE false END as step_5_completed,
  CASE WHEN f.id IS NOT NULL THEN true ELSE false END as step_6_completed,
  -- Calculate completion percentage
  (
    (CASE WHEN den.id IS NOT NULL THEN 1 ELSE 0 END) +
    (CASE WHEN doc.id IS NOT NULL THEN 1 ELSE 0 END) +
    (CASE WHEN ef.id IS NOT NULL THEN 1 ELSE 0 END) +
    (CASE WHEN im.id IS NOT NULL THEN 1 ELSE 0 END) +
    (CASE WHEN pl.id IS NOT NULL THEN 1 ELSE 0 END) +
    (CASE WHEN f.id IS NOT NULL THEN 1 ELSE 0 END)
  ) * 100.0 / 6 as completion_percentage
FROM demandes d
LEFT JOIN users u ON d.user_id = u.id
LEFT JOIN denomination den ON d.id = den.demande_id
LEFT JOIN document_creation doc ON d.id = doc.demande_id
LEFT JOIN enregistrement_fiscale ef ON d.id = ef.demande_id
LEFT JOIN immatriculation im ON d.id = im.demande_id
LEFT JOIN publications_legales pl ON d.id = pl.demande_id
LEFT JOIN finalisation f ON d.id = f.demande_id
ORDER BY d.created_at DESC;

-- 3. Get statistics by creation step completion
SELECT 
  'Step 1: Denomination' as step_name,
  COUNT(*) as total_completed
FROM denomination
UNION ALL
SELECT 
  'Step 2: Documents Juridique',
  COUNT(*)
FROM document_creation
UNION ALL
SELECT 
  'Step 3: Enregistrement Fiscale',
  COUNT(*)
FROM enregistrement_fiscale
UNION ALL
SELECT 
  'Step 4: Immatriculation',
  COUNT(*)
FROM immatriculation
UNION ALL
SELECT 
  'Step 5: Publications Légales',
  COUNT(*)
FROM publications_legales
UNION ALL
SELECT 
  'Step 6: Finalisation',
  COUNT(*)
FROM finalisation;

-- 4. Get demandes with missing steps (incomplete)
SELECT 
  d.id,
  u.email,
  d.created_at,
  ARRAY_REMOVE(ARRAY[
    CASE WHEN den.id IS NULL THEN 'Denomination' END,
    CASE WHEN doc.id IS NULL THEN 'Documents Juridique' END,
    CASE WHEN ef.id IS NULL THEN 'Enregistrement Fiscale' END,
    CASE WHEN im.id IS NULL THEN 'Immatriculation' END,
    CASE WHEN pl.id IS NULL THEN 'Publications Légales' END,
    CASE WHEN f.id IS NULL THEN 'Finalisation' END
  ], NULL) as missing_steps
FROM demandes d
LEFT JOIN users u ON d.user_id = u.id
LEFT JOIN denomination den ON d.id = den.demande_id
LEFT JOIN document_creation doc ON d.id = doc.demande_id
LEFT JOIN enregistrement_fiscale ef ON d.id = ef.demande_id
LEFT JOIN immatriculation im ON d.id = im.demande_id
LEFT JOIN publications_legales pl ON d.id = pl.demande_id
LEFT JOIN finalisation f ON d.id = f.demande_id
WHERE 
  den.id IS NULL OR 
  doc.id IS NULL OR 
  ef.id IS NULL OR 
  im.id IS NULL OR 
  pl.id IS NULL OR 
  f.id IS NULL
ORDER BY d.created_at DESC;

-- 5. Get recent activity across all creation steps
SELECT 
  'enregistrement_fiscale' as table_name,
  demande_id,
  created_at,
  updated_at
FROM enregistrement_fiscale
UNION ALL
SELECT 
  'immatriculation',
  demande_id,
  created_at,
  updated_at
FROM immatriculation
UNION ALL
SELECT 
  'publications_legales',
  demande_id,
  created_at,
  updated_at
FROM publications_legales
UNION ALL
SELECT 
  'finalisation',
  demande_id,
  created_at,
  updated_at
FROM finalisation
ORDER BY updated_at DESC
LIMIT 20;

-- 6. Get file storage usage by step
SELECT 
  'Enregistrement Fiscale' as step_name,
  COUNT(CASE WHEN quittance_file_path IS NOT NULL THEN 1 END) as quittance_files,
  COUNT(CASE WHEN contrat_domiciliation_file_path IS NOT NULL THEN 1 END) as contrat_files
FROM enregistrement_fiscale
UNION ALL
SELECT 
  'Immatriculation',
  COUNT(CASE WHEN extrait_kbis_file_path IS NOT NULL THEN 1 END),
  0
FROM immatriculation
UNION ALL
SELECT 
  'Publications Légales',
  COUNT(CASE WHEN annonce_journal_file_path IS NOT NULL THEN 1 END),
  COUNT(CASE WHEN annonce_bulletin_file_path IS NOT NULL THEN 1 END)
FROM publications_legales
UNION ALL
SELECT 
  'Finalisation',
  COUNT(CASE WHEN modele_j_file_path IS NOT NULL THEN 1 END) +
  COUNT(CASE WHEN attestation_tp_file_path IS NOT NULL THEN 1 END) +
  COUNT(CASE WHEN bulletin_notification_file_path IS NOT NULL THEN 1 END) +
  COUNT(CASE WHEN affiliation_cnss_file_path IS NOT NULL THEN 1 END),
  0
FROM finalisation;

-- 7. Get companies with complete creation process
SELECT 
  d.id,
  u.email,
  den.denomination_sociale,
  den.ice,
  f.numero_tp,
  f.identifiant_fiscal,
  f.numero_cnss,
  f.date_finalisation,
  d.created_at as demande_created,
  f.created_at as finalisation_completed
FROM demandes d
JOIN users u ON d.user_id = u.id
JOIN denomination den ON d.id = den.demande_id
JOIN document_creation doc ON d.id = doc.demande_id
JOIN enregistrement_fiscale ef ON d.id = ef.demande_id
JOIN immatriculation im ON d.id = im.demande_id
JOIN publications_legales pl ON d.id = pl.demande_id
JOIN finalisation f ON d.id = f.demande_id
ORDER BY f.date_finalisation DESC;

-- 8. Performance monitoring - avg time between steps
SELECT 
  AVG(EXTRACT(EPOCH FROM (ef.created_at - d.created_at))/86400) as avg_days_to_step3,
  AVG(EXTRACT(EPOCH FROM (im.created_at - ef.created_at))/86400) as avg_days_step3_to_step4,
  AVG(EXTRACT(EPOCH FROM (pl.created_at - im.created_at))/86400) as avg_days_step4_to_step5,
  AVG(EXTRACT(EPOCH FROM (f.created_at - pl.created_at))/86400) as avg_days_step5_to_step6
FROM demandes d
JOIN enregistrement_fiscale ef ON d.id = ef.demande_id
JOIN immatriculation im ON d.id = im.demande_id
JOIN publications_legales pl ON d.id = pl.demande_id
JOIN finalisation f ON d.id = f.demande_id;

-- 9. Cleanup query - Remove orphaned files (files without corresponding database records)
-- This is a reference query - run with caution in production
/*
DELETE FROM storage.objects 
WHERE bucket_id = 'creation-documents' 
AND name NOT IN (
  SELECT unnest(ARRAY[
    quittance_file_path,
    contrat_domiciliation_file_path
  ]) FROM enregistrement_fiscale WHERE quittance_file_path IS NOT NULL OR contrat_domiciliation_file_path IS NOT NULL
  UNION
  SELECT extrait_kbis_file_path FROM immatriculation WHERE extrait_kbis_file_path IS NOT NULL
  UNION
  SELECT unnest(ARRAY[
    annonce_journal_file_path,
    annonce_bulletin_file_path
  ]) FROM publications_legales WHERE annonce_journal_file_path IS NOT NULL OR annonce_bulletin_file_path IS NOT NULL
  UNION
  SELECT unnest(ARRAY[
    modele_j_file_path,
    attestation_tp_file_path,
    bulletin_notification_file_path,
    affiliation_cnss_file_path
  ]) FROM finalisation WHERE modele_j_file_path IS NOT NULL OR attestation_tp_file_path IS NOT NULL 
    OR bulletin_notification_file_path IS NOT NULL OR affiliation_cnss_file_path IS NOT NULL
);
*/

-- 10. Get detailed creation timeline for a specific demande
SELECT 
  step_name,
  step_number,
  completion_date,
  days_since_start,
  days_since_previous_step
FROM (
  SELECT 
    'Demande Created' as step_name,
    0 as step_number,
    d.created_at as completion_date,
    0 as days_since_start,
    0 as days_since_previous_step
  FROM demandes d WHERE d.id = $1
  
  UNION ALL
  
  SELECT 
    'Denomination' as step_name,
    1 as step_number,
    den.created_at,
    EXTRACT(EPOCH FROM (den.created_at - d.created_at))/86400,
    EXTRACT(EPOCH FROM (den.created_at - d.created_at))/86400
  FROM demandes d
  JOIN denomination den ON d.id = den.demande_id
  WHERE d.id = $1
  
  UNION ALL
  
  SELECT 
    'Documents Juridique' as step_name,
    2 as step_number,
    doc.created_at,
    EXTRACT(EPOCH FROM (doc.created_at - d.created_at))/86400,
    EXTRACT(EPOCH FROM (doc.created_at - den.created_at))/86400
  FROM demandes d
  JOIN denomination den ON d.id = den.demande_id
  JOIN document_creation doc ON d.id = doc.demande_id
  WHERE d.id = $1
  
  UNION ALL
  
  SELECT 
    'Enregistrement Fiscale' as step_name,
    3 as step_number,
    ef.created_at,
    EXTRACT(EPOCH FROM (ef.created_at - d.created_at))/86400,
    EXTRACT(EPOCH FROM (ef.created_at - doc.created_at))/86400
  FROM demandes d
  JOIN document_creation doc ON d.id = doc.demande_id
  JOIN enregistrement_fiscale ef ON d.id = ef.demande_id
  WHERE d.id = $1
  
  UNION ALL
  
  SELECT 
    'Immatriculation' as step_name,
    4 as step_number,
    im.created_at,
    EXTRACT(EPOCH FROM (im.created_at - d.created_at))/86400,
    EXTRACT(EPOCH FROM (im.created_at - ef.created_at))/86400
  FROM demandes d
  JOIN enregistrement_fiscale ef ON d.id = ef.demande_id
  JOIN immatriculation im ON d.id = im.demande_id
  WHERE d.id = $1
  
  UNION ALL
  
  SELECT 
    'Publications Légales' as step_name,
    5 as step_number,
    pl.created_at,
    EXTRACT(EPOCH FROM (pl.created_at - d.created_at))/86400,
    EXTRACT(EPOCH FROM (pl.created_at - im.created_at))/86400
  FROM demandes d
  JOIN immatriculation im ON d.id = im.demande_id
  JOIN publications_legales pl ON d.id = pl.demande_id
  WHERE d.id = $1
  
  UNION ALL
  
  SELECT 
    'Finalisation' as step_name,
    6 as step_number,
    f.created_at,
    EXTRACT(EPOCH FROM (f.created_at - d.created_at))/86400,
    EXTRACT(EPOCH FROM (f.created_at - pl.created_at))/86400
  FROM demandes d
  JOIN publications_legales pl ON d.id = pl.demande_id
  JOIN finalisation f ON d.id = f.demande_id
  WHERE d.id = $1
) timeline
ORDER BY step_number; 