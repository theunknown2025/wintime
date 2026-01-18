import { supabase } from '../utils/supabaseClient';
import { FileWithPreview } from '../types/file';

// Storage bucket names for SAS actionnaires (only personne physique for now)
const IDENTITY_BUCKET = 'sas-personne-physique-identity';
const ADDRESS_BUCKET = 'sas-personne-physique-adresse';

// Interfaces
export interface PersonnePhysique {
  id?: string; // Database ID for saved records
  nom: string;
  prenom: string;
  pourcentage: number;
  nationalite: string;
  date_naissance: string;
  lieu_naissance: string;
  type_identite: 'passeport' | 'cin' | 'carte_sejour';
  numero_identite: string;
  date_validite: string;
  adresse_postale: string;
  role: 'president' | 'directeur-general' | 'autre' | 'non';
  piece_identite?: FileWithPreview;
  justificatif_domicile?: FileWithPreview;
  is_president?: boolean;
  is_directeur_general?: boolean;
  is_autre?: boolean;
  is_not_direction?: boolean;
}

export interface PersonneMorale {
  id?: string; // Database ID for saved records
  nom_societe: string;
  pourcentage: number;
  numero_rc: string;
  activite: string;
  statut_file?: FileWithPreview;
  registre_commerce_file?: FileWithPreview;
  is_president?: boolean;
  representant_nom: string;
  representant_prenom: string;
  representant_nationalite: string;
  representant_date_naissance: string;
  representant_lieu_naissance: string;
  representant_type_identite: 'passeport' | 'cin' | 'carte_sejour';
  representant_numero_identite: string;
  representant_date_validite: string;
  representant_adresse_postale: string;
  representant_piece_identite_file?: FileWithPreview;
}

export interface SasActionnairesData {
  id?: string;
  demande_id: string;
  capital_social: number;
  personnes_physiques: PersonnePhysique[];
  personnes_morales: PersonneMorale[];
  created_at?: string;
  updated_at?: string;
}

export interface SasActionnairesFormData {
  capitalSocial: number;
  nombrePersonnesPhysiques: number;
  nombrePersonnesMorales: number;
  personnesPhysiques: PersonnePhysique[];
  personnesMorales: PersonneMorale[];
}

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
    const fileExt = file.type ? file.type.split('/')[1] || 'bin' : 'bin';
    fileName = `uploaded-file.${fileExt}`;
  }
  
  const fileExt = fileName.split('.').pop() || 'unknown';
  const generatedFileName = `${userId}-${Date.now()}.${fileExt}`;
  
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(generatedFileName, file);
      
    if (error) {
      console.error('Supabase upload error:', error.message);
      throw new Error(`Error uploading file: ${error.message}`);
    }
    
    // Store the file path instead of public URL for better security
    return generatedFileName;
  } catch (uploadError) {
    console.error('Upload exception:', uploadError);
    throw uploadError;
  }
};

/**
 * Delete a file from storage
 */
