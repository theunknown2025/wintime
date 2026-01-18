import { supabase } from '../utils/supabaseClient';
import { FileWithPreview } from '../types/file';

const PIECE_IDENTITE_BUCKET = 'sarlau-gerance-identity';
const JUSTIFICATIF_DOMICILE_BUCKET = 'sarlau-gerance-adress';

// Data interfaces for SARLAU
export interface SarlauGerantNonAssocie {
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
  pieceIdentite?: FileWithPreview;
  justificatifDomicile?: FileWithPreview;
}

export interface SarlauGeranceData {
  id?: string;
  demande_id: string;
  has_gerants_non_associes: boolean;
  nombre_gerants: number;
  type_gerance?: 'conjointe' | 'disjointe' | null;
  gerants?: SarlauGerantNonAssocie[];
  created_at?: string;
  updated_at?: string;
}

export interface SarlauGeranceFormData {
  hasGerantsNonAssocies: string;
  nombreGerants: number;
  typeGerance?: string;
  gerantsNonAssocies: SarlauGerantNonAssocie[];
}

/**
 * Upload a file to a specific storage bucket
 */
const uploadFile = async (file: FileWithPreview, bucket: string, userId: string): Promise<string> => {
  // Extract file extension from the original file name if available, or from the preview URL
  let fileExt = '';
  if (file.name) {
    fileExt = file.name.split('.').pop() || '';
  } else if (file.preview) {
    // If it's already uploaded and has a preview URL, return that URL
    if (file.preview.startsWith('http')) {
      return file.preview;
    }
    fileExt = file.preview.split('.').pop() || '';
  }

  if (!fileExt) {
    fileExt = 'png'; // Default extension if none found
  }

  const fileName = `${userId}-${Date.now()}.${fileExt}`;
  
  // If file is already a File object
  let fileToUpload = file as File;
  
  // If it's not a File object (e.g., it's our FileWithPreview type with only preview)
  if (!(file instanceof File) && file.preview) {
    // Convert to blob and then to File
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
    throw new Error(`Error uploading file: ${error.message}`);
  }
  
  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(fileName);
    
  return publicUrl;
};

/**
 * Save a single gerant's data and files for SARLAU
 */
const saveGerant = async (
  gerant: SarlauGerantNonAssocie,
  sarlauGeranceId: string,
  userId: string
): Promise<any> => {
  let pieceIdentiteUrl: string | undefined;
  let justificatifDomicileUrl: string | undefined;
  
  // Upload piece d'identite if provided
  if (gerant.pieceIdentite) {
    pieceIdentiteUrl = await uploadFile(gerant.pieceIdentite, PIECE_IDENTITE_BUCKET, userId);
  }
  
  // Upload justificatif de domicile if provided
  if (gerant.justificatifDomicile) {
    justificatifDomicileUrl = await uploadFile(gerant.justificatifDomicile, JUSTIFICATIF_DOMICILE_BUCKET, userId);
  }
  
  const gerantData = {
    sarlau_gerance_id: sarlauGeranceId,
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
    .from('sarlau_gerance_gerants')
    .insert([gerantData])
    .select('id')
    .single();
  
  if (error) {
    throw error;
  }
  
  return data;
};

/**
 * Delete all gerants for a sarlau_gerance record
 */
const deleteGerants = async (sarlauGeranceId: string): Promise<void> => {
  // First get all gerants to get file URLs
  const { data: gerantsData, error: fetchError } = await supabase
    .from('sarlau_gerance_gerants')
    .select('*')
    .eq('sarlau_gerance_id', sarlauGeranceId);
  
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
    .from('sarlau_gerance_gerants')
    .delete()
    .eq('sarlau_gerance_id', sarlauGeranceId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Save SARLAU Gerance data
 */
export const saveSarlauGerance = async (
  formData: SarlauGeranceFormData,
  demandeId: string,
  userId: string
): Promise<{ data: SarlauGeranceData | null; error: Error | null }> => {
  try {
    // Check if a record already exists
    const { data: existingData } = await supabase
      .from('sarlau_gerance_associe')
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
    
    let sarlauGeranceId;
    
    if (existingData?.id) {
      // Update existing record
      const { error: updateError } = await supabase
        .from('sarlau_gerance_associe')
        .update(mainData)
        .eq('id', existingData.id);
      
      if (updateError) {
        throw updateError;
      }
      
      sarlauGeranceId = existingData.id;
      
      // Delete existing gerants to replace with new ones
      await deleteGerants(sarlauGeranceId);
    } else {
      // Insert new record
      const { data: insertedData, error: insertError } = await supabase
        .from('sarlau_gerance_associe')
        .insert([mainData])
        .select('id')
        .single();
      
      if (insertError) {
        throw insertError;
      }
      
      sarlauGeranceId = insertedData.id;
    }
    
    // Save gerants if applicable
    if (hasGerants && formData.gerantsNonAssocies.length > 0) {
      for (const gerant of formData.gerantsNonAssocies) {
        await saveGerant(gerant, sarlauGeranceId, userId);
      }
    }
    
    // Get the complete saved data to return
    const { data: savedData, error: fetchError } = await getSarlauGeranceByDemandeId(demandeId);
    
    if (fetchError) {
      throw fetchError;
    }
    
    return { data: savedData, error: null };
  } catch (error) {
    console.error('Error saving SARLAU Gerance data:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Get SARLAU Gerance data by demande ID, including gerants
 */
export const getSarlauGeranceByDemandeId = async (
  demandeId: string
): Promise<{ data: SarlauGeranceData | null; error: Error | null }> => {
  try {
    // Get main record
    const { data: mainData, error: mainError } = await supabase
      .from('sarlau_gerance_associe')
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
      .from('sarlau_gerance_gerants')
      .select('*')
      .eq('sarlau_gerance_id', mainData.id);
    
    if (gerantsError) {
      throw gerantsError;
    }
    
    // Map DB gerants to the expected format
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
      pieceIdentite: g.piece_identite_url ? { preview: g.piece_identite_url } as FileWithPreview : undefined,
      justificatifDomicile: g.justificatif_domicile_url ? { preview: g.justificatif_domicile_url } as FileWithPreview : undefined
    })) : [];
    
    // Combine into complete result
    const result: SarlauGeranceData = {
      ...mainData,
      has_gerants_non_associes: mainData.has_gerants_non_associes,
      gerants: mappedGerants
    };
    
    return { data: result, error: null };
  } catch (error) {
    console.error('Error fetching SARLAU Gerance data:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Delete SARLAU Gerance data for a demande
 */
export const deleteSarlauGerance = async (
  demandeId: string
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Get the record to find the ID
    const { data: mainData, error: mainError } = await supabase
      .from('sarlau_gerance_associe')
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
      .from('sarlau_gerance_associe')
      .delete()
      .eq('id', mainData.id);
    
    if (deleteError) {
      throw deleteError;
    }
    
    return { success: true, error: null };
  } catch (error) {
    console.error('Error deleting SARLAU Gerance data:', error);
    return { success: false, error: error as Error };
  }
}; 