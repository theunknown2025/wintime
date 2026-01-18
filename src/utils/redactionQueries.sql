-- Enhanced Redactions Table - Example Queries
-- This file contains example SQL queries for working with the enhanced redactions table

-- 1. Get all redactions with step descriptions
SELECT 
  r.id,
  r.title,
  r.type_redaction,
  r.etape_redaction,
  CASE r.etape_redaction 
    WHEN 1 THEN 'Dénomination'
    WHEN 2 THEN 'Documents Juridique'
    WHEN 3 THEN 'Enregistrement Fiscale'
    WHEN 4 THEN 'Immatriculation'
    WHEN 5 THEN 'Publication Légales'
    WHEN 6 THEN 'Finalisation'
    ELSE 'Unknown'
  END as etape_description,
  r.status,
  r.created_at,
  u.first_name || ' ' || u.last_name as author_name
FROM redactions r
LEFT JOIN users u ON r.user_id = u.id
ORDER BY r.updated_at DESC;

-- 2. Filter redactions by type and step
SELECT *
FROM redactions 
WHERE type_redaction = 'Document' 
  AND etape_redaction = 2;

-- 3. Get redaction statistics by type and step
SELECT 
  type_redaction,
  etape_redaction,
  CASE etape_redaction 
    WHEN 1 THEN 'Dénomination'
    WHEN 2 THEN 'Documents Juridique'
    WHEN 3 THEN 'Enregistrement Fiscale'
    WHEN 4 THEN 'Immatriculation'
    WHEN 5 THEN 'Publication Légales'
    WHEN 6 THEN 'Finalisation'
    ELSE 'Unknown'
  END as etape_description,
  COUNT(*) as count,
  COUNT(CASE WHEN status = 'published' THEN 1 END) as published_count,
  COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_count
FROM redactions
GROUP BY type_redaction, etape_redaction
ORDER BY type_redaction, etape_redaction;

-- 4. Find redactions for specific creation workflow steps
SELECT 
  title,
  content,
  type_redaction,
  etape_redaction,
  status,
  created_at
FROM redactions
WHERE etape_redaction IN (1, 2, 3) -- Early creation steps
  AND type_redaction = 'Document'
ORDER BY etape_redaction, updated_at DESC;

-- 5. Update redaction to next step
-- Example: Move a redaction from step 2 to step 3
UPDATE redactions 
SET 
  etape_redaction = etape_redaction + 1,
  updated_at = NOW()
WHERE id = 'your-redaction-id'
  AND etape_redaction < 6; -- Don't go beyond final step

-- 6. Get progress overview for all redactions
SELECT 
  type_redaction,
  ROUND(AVG(etape_redaction::NUMERIC), 2) as avg_progress,
  MIN(etape_redaction) as min_step,
  MAX(etape_redaction) as max_step,
  COUNT(*) as total_redactions
FROM redactions
GROUP BY type_redaction;

-- 7. Find incomplete redactions (not at final step)
SELECT 
  id,
  title,
  type_redaction,
  etape_redaction,
  6 - etape_redaction as steps_remaining,
  status,
  updated_at
FROM redactions
WHERE etape_redaction < 6
ORDER BY updated_at ASC; -- Oldest first

-- 8. Insert new redaction with type and step
INSERT INTO redactions (
  title,
  content,
  user_id,
  status,
  type_redaction,
  etape_redaction
) VALUES (
  'My Document Redaction',
  'Content for the redaction...',
  'user-uuid-here',
  'draft',
  'Document',
  1
);

-- 9. Bulk update redactions to specific step
UPDATE redactions 
SET 
  etape_redaction = 3,
  updated_at = NOW()
WHERE type_redaction = 'Document'
  AND etape_redaction = 2
  AND status = 'draft';

-- 10. Get redactions timeline for a specific type
SELECT 
  DATE(created_at) as creation_date,
  type_redaction,
  etape_redaction,
  COUNT(*) as created_count
FROM redactions
WHERE type_redaction = 'Document'
GROUP BY DATE(created_at), type_redaction, etape_redaction
ORDER BY creation_date DESC, etape_redaction; 