const deleteFileFromStorage = async (filePath: string, bucket: string): Promise<void> => {
  if (!filePath) return;
  
  const { error } = await supabase.storage
    .from(bucket)
    .remove([filePath]);
  
  if (error) {
    console.error(`Error deleting file from ${bucket}:`, error);
    // Don't throw error as the file might not exist
  }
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
 * Get signed URL for personne physique piece d'identite
 */
export const getSignedUrlForPersonnePhysiquePieceIdentite = async (filePath: string) => {
  return getSignedUrlForFile(filePath, IDENTITY_BUCKET);
};

/**
 * Get signed URL for personne physique justificatif domicile
 */
export const getSignedUrlForPersonnePhysiqueJustificatifDomicile = async (filePath: string) => {
  return getSignedUrlForFile(filePath, ADDRESS_BUCKET);
};

/**
 * Get signed URL for personne morale registre commerce
 */
export const getSignedUrlForPersonneMoraleRegistreCommerce = async (filePath: string) => {
  return getSignedUrlForFile(filePath, 'sas-personne-morale-registre');
};

/**
 * Get signed URL for personne morale statut
 */
export const getSignedUrlForPersonneMoraleStatut = async (filePath: string) => {
  return getSignedUrlForFile(filePath, 'sas-personne-morale-statut');
};

/**
 * Get signed URL for personne morale representant piece identite
 */
export const getSignedUrlForPersonneMoraleRepresentantPieceIdentite = async (filePath: string) => {
  return getSignedUrlForFile(filePath, 'sas-personne-moral-rep-identity');
};

/**
 * Extract file path from stored URL or return as-is if it's already a path
 */
export const extractFilePath = (urlOrPath: string): string => {
  // If it's already a file path (no http), return as-is
  if (!urlOrPath.startsWith('http')) {
    return urlOrPath;
  }
  
  // Extract the file path from the URL
  const parts = urlOrPath.split('/');
  return parts[parts.length - 1];
};

/**
 * Save a single personne physique and its files
 */
const savePersonnePhysique = async (
  personne: PersonnePhysique,
  demandeId: string,
  capitalSocial: number,
  userId: string
): Promise<any> => {
  let pieceIdentiteUrl: string | undefined;
  let justificatifDomicileUrl: string | undefined;
  
  // Upload piece d'identite if provided
  if (personne.piece_identite) {
    const isBlobUrl = personne.piece_identite.preview?.startsWith('blob:');
    const isFileInstance = personne.piece_identite instanceof File;
    const hasFileSize = typeof personne.piece_identite.size === 'number' && personne.piece_identite.size > 0;
    const isStoredFile = !isBlobUrl && personne.piece_identite.preview && !personne.piece_identite.preview.includes('blob:');
    
    // Upload if it's a new file (blob URL indicates new file from FileUpload) or has File properties
    if (isBlobUrl || (isFileInstance && hasFileSize)) {
      try {
        const fileToUpload = personne.piece_identite as File;
        pieceIdentiteUrl = await uploadFile(fileToUpload, IDENTITY_BUCKET, userId);
      } catch (error) {
        console.error('Error uploading piece identite:', error);
        throw error;
      }
    } else if (isStoredFile) {
      // This is an existing file from storage, use its preview URL as the stored path
      pieceIdentiteUrl = personne.piece_identite.preview;
    }
  }
  
  // Upload justificatif de domicile if provided
  if (personne.justificatif_domicile) {
    const isBlobUrl = personne.justificatif_domicile.preview?.startsWith('blob:');
    const isFileInstance = personne.justificatif_domicile instanceof File;
    const hasFileSize = typeof personne.justificatif_domicile.size === 'number' && personne.justificatif_domicile.size > 0;
    const isStoredFile = !isBlobUrl && personne.justificatif_domicile.preview && !personne.justificatif_domicile.preview.includes('blob:');
    
    // Upload if it's a new file (blob URL indicates new file from FileUpload) or has File properties
    if (isBlobUrl || (isFileInstance && hasFileSize)) {
      try {
        const fileToUpload = personne.justificatif_domicile as File;
        justificatifDomicileUrl = await uploadFile(fileToUpload, ADDRESS_BUCKET, userId);
      } catch (error) {
        console.error('Error uploading justificatif domicile:', error);
        throw error;
      }
    } else if (isStoredFile) {
      // This is an existing file from storage, use its preview URL as the stored path
      justificatifDomicileUrl = personne.justificatif_domicile.preview;
    }
  }
  
  const personnePhysiqueData = {
    demande_id: demandeId,
    capital_social: capitalSocial,
    nom: personne.nom,
    prenom: personne.prenom,
    pourcentage: personne.pourcentage,
    nationalite: personne.nationalite,
    date_naissance: personne.date_naissance,
    lieu_naissance: personne.lieu_naissance,
    type_identite: personne.type_identite,
    numero_identite: personne.numero_identite,
    date_validite: personne.date_validite,
    adresse_postale: personne.adresse_postale,
    piece_identite_url: pieceIdentiteUrl,
    justificatif_domicile_url: justificatifDomicileUrl,
    is_president: personne.is_president || false,
    is_directeur_general: personne.is_directeur_general || false,
    is_autre: personne.is_autre || false,
    is_not_direction: personne.is_not_direction || false,
    role: personne.role
  };
  
  const { data, error } = await supabase
    .from('sas_personne_physique_actionnaires')
    .insert([personnePhysiqueData])
    .select('id')
    .single();
  
  if (error) {
    console.error('Error saving personne physique:', error);
    throw error;
  }
  
  return data;
};

/**
 * Delete all personne physique records for a demande
 */
const deletePersonnesPhysiques = async (demandeId: string): Promise<void> => {
  // First get all personne physique to get file URLs
  const { data: personnesData, error: fetchError } = await supabase
    .from('sas_personne_physique_actionnaires')
    .select('*')
    .eq('demande_id', demandeId);
  
  if (fetchError) {
    throw fetchError;
  }
  
  // Delete files from storage buckets
  if (personnesData) {
    for (const personne of personnesData) {
      if (personne.piece_identite_url) {
        await deleteFileFromStorage(personne.piece_identite_url, IDENTITY_BUCKET);
      }
      
      if (personne.justificatif_domicile_url) {
        await deleteFileFromStorage(personne.justificatif_domicile_url, ADDRESS_BUCKET);
      }
    }
  }
  
  // Delete all personne physique records
  const { error: deleteError } = await supabase
    .from('sas_personne_physique_actionnaires')
    .delete()
    .eq('demande_id', demandeId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Delete all personne morale records for a demande
 */
const deletePersonnesMorales = async (demandeId: string): Promise<void> => {
  // First get all personne morale to get file URLs
  const { data: personnesData, error: fetchError } = await supabase
    .from('sas_personne_morale_actionnaires')
    .select('*')
    .eq('demande_id', demandeId);
  
  if (fetchError) {
    throw fetchError;
  }
  
  // Delete files from storage buckets
  if (personnesData) {
    for (const personne of personnesData) {
      if (personne.registre_commerce_url) {
        await deleteFileFromStorage(personne.registre_commerce_url, 'sas-personne-morale-registre');
      }
      
      if (personne.statut_url) {
        await deleteFileFromStorage(personne.statut_url, 'sas-personne-morale-statut');
      }
      
      if (personne.representant_piece_identite_url) {
        await deleteFileFromStorage(personne.representant_piece_identite_url, 'sas-personne-moral-rep-identity');
      }
    }
  }
  
  // Delete all personne morale records
  const { error: deleteError } = await supabase
    .from('sas_personne_morale_actionnaires')
    .delete()
    .eq('demande_id', demandeId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Save a single personne morale and its files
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
  if (personne.registre_commerce_file) {
    const isBlobUrl = personne.registre_commerce_file.preview?.startsWith('blob:');
    const isFileInstance = personne.registre_commerce_file instanceof File;
    const hasFileSize = typeof personne.registre_commerce_file.size === 'number' && personne.registre_commerce_file.size > 0;
    const isStoredFile = !isBlobUrl && personne.registre_commerce_file.preview && !personne.registre_commerce_file.preview.includes('blob:');
    
    if (isBlobUrl || (isFileInstance && hasFileSize)) {
      try {
        const fileToUpload = personne.registre_commerce_file as File;
        registreCommerceUrl = await uploadFile(fileToUpload, 'sas-personne-morale-registre', userId);
      } catch (error) {
        console.error('Error uploading registre commerce:', error);
        throw error;
      }
    } else if (isStoredFile) {
      registreCommerceUrl = personne.registre_commerce_file.preview;
    }
  }
  
  // Upload statut if provided
  if (personne.statut_file) {
    const isBlobUrl = personne.statut_file.preview?.startsWith('blob:');
    const isFileInstance = personne.statut_file instanceof File;
    const hasFileSize = typeof personne.statut_file.size === 'number' && personne.statut_file.size > 0;
    const isStoredFile = !isBlobUrl && personne.statut_file.preview && !personne.statut_file.preview.includes('blob:');
    
    if (isBlobUrl || (isFileInstance && hasFileSize)) {
      try {
        const fileToUpload = personne.statut_file as File;
        statutUrl = await uploadFile(fileToUpload, 'sas-personne-morale-statut', userId);
      } catch (error) {
        console.error('Error uploading statut:', error);
        throw error;
      }
    } else if (isStoredFile) {
      statutUrl = personne.statut_file.preview;
    }
  }
  
  // Upload representant piece identite if provided
  if (personne.representant_piece_identite_file) {
    const isBlobUrl = personne.representant_piece_identite_file.preview?.startsWith('blob:');
    const isFileInstance = personne.representant_piece_identite_file instanceof File;
    const hasFileSize = typeof personne.representant_piece_identite_file.size === 'number' && personne.representant_piece_identite_file.size > 0;
    const isStoredFile = !isBlobUrl && personne.representant_piece_identite_file.preview && !personne.representant_piece_identite_file.preview.includes('blob:');
    
    if (isBlobUrl || (isFileInstance && hasFileSize)) {
      try {
        const fileToUpload = personne.representant_piece_identite_file as File;
        representantPieceIdentiteUrl = await uploadFile(fileToUpload, 'sas-personne-moral-rep-identity', userId);
      } catch (error) {
        console.error('Error uploading representant piece identite:', error);
        throw error;
      }
    } else if (isStoredFile) {
      representantPieceIdentiteUrl = personne.representant_piece_identite_file.preview;
    }
  }

  const personneMoraleData = {
    demande_id: demandeId,
    nom_societe: personne.nom_societe,
    pourcentage: personne.pourcentage,
    numero_rc: personne.numero_rc,
    activite: personne.activite,
    registre_commerce_url: registreCommerceUrl,
    statut_url: statutUrl,
    is_president: personne.is_president || false,
    representant_nom: personne.representant_nom,
    representant_prenom: personne.representant_prenom,
    representant_nationalite: personne.representant_nationalite,
    representant_date_naissance: personne.representant_date_naissance,
    representant_lieu_naissance: personne.representant_lieu_naissance,
    representant_type_identite: personne.representant_type_identite,
    representant_numero_identite: personne.representant_numero_identite,
    representant_date_validite: personne.representant_date_validite,
    representant_adresse_postale: personne.representant_adresse_postale,
    representant_piece_identite_url: representantPieceIdentiteUrl
  };
  
  const { data, error } = await supabase
    .from('sas_personne_morale_actionnaires')
    .insert([personneMoraleData])
    .select('id')
    .single();
  
  if (error) {
    console.error('Error saving personne morale:', error);
    throw error;
  }
  
  return data;
};

/**
 * Main function to save SAS actionnaires data
 */
export const saveSasActionnaires = async (
  formData: SasActionnairesFormData,
  demandeId: string,
  userId: string
): Promise<{ data: SasActionnairesData | null; error: Error | null }> => {
  try {
    console.log('=== DEBUG: saveSasActionnaires called ===');
    console.log('formData:', JSON.stringify(formData, null, 2));
    console.log('demandeId:', demandeId);
    console.log('userId:', userId);

    // Validate required parameters
    if (!demandeId) {
      throw new Error('demandeId is required');
    }
    if (!userId) {
      throw new Error('userId is required');
    }

    // Save capital social to demandes table
    const { error: capitalSocialError } = await supabase
      .from('demandes')
      .update({ capital_social: formData.capitalSocial })
      .eq('id', demandeId);

    if (capitalSocialError) {
      throw capitalSocialError;
    }

    // Delete existing records to replace with new ones
    await deletePersonnesPhysiques(demandeId);
    await deletePersonnesMorales(demandeId);

    // Save personnes physiques
    if (formData.personnesPhysiques.length > 0) {
      for (const [index, personne] of formData.personnesPhysiques.entries()) {
        console.log(`=== DEBUG: Processing personne physique ${index + 1} ===`, personne);
        
        // Validate required fields
        if (!personne.nom || !personne.prenom) {
          console.error(`=== DEBUG: Missing required fields for personne physique ${index + 1} ===`);
          throw new Error(`Personne physique ${index + 1}: Nom et prénom sont requis`);
        }
        
        try {
          await savePersonnePhysique(personne, demandeId, formData.capitalSocial, userId);
          console.log(`=== DEBUG: Successfully processed personne physique ${index + 1} ===`);
        } catch (error) {
          console.error(`=== DEBUG: Error processing personne physique ${index + 1} ===`, error);
          throw new Error(`Erreur lors de la sauvegarde de la personne physique ${index + 1}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        }
      }
    }
    
    // Save personnes morales
    if (formData.personnesMorales.length > 0) {
      for (const [index, personne] of formData.personnesMorales.entries()) {
        console.log(`=== DEBUG: Processing personne morale ${index + 1} ===`, personne);
        
        // Validate required fields
        if (!personne.nom_societe || !personne.representant_nom || !personne.representant_prenom) {
          console.error(`=== DEBUG: Missing required fields for personne morale ${index + 1} ===`);
          throw new Error(`Personne morale ${index + 1}: Nom de société et nom/prénom du représentant sont requis`);
        }
        
        try {
          await savePersonneMorale(personne, demandeId, userId);
          console.log(`=== DEBUG: Successfully processed personne morale ${index + 1} ===`);
        } catch (error) {
          console.error(`=== DEBUG: Error processing personne morale ${index + 1} ===`, error);
          throw new Error(`Erreur lors de la sauvegarde de la personne morale ${index + 1}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        }
      }
    }
    
    // Fetch and return the complete saved data
    console.log('=== DEBUG: Fetching saved data ===');
    const { data: savedData, error: fetchError } = await getSasActionnaires(demandeId);
    
    if (fetchError) {
      throw fetchError;
    }
    
    return { data: savedData, error: null };
  } catch (error) {
    console.error('Error saving SAS actionnaires:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Get SAS actionnaires data by demande ID
 */
export const getSasActionnaires = async (
  demandeId: string
): Promise<{ data: SasActionnairesData | null; error: Error | null }> => {
  try {
    // Get capital social from demandes table
    const { data: demandeData, error: demandeError } = await supabase
      .from('demandes')
      .select('capital_social')
      .eq('id', demandeId)
      .single();
    
    if (demandeError) {
      throw demandeError;
    }
    
    // Get personnes physiques
    const { data: personnesPhysiques, error: physiquesError } = await supabase
      .from('sas_personne_physique_actionnaires')
      .select('*')
      .eq('demande_id', demandeId);
    
    if (physiquesError) {
      throw physiquesError;
    }
    
    // Get personnes morales
    const { data: personnesMorales, error: moralesError } = await supabase
      .from('sas_personne_morale_actionnaires')
      .select('*')
      .eq('demande_id', demandeId);
    
    if (moralesError) {
      throw moralesError;
    }
    
    // Map database personnes physiques to component format
    const mappedPersonnesPhysiques: PersonnePhysique[] = personnesPhysiques ? personnesPhysiques.map(p => ({
      id: p.id, // Include database ID for file deletion
      nom: p.nom,
      prenom: p.prenom,
      pourcentage: p.pourcentage,
      nationalite: p.nationalite,
      date_naissance: p.date_naissance,
      lieu_naissance: p.lieu_naissance,
      type_identite: p.type_identite as 'passeport' | 'cin' | 'carte_sejour',
      numero_identite: p.numero_identite,
      date_validite: p.date_validite,
      adresse_postale: p.adresse_postale,
      piece_identite: p.piece_identite_url ? { 
        preview: p.piece_identite_url,
        name: 'Pièce d\'identité'
      } as FileWithPreview : undefined,
      justificatif_domicile: p.justificatif_domicile_url ? { 
        preview: p.justificatif_domicile_url,
        name: 'Justificatif de domicile'
      } as FileWithPreview : undefined,
      role: p.role as 'president' | 'directeur-general' | 'autre' | 'non',
      is_president: p.is_president,
      is_directeur_general: p.is_directeur_general,
      is_autre: p.is_autre,
      is_not_direction: p.is_not_direction
    })) : [];
    
    // Map database personnes morales to component format
    const mappedPersonnesMorales: PersonneMorale[] = personnesMorales ? personnesMorales.map(p => ({
      id: p.id, // Include database ID for file deletion
      nom_societe: p.nom_societe,
      pourcentage: p.pourcentage,
      numero_rc: p.numero_rc,
      activite: p.activite,
      is_president: p.is_president,
      representant_nom: p.representant_nom,
      representant_prenom: p.representant_prenom,
      representant_nationalite: p.representant_nationalite,
      representant_date_naissance: p.representant_date_naissance,
      representant_lieu_naissance: p.representant_lieu_naissance,
      representant_type_identite: p.representant_type_identite as 'passeport' | 'cin' | 'carte_sejour',
      representant_numero_identite: p.representant_numero_identite,
      representant_date_validite: p.representant_date_validite,
      representant_adresse_postale: p.representant_adresse_postale,
      registre_commerce_file: p.registre_commerce_url ? { 
        preview: p.registre_commerce_url,
        name: 'Registre de commerce'
      } as FileWithPreview : undefined,
      statut_file: p.statut_url ? { 
        preview: p.statut_url,
        name: 'Statut de la société'
      } as FileWithPreview : undefined,
      representant_piece_identite_file: p.representant_piece_identite_url ? { 
        preview: p.representant_piece_identite_url,
        name: 'Pièce d\'identité du représentant'
      } as FileWithPreview : undefined
    })) : [];
    
    const result: SasActionnairesData = {
      demande_id: demandeId,
      capital_social: demandeData.capital_social || 0,
      personnes_physiques: mappedPersonnesPhysiques,
      personnes_morales: mappedPersonnesMorales
    };
    
    return { data: result, error: null };
  } catch (error) {
    console.error('Error fetching SAS actionnaires:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Delete a specific personne physique file (piece identite or justificatif domicile)
 */
export const deletePersonnePhysiqueFile = async (
  personneId: string,
  fileType: 'piece_identite' | 'justificatif_domicile'
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Get the current file URL
    const { data: personneData, error: fetchError } = await supabase
      .from('sas_personne_physique_actionnaires')
      .select(`${fileType}_url`)
      .eq('id', personneId)
      .single();
    
    if (fetchError) {
      throw fetchError;
    }
    
    const fileUrl = (personneData as any)[`${fileType}_url`];
    if (fileUrl) {
      // Delete from storage
      const bucket = fileType === 'piece_identite' ? IDENTITY_BUCKET : ADDRESS_BUCKET;
      await deleteFileFromStorage(fileUrl, bucket);
    }
    
    // Update database to remove file URL
    const { error: updateError } = await supabase
      .from('sas_personne_physique_actionnaires')
      .update({ [`${fileType}_url`]: null })
      .eq('id', personneId);
    
    if (updateError) {
      throw updateError;
    }
    
    return { success: true, error: null };
  } catch (error) {
    console.error(`Error deleting ${fileType}:`, error);
    return { success: false, error: error as Error };
  }
};

/**
 * Delete SAS actionnaires data and all related records
 */
export const deleteSasActionnaires = async (
  demandeId: string
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Delete all related records and files
    await deletePersonnesPhysiques(demandeId);
    await deletePersonnesMorales(demandeId);
    
    // Clear capital social from demandes table
    const { error: updateError } = await supabase
      .from('demandes')
      .update({ capital_social: null })
      .eq('id', demandeId);
    
    if (updateError) {
      throw updateError;
    }
    
    return { success: true, error: null };
  } catch (error) {
    console.error('Error deleting SAS actionnaires:', error);
    return { success: false, error: error as Error };
  }
}; 