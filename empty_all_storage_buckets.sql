-- =====================================================
-- SQL Script to Empty All Supabase Storage Buckets
-- =====================================================
-- WARNING: This script will DELETE ALL FILES from ALL storage buckets
-- The buckets themselves will remain, but all files will be removed
-- 
-- IMPORTANT: 
-- 1. Make sure you have a backup before running this
-- 2. This operation is IRREVERSIBLE
-- 3. You need proper permissions (service_role key or admin access)
-- 4. RLS policies might prevent deletion - you may need to disable them temporarily
-- =====================================================

-- Step 1: View all buckets and their object counts (for reference)
-- This helps you see what will be deleted
SELECT 
    b.id as bucket_id,
    b.name as bucket_name,
    b.public as is_public,
    COUNT(o.id) as object_count
FROM storage.buckets b
LEFT JOIN storage.objects o ON o.bucket_id = b.id
GROUP BY b.id, b.name, b.public
ORDER BY b.name;

-- Step 2: View total number of objects that will be deleted
SELECT 
    COUNT(*) as total_objects_to_delete,
    COUNT(DISTINCT bucket_id) as affected_buckets
FROM storage.objects;

-- Step 3: Empty all buckets by deleting all objects
-- This deletes all files from all buckets but keeps the buckets
DELETE FROM storage.objects;

-- Alternative: If you want to empty specific buckets only, use this instead:
-- DELETE FROM storage.objects WHERE bucket_id IN ('bucket-name-1', 'bucket-name-2');

-- Step 4: Verify that all buckets are now empty
SELECT 
    b.id as bucket_id,
    b.name as bucket_name,
    COUNT(o.id) as remaining_objects
FROM storage.buckets b
LEFT JOIN storage.objects o ON o.bucket_id = b.id
GROUP BY b.id, b.name
ORDER BY b.name;

-- =====================================================
-- NOTES:
-- =====================================================
-- 1. If you encounter permission errors, you may need to:
--    - Use the service_role key instead of anon key
--    - Temporarily disable RLS on storage.objects table
--    - Run this as a database admin
--
-- 2. To disable RLS temporarily (if needed):
--    ALTER TABLE storage.objects DISABLE ROW LEVEL SECURITY;
--    -- Run your DELETE statement
--    ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
--
-- 3. If you want to empty buckets one by one (safer approach):
--    DELETE FROM storage.objects WHERE bucket_id = 'your-bucket-name';
--
-- 4. To see what files exist before deletion:
--    SELECT bucket_id, name, id, created_at, updated_at 
--    FROM storage.objects 
--    ORDER BY bucket_id, name;
-- =====================================================

