import { supabase } from '../utils/supabaseClient';

/**
 * Service for handling file operations specific to Step Seven
 */
export const stepSevenFileService = {
  /**
   * Get a signed URL for viewing a file
   * @param filePath The path of the file in storage
   * @returns The signed URL or empty string if error
   */
  async getViewUrl(filePath: string): Promise<string> {
    try {
      console.log('=== STEP SEVEN FILE VIEW DEBUG ===');
      console.log('Accessing file:', filePath);
      
      // Determine the bucket based on the filePath
      let bucketName = 'comp-elements';
      let cleanFilePath = filePath;
      
      // Create signed URL valid for 24 hours
      const { data, error } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(cleanFilePath, 86400);
      
      if (error) {
        console.error('Error creating view URL:', error);
        return '';
      }
      
      return data?.signedUrl || '';
    } catch (error) {
      console.error('Error in getViewUrl:', error);
      return '';
    }
  },

  /**
   * Upload a file to storage
   * @param file The file to upload
   * @param userId The ID of the user uploading the file
   * @returns Object containing the file path or error
   */
  async uploadFile(file: File, userId: string): Promise<{ filePath?: string; error?: Error }> {
    try {
      // Create a unique file name
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}_${Date.now()}.${fileExt}`;
      const bucketName = 'comp-elements';
      
      // Upload the file
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      return { filePath: data?.path || fileName };
    } catch (error) {
      console.error('Error uploading file:', error);
      return { error: error as Error };
    }
  },

  /**
   * Delete a file from storage
   * @param filePath The path of the file to delete
   * @returns Object indicating success or error
   */
  async deleteFile(filePath: string): Promise<{ success?: boolean; error?: Error }> {
    try {
      const bucketName = 'comp-elements';
      
      const { error } = await supabase.storage
        .from(bucketName)
        .remove([filePath]);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error deleting file:', error);
      return { error: error as Error };
    }
  }
}; 