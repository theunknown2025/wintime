import { supabase } from '../utils/supabaseClient';
import { FileWithPreview } from '../types/file';

// Storage bucket names for SAS personne morale files
const REGISTRE_BUCKET = 'sas-personne-morale-registre';
const STATUT_BUCKET = 'sas-personne-morale-statut';
const REPRESENTANT_IDENTITY_BUCKET = 'sas-personne-moral-rep-identity';

// Interface for personne morale
export interface PersonneMorale {
  id?: string; // Database ID for saved records
  nom_societe: string;
  pourcentage: number;
  numero_rc: string;
  activite: string;
  is_president: boolean;
  representant_nom: string;
  representant_prenom: string;
  representant_nationalite: string;
  representant_date_naissance: string;
  representant_lieu_naissance: string;
  representant_type_identite: 'passeport' | 'cin' | 'carte_sejour';
  representant_numero_identite: string;
  representant_date_validite: string;
  representant_adresse_postale: string;
  representant_piece_identite?: FileWithPreview;
  registre_commerce?: FileWithPreview;
  statut?: FileWithPreview;
}

// Form data interface
export interface SasPersonneMoraleFormData {
  personnesMorales: PersonneMorale[];
}

/**
 * Extract file path from a full URL
 */
export const extractFilePath = (url: string): string => {
  if (!url) return '';
  
  // Handle different URL formats
  if (url.startsWith('http')) {
    const urlParts = url.split('/');
    const bucketIndex = urlParts.findIndex(part => part.includes('sas-'));
    if (bucketIndex !== -1 && bucketIndex < urlParts.length - 1) {
      return urlParts.slice(bucketIndex + 1).join('/');
    }
  }
  
  return url;
};

/**
 * Upload a file to a specific storage bucket
 */
const uploadFile = async (file: File, bucket: string, userId: string): Promise<string> => {
  // Validate file
  if (!file) {
    const error = 'File is required for upload';
    console.error('Upload error -', error);
    throw new Error(error);
  }
  
  // Check if file has required File properties
  if (typeof file.size !== 'number') {
    const error = 'File size property is missing';
    console.error('Upload error -', error);
    throw new Error(error);
  }
  
  // Handle missing file name - generate one based on type or use default
  let fileName = file.name;
  if (!fileName || fileName.trim() === '') {
    console.warn('File name is missing, generating default name');
    const fileExt = file.type ? file.type.split('/')[1] : 'bin';
    fileName = `file_${Date.now()}.${fileExt}`;
  }
  
  const timestamp = Date.now();
  const fileExtension = fileName.split('.').pop();
  const filePath = `${userId}/${timestamp}_${fileName}`;
  
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, file);
  
  if (error) {
    console.error('Storage upload error:', error);
    throw error;
  }
  
  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(filePath);
  
  return urlData.publicUrl;
};

/**
 * Get a signed URL for viewing a file from a specific storage bucket
 */
const getSignedUrlForFile = async (
  filePath: string, 
  bucket: string
): Promise<{ signedUrl?: string; error?: Error }> => {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filePath, 3600); // URL valid for 1 hour
    
    if (error) {
      throw error;
    }
    
    return { signedUrl: data?.signedUrl };
  } catch (error) {
    console.error('Error creating signed URL:', error);
    return { error: error as Error };
  }
};

/**
 * Get signed URL for personne morale registre commerce
 */
export const getSignedUrlForPersonneMoraleRegistreCommerce = async (filePath: string) => {
  return getSignedUrlForFile(filePath, REGISTRE_BUCKET);
};

/**
 * Get signed URL for personne morale statut
 */
export const getSignedUrlForPersonneMoraleStatut = async (filePath: string) => {
  return getSignedUrlForFile(filePath, STATUT_BUCKET);
};

/**
 * Get signed URL for personne morale representant piece d'identite
 */
export const getSignedUrlForPersonneMoraleRepresentantPieceIdentite = async (filePath: string) => {
  return getSignedUrlForFile(filePath, REPRESENTANT_IDENTITY_BUCKET);
};

/**
 * Save a personne morale to the database with file uploads
 */
