import { supabase } from '../utils/supabaseClient';

// Storage bucket names for SARLAU files
const PIECE_IDENTITE_BUCKET = 'sarlau-pieces-identite';
const JUSTIFICATIF_DOMICILE_BUCKET = 'sarlau-justificatifs-domicile';

export type SarlauFileType = 'pieceIdentite' | 'justificatifDomicile';

/**
 * Service for handling file operations specific to SARLAU
 */
export const sarlauFileHandler = {
  /**
   * Upload a file to the appropriate SARLAU bucket
   * @param file The file to upload
   * @param fileType Type of file (identity document or address justification)
   * @param userId The ID of the user uploading the file
   * @returns Object containing the file path or error
   */
  async uploadFile(
    file: File, 
    fileType: SarlauFileType, 
    userId: string
  ): Promise<{ filePath?: string; error?: Error }> {
    try {
      console.log('=== SARLAU FILE UPLOAD DEBUG ===');
      console.log('File type:', fileType);
      console.log('File name:', file.name);
      console.log('File size:', file.size);
      
      // Determine the bucket based on file type
      const bucketName = fileType === 'pieceIdentite' 
        ? PIECE_IDENTITE_BUCKET 
        : JUSTIFICATIF_DOMICILE_BUCKET;
      
      // Create a unique file name
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}_${Date.now()}.${fileExt}`;
      
      console.log('Uploading to bucket:', bucketName);
      console.log('File name:', fileName);
      
      // Upload the file
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) {
        console.error('Upload error:', error);
        throw error;
      }

      console.log('Upload successful:', data?.path);
      return { filePath: data?.path || fileName };
    } catch (error) {
      console.error('Error uploading SARLAU file:', error);
      return { error: error as Error };
    }
  },

  /**
   * Get a signed URL for viewing a file
   * @param filePath The path of the file in storage
   * @param fileType Type of file to determine the correct bucket
   * @returns The signed URL or empty string if error
   */
  async getViewUrl(filePath: string, fileType: SarlauFileType): Promise<string> {
    try {
      console.log('=== SARLAU FILE VIEW DEBUG ===');
      console.log('File path:', filePath);
      console.log('File type:', fileType);
      
      // Determine the bucket based on file type
      const bucketName = fileType === 'pieceIdentite' 
        ? PIECE_IDENTITE_BUCKET 
        : JUSTIFICATIF_DOMICILE_BUCKET;
      
      console.log('Using bucket:', bucketName);
      
      // Create signed URL valid for 24 hours
      const { data, error } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(filePath, 86400);
      
      if (error) {
        console.error('Error creating view URL:', error);
        return '';
      }
      
      console.log('View URL created successfully');
      return data?.signedUrl || '';
    } catch (error) {
      console.error('Error in getViewUrl:', error);
      return '';
    }
  },

  /**
   * Delete a file from storage
   * @param filePath The path of the file to delete
   * @param fileType Type of file to determine the correct bucket
   * @returns Object indicating success or error
   */
  async deleteFile(
    filePath: string, 
    fileType: SarlauFileType
  ): Promise<{ success?: boolean; error?: Error }> {
    try {
      console.log('=== SARLAU FILE DELETE DEBUG ===');
      console.log('Deleting file:', filePath);
      console.log('File type:', fileType);
      
      // Determine the bucket based on file type
      const bucketName = fileType === 'pieceIdentite' 
        ? PIECE_IDENTITE_BUCKET 
        : JUSTIFICATIF_DOMICILE_BUCKET;
      
      console.log('Using bucket:', bucketName);
      
      const { error } = await supabase.storage
        .from(bucketName)
        .remove([filePath]);

      if (error) {
        console.error('Delete error:', error);
        throw error;
      }
      
      console.log('File deleted successfully');
      return { success: true };
    } catch (error) {
      console.error('Error deleting SARLAU file:', error);
      return { error: error as Error };
    }
  },

  /**
   * Get file name from URL or path
   * @param fileUrl The full URL or path of the file
   * @returns Clean file name
   */
  getFileNameFromUrl(fileUrl: string): string {
    if (!fileUrl) return 'Document téléchargé';
    
    // Extract filename from URL or path
    const fileName = fileUrl.split('/').pop() || 'Document téléchargé';
    
    // Remove timestamp prefix if present (e.g., "userId_1234567890.pdf" -> "document.pdf")
    const cleanName = fileName.replace(/^[^_]+_\d+\./, 'document.');
    
    return cleanName || 'Document téléchargé';
  },

  /**
   * Validate file before upload
   * @param file The file to validate
   * @returns Object with validation result and error message
   */
  validateFile(file: File): { isValid: boolean; error?: string } {
    // Check file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (file.size > maxSize) {
      return {
        isValid: false,
        error: 'Le fichier est trop volumineux. Taille maximale autorisée : 10MB'
      };
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: 'Type de fichier non autorisé. Formats acceptés : JPG, PNG, PDF'
      };
    }

    return { isValid: true };
  }
}; 