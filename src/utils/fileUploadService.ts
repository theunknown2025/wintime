import { supabase } from './supabaseClient';

/**
 * Service for handling file uploads to Supabase storage
 */
export const fileUploadService = {
  /**
   * Upload a file to Supabase storage
   * @param file The file to upload
   * @param path The path in storage where the file will be stored
   * @param userId The ID of the user uploading the file
   * @returns Object containing the file path or error
   */
  async uploadFile(file: File, path: string, userId: string): Promise<{ filePath?: string; error?: Error }> {
    try {
      // Create a unique file name to avoid collisions
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}_${Date.now()}.${fileExt}`;
      let fullPath = `${path}/${fileName}`;
      
      // Determine the bucket based on the path
      let bucketName = 'documents'; // Default bucket
      
      // Handle legacy path-based bucket detection
      if (path.includes('certificates')) {
        bucketName = 'certificates';
      } else if (path.includes('domiciliations')) {
        bucketName = 'domiciliations';
      } else if (path.includes('bails')) {
        bucketName = 'bails';
      } else if (path.includes('comp-elements')) {
        bucketName = 'comp-elements';
      }
      // Handle SAS-specific bucket detection
      else if (path.includes('sas-personne-physique-identity') || path.includes('sas-physique-identity')) {
        bucketName = 'sas-personne-physique-identity';
      } else if (path.includes('sas-personne-physique-adresse') || path.includes('sas-physique-adresse')) {
        bucketName = 'sas-personne-physique-adresse';
      } else if (path.includes('sas-personne-morale-registre') || path.includes('sas-morale-registre')) {
        bucketName = 'sas-personne-morale-registre';
      } else if (path.includes('sas-personne-morale-statut') || path.includes('sas-morale-statut')) {
        bucketName = 'sas-personne-morale-statut';
      } else if (path.includes('sas-personne-moral-rep-identity') || path.includes('sas-moral-rep-identity')) {
        bucketName = 'sas-personne-moral-rep-identity';
      }
      // Handle when path IS the bucket name (direct bucket usage)
      else if (path === 'sas-personne-physique-identity') {
        bucketName = 'sas-personne-physique-identity';
        fullPath = fileName; // Use just filename when path is bucket name
      } else if (path === 'sas-personne-physique-adresse') {
        bucketName = 'sas-personne-physique-adresse';
        fullPath = fileName;
      } else if (path === 'sas-personne-morale-registre') {
        bucketName = 'sas-personne-morale-registre';
        fullPath = fileName;
      } else if (path === 'sas-personne-morale-statut') {
        bucketName = 'sas-personne-morale-statut';
        fullPath = fileName;
      } else if (path === 'sas-personne-moral-rep-identity') {
        bucketName = 'sas-personne-moral-rep-identity';
        fullPath = fileName;
      }

      // Upload the file to Supabase storage
      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(fullPath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (error) throw error;

      // Return the path where the file was stored
      return { filePath: data?.path || fullPath };
    } catch (error) {
      console.error('Error uploading file:', error);
      return { error: error as Error };
    }
  },

  /**
   * Get a signed URL for a file in Supabase storage
   * @param filePath The path of the file in storage
   * @returns The signed URL of the file valid for 24 hours
   */
  async getFileUrl(filePath: string): Promise<string> {
    console.log('=== GET FILE URL DEBUG ===');
    console.log('Original filePath:', filePath);
    
    // Determine the bucket based on the filePath
    let bucketName = 'documents'; // Default bucket
    let cleanFilePath = filePath;
    
    // Handle legacy bucket detection
    if (filePath.includes('certificates')) {
      bucketName = 'certificates';
      // Only remove the prefix if it's at the start of the path
      if (filePath.startsWith('certificates/')) {
        cleanFilePath = filePath.substring('certificates/'.length);
      }
    } else if (filePath.includes('domiciliations')) {
      bucketName = 'domiciliations';
      if (filePath.startsWith('domiciliations/')) {
        cleanFilePath = filePath.substring('domiciliations/'.length);
      }
    } else if (filePath.includes('bails')) {
      bucketName = 'bails';
      if (filePath.startsWith('bails/')) {
        cleanFilePath = filePath.substring('bails/'.length);
      }
    } else if (filePath.includes('comp-elements')) {
      bucketName = 'comp-elements';
      if (filePath.startsWith('comp-elements/')) {
        cleanFilePath = filePath.substring('comp-elements/'.length);
      }
    }
    // Handle SAS bucket detection
    else if (filePath.includes('sas-personne-physique-identity') || filePath.includes('sas-physique-identity')) {
      bucketName = 'sas-personne-physique-identity';
      if (filePath.startsWith('sas-personne-physique-identity/')) {
        cleanFilePath = filePath.substring('sas-personne-physique-identity/'.length);
      }
    } else if (filePath.includes('sas-personne-physique-adresse') || filePath.includes('sas-physique-adresse')) {
      bucketName = 'sas-personne-physique-adresse';
      if (filePath.startsWith('sas-personne-physique-adresse/')) {
        cleanFilePath = filePath.substring('sas-personne-physique-adresse/'.length);
      }
    } else if (filePath.includes('sas-personne-morale-registre') || filePath.includes('sas-morale-registre')) {
      bucketName = 'sas-personne-morale-registre';
      if (filePath.startsWith('sas-personne-morale-registre/')) {
        cleanFilePath = filePath.substring('sas-personne-morale-registre/'.length);
      }
    } else if (filePath.includes('sas-personne-morale-statut') || filePath.includes('sas-morale-statut')) {
      bucketName = 'sas-personne-morale-statut';
      if (filePath.startsWith('sas-personne-morale-statut/')) {
        cleanFilePath = filePath.substring('sas-personne-morale-statut/'.length);
      }
    } else if (filePath.includes('sas-personne-moral-rep-identity') || filePath.includes('sas-moral-rep-identity')) {
      bucketName = 'sas-personne-moral-rep-identity';
      if (filePath.startsWith('sas-personne-moral-rep-identity/')) {
        cleanFilePath = filePath.substring('sas-personne-moral-rep-identity/'.length);
      }
    }
    
    console.log('Selected bucket:', bucketName);
    console.log('Cleaned file path:', cleanFilePath);
    
    // Try first with the cleaned path
    let { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUrl(cleanFilePath, 86400);
    
    console.log('Supabase response with cleaned path:', { data, error });
    
    // If that fails, try with the original path
    if (error) {
      console.log('First attempt failed, trying with original path...');
      ({ data, error } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(filePath, 86400));
      
      console.log('Supabase response with original path:', { data, error });
    }
    
    // Special fallback handling for comp-elements (legacy support)
    if (error && bucketName === 'comp-elements') {
      console.log('Attempting fallback to documents bucket for comp-elements...');
      const { data: fallbackData, error: fallbackError } = await supabase.storage
        .from('documents')
        .createSignedUrl(filePath, 86400);
      
      console.log('Fallback response:', { fallbackData, fallbackError });
      
      if (!fallbackError && fallbackData?.signedUrl) {
        return fallbackData.signedUrl;
      }
    }
    
    // For SAS files, try fallback to documents bucket if not found in specific bucket
    if (error && bucketName.startsWith('sas-')) {
      console.log(`SAS file not found in ${bucketName}, trying documents bucket...`);
      const { data: fallbackData, error: fallbackError } = await supabase.storage
        .from('documents')
        .createSignedUrl(filePath, 86400);
      
      console.log('SAS fallback response:', { fallbackData, fallbackError });
      
      if (!fallbackError && fallbackData?.signedUrl) {
        return fallbackData.signedUrl;
      }
    }
    
    if (error) {
      console.error('Error creating signed URL:', error);
      console.error('Bucket used:', bucketName);
      console.error('Clean file path used:', cleanFilePath);
      console.error('Original file path:', filePath);
      return '';
    }
    
    return data?.signedUrl || '';
  },

  /**
   * Delete a file from Supabase storage
   * @param filePath The path of the file to delete
   * @returns Object indicating success or error
   */
  async deleteFile(filePath: string): Promise<{ success?: boolean; error?: Error }> {
    try {
      // Determine the bucket based on the filePath
      let bucketName = 'documents'; // Default bucket
      let cleanFilePath = filePath;
      
      // Handle legacy bucket detection
      if (filePath.includes('certificates')) {
        bucketName = 'certificates';
        cleanFilePath = filePath.replace(/^certificates\//, '');
      } else if (filePath.includes('domiciliations')) {
        bucketName = 'domiciliations';
        cleanFilePath = filePath.replace(/^domiciliations\//, '');
      } else if (filePath.includes('bails')) {
        bucketName = 'bails';
        cleanFilePath = filePath.replace(/^bails\//, '');
      } else if (filePath.includes('comp-elements')) {
        bucketName = 'comp-elements';
        cleanFilePath = filePath.replace(/^comp-elements\//, '');
      }
      // Handle SAS bucket detection
      else if (filePath.includes('sas-personne-physique-identity') || filePath.includes('sas-physique-identity')) {
        bucketName = 'sas-personne-physique-identity';
        cleanFilePath = filePath.replace(/^sas-personne-physique-identity\//, '');
      } else if (filePath.includes('sas-personne-physique-adresse') || filePath.includes('sas-physique-adresse')) {
        bucketName = 'sas-personne-physique-adresse';
        cleanFilePath = filePath.replace(/^sas-personne-physique-adresse\//, '');
      } else if (filePath.includes('sas-personne-morale-registre') || filePath.includes('sas-morale-registre')) {
        bucketName = 'sas-personne-morale-registre';
        cleanFilePath = filePath.replace(/^sas-personne-morale-registre\//, '');
      } else if (filePath.includes('sas-personne-morale-statut') || filePath.includes('sas-morale-statut')) {
        bucketName = 'sas-personne-morale-statut';
        cleanFilePath = filePath.replace(/^sas-personne-morale-statut\//, '');
      } else if (filePath.includes('sas-personne-moral-rep-identity') || filePath.includes('sas-moral-rep-identity')) {
        bucketName = 'sas-personne-moral-rep-identity';
        cleanFilePath = filePath.replace(/^sas-personne-moral-rep-identity\//, '');
      }
      
      const { error } = await supabase.storage
        .from(bucketName)
        .remove([cleanFilePath]);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error deleting file:', error);
      return { error: error as Error };
    }
  }
};