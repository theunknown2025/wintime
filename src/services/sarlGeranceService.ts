import { supabase } from '../utils/supabaseClient';
import { FileWithPreview } from '../types/file';

const PIECE_IDENTITE_BUCKET = 'sarl-gerance-identity';
const JUSTIFICATIF_DOMICILE_BUCKET = 'sarl-gerance-adress';

// Data interfaces
export interface GerantNonAssocie {
  id?: string;
  nom: string;
  prenom: string;
  nationalite: string;
  dateNaissance: string;
  lieuNaissance: string;
  typeIdentite: 'cin' | 'carte_sejour' | 'passeport';
  numeroIdentite: string;
  dateValidite: string;
  adressePostale: string;
  pieceIdentiteFile?: FileWithPreview;
  justificatifDomicileFile?: FileWithPreview;
}

export interface SarlGeranceData {
  id?: string;
  demande_id: string;
  has_gerants_non_associes: boolean;
  nombre_gerants: number;
  type_gerance?: 'conjointe' | 'disjointe' | null;
  gerants?: GerantNonAssocie[];
  created_at?: string;
  updated_at?: string;
}

export interface SarlGeranceFormData {
  hasGerantsNonAssocies: string;
  nombreGerants: number;
  typeGerance?: string;
  gerantsNonAssocies: GerantNonAssocie[];
}

/**
 * Test bucket access to debug the "Bucket not found" issue
 */
export const testBucketAccess = async (): Promise<{ success: boolean; error?: string }> => {
  try {
    // Test if buckets exist by trying to list files (this will fail if bucket doesn't exist)
    const { data: identityData, error: identityError } = await supabase.storage
      .from(PIECE_IDENTITE_BUCKET)
      .list('', { limit: 1 });
    
    if (identityError) {
      console.error('Identity bucket error:', identityError);
      return { success: false, error: `Identity bucket error: ${identityError.message}` };
    }
    
    const { data: addressData, error: addressError } = await supabase.storage
      .from(JUSTIFICATIF_DOMICILE_BUCKET)
      .list('', { limit: 1 });
    
    if (addressError) {
      console.error('Address bucket error:', addressError);
      return { success: false, error: `Address bucket error: ${addressError.message}` };
    }
    
    console.log('Bucket test successful');
    console.log('PIECE_IDENTITE_BUCKET:', PIECE_IDENTITE_BUCKET);
    console.log('JUSTIFICATIF_DOMICILE_BUCKET:', JUSTIFICATIF_DOMICILE_BUCKET);
    
    return { success: true };
  } catch (error) {
    console.error('Bucket test failed:', error);
    return { success: false, error: (error as Error).message };
  }
};

/**
 * Upload a file to a specific storage bucket
 * Supports both fresh File uploads and already-uploaded FileWithPreview objects (with HTTP URLs).
 */