const savePersonneMorale = async (
  personne: PersonneMorale,
  demandeId: string,
  userId: string
): Promise<any> => {
  let registreCommerceUrl: string | undefined;
  let statutUrl: string | undefined;
  let representantPieceIdentiteUrl: string | undefined;
  
  // Upload registre commerce if provided
  if (personne.registre_commerce) {
    const isBlobUrl = personne.registre_commerce.preview?.startsWith('blob:');
    const isFileInstance = personne.registre_commerce instanceof File;
    const hasFileSize = typeof personne.registre_commerce.size === 'number' && personne.registre_commerce.size > 0;
    const isStoredFile = !isBlobUrl && personne.registre_commerce.preview && !personne.registre_commerce.preview.includes('blob:');
    
    if ((isFileInstance && hasFileSize) || isBlobUrl) {
      try {
        registreCommerceUrl = await uploadFile(personne.registre_commerce as File, REGISTRE_BUCKET, userId);
      } catch (error) {
        console.error('Error uploading registre commerce:', error);
        throw new Error('Erreur lors du téléchargement du registre de commerce');
      }
    } else if (isStoredFile) {
      registreCommerceUrl = personne.registre_commerce.preview;
    }
  }
  
  // Upload statut if provided
  if (personne.statut) {
    const isBlobUrl = personne.statut.preview?.startsWith('blob:');
    const isFileInstance = personne.statut instanceof File;
    const hasFileSize = typeof personne.statut.size === 'number' && personne.statut.size > 0;
    const isStoredFile = !isBlobUrl && personne.statut.preview && !personne.statut.preview.includes('blob:');
    
    if ((isFileInstance && hasFileSize) || isBlobUrl) {
      try {
        statutUrl = await uploadFile(personne.statut as File, STATUT_BUCKET, userId);
      } catch (error) {
        console.error('Error uploading statut:', error);
        throw new Error('Erreur lors du téléchargement du statut');
      }
    } else if (isStoredFile) {
      statutUrl = personne.statut.preview;
    }
  }
  
  // Upload representant piece identite if provided
  if (personne.representant_piece_identite) {
    const isBlobUrl = personne.representant_piece_identite.preview?.startsWith('blob:');
    const isFileInstance = personne.representant_piece_identite instanceof File;
    const hasFileSize = typeof personne.representant_piece_identite.size === 'number' && personne.representant_piece_identite.size > 0;
    const isStoredFile = !isBlobUrl && personne.representant_piece_identite.preview && !personne.representant_piece_identite.preview.includes('blob:');
    
    if ((isFileInstance && hasFileSize) || isBlobUrl) {
      try {
        representantPieceIdentiteUrl = await uploadFile(personne.representant_piece_identite as File, REPRESENTANT_IDENTITY_BUCKET, userId);
      } catch (error) {
        console.error('Error uploading representant piece identite:', error);
        throw new Error('Erreur lors du téléchargement de la pièce d\'identité du représentant');
      }
    } else if (isStoredFile) {
      representantPieceIdentiteUrl = personne.representant_piece_identite.preview;
    }
  }
  
  const personneData = {
    demande_id: demandeId,
    nom_societe: personne.nom_societe,
    pourcentage: personne.pourcentage,
    numero_rc: personne.numero_rc,
    activite: personne.activite,
    is_president: personne.is_president,
    representant_nom: personne.representant_nom,
    representant_prenom: personne.representant_prenom,
    representant_nationalite: personne.representant_nationalite,
    representant_date_naissance: personne.representant_date_naissance,
    representant_lieu_naissance: personne.representant_lieu_naissance,
    representant_type_identite: personne.representant_type_identite,
    representant_numero_identite: personne.representant_numero_identite,
    representant_date_validite: personne.representant_date_validite,
    representant_adresse_postale: personne.representant_adresse_postale,
    registre_commerce_url: registreCommerceUrl,
    statut_url: statutUrl,
    representant_piece_identite_url: representantPieceIdentiteUrl,
  };
  
  if (personne.id) {
    // Update existing record
    const { data, error } = await supabase
      .from('sas_personne_morale_actionnaires')
      .update(personneData)
      .eq('id', personne.id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  } else {
    // Insert new record
    const { data, error } = await supabase
      .from('sas_personne_morale_actionnaires')
      .insert(personneData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

/**
 * Main function to save SAS personne morale actionnaires data
 */
export const saveSasPersonnesMorales = async (
  formData: SasPersonneMoraleFormData,
  demandeId: string,
  userId: string
): Promise<{ success: boolean; error?: string; data?: any }> => {
  try {
    const results = [];
    
    for (const personne of formData.personnesMorales) {
      const result = await savePersonneMorale(personne, demandeId, userId);
      results.push(result);
    }
    
    return { success: true, data: results };
  } catch (error) {
    console.error('Error saving SAS personnes morales:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Une erreur est survenue lors de la sauvegarde' 
    };
  }
};

/**
 * Get SAS personne morale actionnaires data for a specific demande
 */
export const getSasPersonnesMorales = async (
  demandeId: string
): Promise<{ success: boolean; data?: PersonneMorale[]; error?: string }> => {
  try {
    const { data, error } = await supabase
      .from('sas_personne_morale_actionnaires')
      .select('*')
      .eq('demande_id', demandeId);
    
    if (error) throw error;
    
    // Transform database records to PersonneMorale objects with FileWithPreview
    const personnesMorales: PersonneMorale[] = data.map(record => ({
      id: record.id,
      nom_societe: record.nom_societe,
      pourcentage: record.pourcentage,
      numero_rc: record.numero_rc,
      activite: record.activite,
      is_president: record.is_president,
      representant_nom: record.representant_nom,
      representant_prenom: record.representant_prenom,
      representant_nationalite: record.representant_nationalite,
      representant_date_naissance: record.representant_date_naissance,
      representant_lieu_naissance: record.representant_lieu_naissance,
      representant_type_identite: record.representant_type_identite,
      representant_numero_identite: record.representant_numero_identite,
      representant_date_validite: record.representant_date_validite,
      representant_adresse_postale: record.representant_adresse_postale,
      // Convert file URLs to FileWithPreview objects
      registre_commerce: record.registre_commerce_url ? {
        preview: record.registre_commerce_url,
        name: 'registre_commerce.pdf'
      } as FileWithPreview : undefined,
      statut: record.statut_url ? {
        preview: record.statut_url,
        name: 'statut.pdf'
      } as FileWithPreview : undefined,
      representant_piece_identite: record.representant_piece_identite_url ? {
        preview: record.representant_piece_identite_url,
        name: 'piece_identite.pdf'
      } as FileWithPreview : undefined,
    }));
    
    return { success: true, data: personnesMorales };
  } catch (error) {
    console.error('Error fetching SAS personnes morales:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Erreur lors de la récupération des données' 
    };
  }
};

/**
 * Delete a file for a personne morale
 */
export const deletePersonneMoraleFile = async (
  personneMoraleId: string,
  fileType: 'registre_commerce' | 'statut' | 'representant_piece_identite'
): Promise<{ success: boolean; error?: string }> => {
  try {
    // Get current file URL to delete from storage
    const { data: personne, error: fetchError } = await supabase
      .from('sas_personne_morale_actionnaires')
      .select(`${fileType}_url`)
      .eq('id', personneMoraleId)
      .single();
    
    if (fetchError) throw fetchError;
    
    const fileUrl = (personne as any)[`${fileType}_url`];
    if (fileUrl) {
      // Extract file path and delete from storage
      const filePath = extractFilePath(fileUrl);
      if (filePath) {
        let bucket: string;
        switch (fileType) {
          case 'registre_commerce':
            bucket = REGISTRE_BUCKET;
            break;
          case 'statut':
            bucket = STATUT_BUCKET;
            break;
          case 'representant_piece_identite':
            bucket = REPRESENTANT_IDENTITY_BUCKET;
            break;
          default:
            throw new Error(`Unknown file type: ${fileType}`);
        }
        
        const { error: deleteError } = await supabase.storage
          .from(bucket)
          .remove([filePath]);
        
        if (deleteError) {
          console.error('Error deleting file from storage:', deleteError);
          // Continue anyway to clear the database reference
        }
      }
    }
    
    // Clear the file URL in database
    const { error: updateError } = await supabase
      .from('sas_personne_morale_actionnaires')
      .update({ [`${fileType}_url`]: null })
      .eq('id', personneMoraleId);
    
    if (updateError) throw updateError;
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting personne morale file:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Erreur lors de la suppression du fichier' 
    };
  }
};

/**
 * Validation function for SAS personne morale form
 */
export const validateSasPersonnesMorales = (formData: SasPersonneMoraleFormData): string[] => {
  const errors: string[] = [];
  
  if (!formData.personnesMorales || formData.personnesMorales.length === 0) {
    errors.push('Au moins une personne morale est requise');
    return errors;
  }
  
  formData.personnesMorales.forEach((personne, index) => {
    const prefix = `Personne morale ${index + 1}:`;
    
    if (!personne.nom_societe?.trim()) {
      errors.push(`${prefix} Le nom de la société est requis`);
    }
    
    if (!personne.pourcentage || personne.pourcentage <= 0 || personne.pourcentage > 100) {
      errors.push(`${prefix} Le pourcentage doit être entre 1 et 100`);
    }
    
    if (!personne.numero_rc?.trim()) {
      errors.push(`${prefix} Le numéro RC est requis`);
    }
    
    if (!personne.activite?.trim()) {
      errors.push(`${prefix} L'activité est requise`);
    }
    
    if (!personne.representant_nom?.trim()) {
      errors.push(`${prefix} Le nom du représentant est requis`);
    }
    
    if (!personne.representant_prenom?.trim()) {
      errors.push(`${prefix} Le prénom du représentant est requis`);
    }
    
    if (!personne.representant_nationalite?.trim()) {
      errors.push(`${prefix} La nationalité du représentant est requise`);
    }
    
    if (!personne.representant_date_naissance?.trim()) {
      errors.push(`${prefix} La date de naissance du représentant est requise`);
    }
    
    if (!personne.representant_lieu_naissance?.trim()) {
      errors.push(`${prefix} Le lieu de naissance du représentant est requis`);
    }
    
    if (!personne.representant_type_identite) {
      errors.push(`${prefix} Le type d'identité du représentant est requis`);
    }
    
    if (!personne.representant_numero_identite?.trim()) {
      errors.push(`${prefix} Le numéro d'identité du représentant est requis`);
    }
    
    if (!personne.representant_date_validite?.trim()) {
      errors.push(`${prefix} La date de validité du représentant est requise`);
    }
    
    if (!personne.representant_adresse_postale?.trim()) {
      errors.push(`${prefix} L'adresse postale du représentant est requise`);
    }
  });
  
  return errors;
}; 