const uploadFile = async (file: FileWithPreview, bucket: string, userId: string): Promise<string> => {
  try {
    // If the preview is already a public HTTP URL, reuse it instead of uploading again
    if (file.preview && file.preview.startsWith('http')) {
      return file.preview;
    }

    // Extract file extension from the original file name if available, or from the preview URL
    let fileExt = '';
    if (file.name) {
      fileExt = file.name.split('.').pop() || '';
    } else if (file.preview) {
      fileExt = file.preview.split('.').pop() || '';
    }

    if (!fileExt) {
      fileExt = 'png'; // Default extension if none found
    }

    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    console.log('Uploading file to bucket:', bucket, 'with filename:', fileName);

    // Ensure we have a real File object to upload
    let fileToUpload: File = file as File;
    if (!(file instanceof File) && file.preview) {
      try {
        const response = await fetch(file.preview);
        const blob = await response.blob();
        fileToUpload = new File([blob], fileName, { type: blob.type });
      } catch (error) {
        console.error('Error converting preview to file:', error);
        throw new Error('Failed to process file for upload');
      }
    }

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, fileToUpload);

    if (error) {
      console.error('Upload error:', error);
      console.error('Bucket:', bucket, 'FileName:', fileName);
      throw new Error(`Error uploading file: ${error.message}`);
    }

    console.log('Upload successful, data:', data);

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    console.log('Generated public URL:', publicUrl);
    console.log('Bucket used:', bucket);

    return publicUrl;
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

/**
 * Save a single gerant's data and files
 */
const saveGerant = async (
  gerant: GerantNonAssocie,
  sarlGeranceId: string,
  userId: string
): Promise<any> => {
  let pieceIdentiteUrl: string | undefined;
  let justificatifDomicileUrl: string | undefined;
  
  // Upload piece d'identite if provided
  if (gerant.pieceIdentiteFile) {
    pieceIdentiteUrl = await uploadFile(gerant.pieceIdentiteFile, PIECE_IDENTITE_BUCKET, userId);
  }
  
  // Upload justificatif de domicile if provided
  if (gerant.justificatifDomicileFile) {
    justificatifDomicileUrl = await uploadFile(gerant.justificatifDomicileFile, JUSTIFICATIF_DOMICILE_BUCKET, userId);
  }
  
  const gerantData = {
    sarl_gerance_id: sarlGeranceId,
    nom: gerant.nom,
    prenom: gerant.prenom,
    nationalite: gerant.nationalite,
    date_naissance: gerant.dateNaissance,
    lieu_naissance: gerant.lieuNaissance,
    type_identite: gerant.typeIdentite,
    numero_identite: gerant.numeroIdentite,
    date_validite: gerant.dateValidite,
    adresse_postale: gerant.adressePostale,
    piece_identite_url: pieceIdentiteUrl,
    justificatif_domicile_url: justificatifDomicileUrl,
  };
  
  const { data, error } = await supabase
    .from('sarl_gerance_gerants')
    .insert([gerantData])
    .select('id')
    .single();
  
  if (error) {
    throw error;
  }
  
  return data;
};

/**
 * Delete all gerants for a sarl_gerance record
 */
const deleteGerants = async (sarlGeranceId: string): Promise<void> => {
  // First get all gerants to get file URLs
  const { data: gerantsData, error: fetchError } = await supabase
    .from('sarl_gerance_gerants')
    .select('*')
    .eq('sarl_gerance_id', sarlGeranceId);
  
  if (fetchError) {
    throw fetchError;
  }
  
  // Delete files from storage buckets
  if (gerantsData) {
    for (const gerant of gerantsData) {
      if (gerant.piece_identite_url) {
        const pieceIdentitePath = gerant.piece_identite_url.split('/').pop();
        if (pieceIdentitePath) {
          await supabase.storage
            .from(PIECE_IDENTITE_BUCKET)
            .remove([pieceIdentitePath]);
        }
      }
      
      if (gerant.justificatif_domicile_url) {
        const justificatifPath = gerant.justificatif_domicile_url.split('/').pop();
        if (justificatifPath) {
          await supabase.storage
            .from(JUSTIFICATIF_DOMICILE_BUCKET)
            .remove([justificatifPath]);
        }
      }
    }
  }
  
  // Delete all gerants records
  const { error: deleteError } = await supabase
    .from('sarl_gerance_gerants')
    .delete()
    .eq('sarl_gerance_id', sarlGeranceId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Save SARL Gerance data
 */
export const saveSarlGerance = async (
  formData: SarlGeranceFormData,
  demandeId: string,
  userId: string
): Promise<{ data: SarlGeranceData | null; error: Error | null }> => {
  try {
    // Check if a record already exists
    const { data: existingData } = await supabase
      .from('sarl_gerance')
      .select('id')
      .eq('demande_id', demandeId)
      .single();
    
    // Prepare main record data
    const hasGerants = formData.hasGerantsNonAssocies === 'oui';
    const mainData = {
      demande_id: demandeId,
      has_gerants_non_associes: hasGerants,
      nombre_gerants: hasGerants ? formData.nombreGerants : 0,
      type_gerance: formData.typeGerance || null,
      updated_at: new Date().toISOString()
    };
    
    let sarlGeranceId;
    
    if (existingData?.id) {
      // Update existing record
      const { error: updateError } = await supabase
        .from('sarl_gerance')
        .update(mainData)
        .eq('id', existingData.id);
      
      if (updateError) {
        throw updateError;
      }
      
      sarlGeranceId = existingData.id;
      
      // Delete existing gerants to replace with new ones
      await deleteGerants(sarlGeranceId);
    } else {
      // Insert new record
      const { data: insertedData, error: insertError } = await supabase
        .from('sarl_gerance')
        .insert([mainData])
        .select('id')
        .single();
      
      if (insertError) {
        throw insertError;
      }
      
      sarlGeranceId = insertedData.id;
    }
    
    // Save gerants if applicable
    if (hasGerants && formData.gerantsNonAssocies.length > 0) {
      for (const gerant of formData.gerantsNonAssocies) {
        await saveGerant(gerant, sarlGeranceId, userId);
      }
    }
    
    // Get the complete saved data to return
    const { data: savedData, error: fetchError } = await getSarlGeranceByDemandeId(demandeId);
    
    if (fetchError) {
      throw fetchError;
    }
    
    return { data: savedData, error: null };
  } catch (error) {
    console.error('Error saving SARL Gerance data:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Get SARL Gerance data by demande ID, including gerants
 */
export const getSarlGeranceByDemandeId = async (
  demandeId: string
): Promise<{ data: SarlGeranceData | null; error: Error | null }> => {
  try {
    // Get main record
    const { data: mainData, error: mainError } = await supabase
      .from('sarl_gerance')
      .select('*')
      .eq('demande_id', demandeId)
      .single();
    
    if (mainError) {
      throw mainError;
    }
    
    if (!mainData) {
      return { data: null, error: null };
    }
    
    // Get associated gerants
    const { data: gerantsData, error: gerantsError } = await supabase
      .from('sarl_gerance_gerants')
      .select('*')
      .eq('sarl_gerance_id', mainData.id);
    
    if (gerantsError) {
      throw gerantsError;
    }
    
  // Map DB gerants to the expected format, including file preview URLs
  const mappedGerants = gerantsData ? gerantsData.map(g => ({
    id: g.id,
    nom: g.nom,
    prenom: g.prenom,
    nationalite: g.nationalite,
    dateNaissance: g.date_naissance,
    lieuNaissance: g.lieu_naissance,
    typeIdentite: g.type_identite as 'cin' | 'carte_sejour' | 'passeport',
    numeroIdentite: g.numero_identite,
    dateValidite: g.date_validite,
    adressePostale: g.adresse_postale,
    pieceIdentiteFile: g.piece_identite_url
      ? ({ preview: g.piece_identite_url } as FileWithPreview)
      : undefined,
    justificatifDomicileFile: g.justificatif_domicile_url
      ? ({ preview: g.justificatif_domicile_url } as FileWithPreview)
      : undefined
  })) : [];
    
    // Combine into complete result
    const result: SarlGeranceData = {
      ...mainData,
      has_gerants_non_associes: mainData.has_gerants_non_associes,
      gerants: mappedGerants
    };
    
    return { data: result, error: null };
  } catch (error) {
    console.error('Error fetching SARL Gerance data:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Delete SARL Gerance data for a demande
 */
export const deleteSarlGerance = async (
  demandeId: string
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Get the record to find the ID
    const { data: mainData, error: mainError } = await supabase
      .from('sarl_gerance')
      .select('id')
      .eq('demande_id', demandeId)
      .single();
    
    if (mainError) {
      throw mainError;
    }
    
    if (!mainData) {
      return { success: true, error: null }; // Nothing to delete
    }
    
    // Delete associated gerants and their files
    await deleteGerants(mainData.id);
    
    // Delete the main record
    const { error: deleteError } = await supabase
      .from('sarl_gerance')
      .delete()
      .eq('id', mainData.id);
    
    if (deleteError) {
      throw deleteError;
    }
    
    return { success: true, error: null };
  } catch (error) {
    console.error('Error deleting SARL Gerance data:', error);
    return { success: false, error: error as Error };
  }
}; 