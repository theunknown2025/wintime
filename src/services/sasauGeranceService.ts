import { supabase } from '../utils/supabaseClient';
import { FileWithPreview } from '../types/file';

// Storage bucket constants for SASAU
const IDENTITY_BUCKET = 'sasau-gerance-cin';
const ADDRESS_BUCKET = 'sasau-gerance-adress';
const REGISTRE_BUCKET = 'sasau-gerance-registre';
const STATUT_BUCKET = 'sasau-gerance-statut';

// Data interfaces
export interface PersonnePhysique {
  id?: string; // Database ID for saved records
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
  justificatifAdresse?: FileWithPreview;
  role: 'president' | 'directeur_generale' | 'ne_fait_pas_partie' | 'autres';
}

export interface PersonneMorale {
  id?: string; // Database ID for saved records
  nomSociete: string;
  activiteSociete: string;
  nombreParts: string;
  extraitRegistre?: FileWithPreview;
  statutSocieteMere?: FileWithPreview;
  estPresident: boolean;
  representantLegal: {
    nomPrenom: string;
    typeIdentite: 'cin' | 'carte_sejour' | 'passeport';
    numeroIdentite: string;
    adressePostale: string;
  };
}

export interface SasauGeranceData {
  id?: string;
  demande_id: string;
  has_membres_non_actionnaires: boolean;
  nombre_personnes_physiques: number;
  nombre_personnes_morales: number;
  personnesPhysiques?: PersonnePhysique[];
  personnesMorales?: PersonneMorale[];
  created_at?: string;
  updated_at?: string;
}

export interface SasauGeranceFormData {
  hasMembresNonActionnaires: string;
  nombrePersonnesPhysiques: number;
  nombrePersonnesMorales: number;
  personnesPhysiques: PersonnePhysique[];
  personnesMorales: PersonneMorale[];
}

/**
 * Upload a file to a specific storage bucket
 */
const uploadFile = async (file: FileWithPreview, bucket: string, userId: string): Promise<string> => {
  // Extract file extension from the original file name if available, or from the preview URL
  let fileExt = '';
  if (file.name) {
    fileExt = file.name.split('.').pop() || '';
  } else if ((file as any).preview) {
    // If it's already uploaded and has a preview URL, return that URL
    if ((file as any).preview.startsWith('http')) {
      return (file as any).preview;
    }
    fileExt = (file as any).preview.split('.').pop() || '';
  }

  if (!fileExt) {
    fileExt = 'png'; // Default extension if none found
  }

  const fileName = `${userId}-${Date.now()}.${fileExt}`;
  
  // If file is already a File object
  let fileToUpload = file as File;
  
  // If it's not a File object (e.g., it's our FileWithPreview type)
  if (!(file instanceof File) && 'preview' in file && (file as any).preview) {
    // Convert to blob and then to File
    try {
      const response = await fetch((file as any).preview);
      const blob = await response.blob();
      fileToUpload = new File([blob], fileName, { type: blob.type });
    } catch (error) {
      console.error('Error converting preview to file:', error);
      throw new Error('Failed to process file for upload');
    }
  }
  
  console.log('=== DEBUG: Uploading file to bucket ===');
  console.log('bucket:', bucket);
  console.log('fileName:', fileName);
  console.log('fileToUpload:', fileToUpload);
  
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, fileToUpload);
    
  if (error) {
    console.error('=== DEBUG: Upload error ===', error);
    throw new Error(`Error uploading file: ${error.message}`);
  }
  
  console.log('=== DEBUG: Upload successful ===', data);
  
  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(fileName);
    
  console.log('=== DEBUG: Public URL ===', publicUrl);
  return publicUrl;
};

/**
 * Save a single personne physique and its files
 */
const savePersonnePhysique = async (
  personne: PersonnePhysique,
  sasauGeranceId: string,
  userId: string
): Promise<any> => {
  console.log('=== DEBUG: savePersonnePhysique called ===');
  console.log('personne:', JSON.stringify(personne, null, 2));
  console.log('sasauGeranceId:', sasauGeranceId);
  console.log('userId:', userId);
  
  let pieceIdentiteUrl: string | undefined;
  let justificatifAdresseUrl: string | undefined;
  
  // Upload piece d'identite if provided
  if (personne.pieceIdentite) {
    console.log('=== DEBUG: Uploading piece identite ===');
    pieceIdentiteUrl = await uploadFile(personne.pieceIdentite, IDENTITY_BUCKET, userId);
    console.log('=== DEBUG: Piece identite uploaded:', pieceIdentiteUrl);
  }
  
  // Upload justificatif d'adresse if provided
  if (personne.justificatifAdresse) {
    console.log('=== DEBUG: Uploading justificatif adresse ===');
    justificatifAdresseUrl = await uploadFile(personne.justificatifAdresse, ADDRESS_BUCKET, userId);
    console.log('=== DEBUG: Justificatif adresse uploaded:', justificatifAdresseUrl);
  }
  
  const personneData = {
    sasau_gerance_id: sasauGeranceId,
    nom: personne.nom,
    prenom: personne.prenom,
    nationalite: personne.nationalite,
    date_naissance: personne.dateNaissance,
    lieu_naissance: personne.lieuNaissance,
    type_identite: personne.typeIdentite,
    numero_identite: personne.numeroIdentite,
    date_validite: personne.dateValidite,
    adresse_postale: personne.adressePostale,
    piece_identite_url: pieceIdentiteUrl,
    justificatif_adresse_url: justificatifAdresseUrl,
    role: personne.role,
    is_president: personne.role === 'president'
  };
  
  console.log('=== DEBUG: Inserting personne data ===', personneData);
  
  const { data, error } = await supabase
    .from('sasau_gerance_personne_physique')
    .insert([personneData])
    .select('id')
    .single();
  
  if (error) {
    console.error('=== DEBUG: Error inserting personne physique ===', error);
    throw error;
  }
  
  console.log('=== DEBUG: Personne physique inserted successfully ===', data);
  return data;
};

/**
 * Save a single personne morale and its files
 */
const savePersonneMorale = async (
  personne: PersonneMorale,
  sasauGeranceId: string,
  userId: string
): Promise<any> => {
  console.log('=== DEBUG: savePersonneMorale called ===');
  console.log('personne:', JSON.stringify(personne, null, 2));
  console.log('sasauGeranceId:', sasauGeranceId);
  console.log('userId:', userId);
  
  let extraitRegistreUrl: string | undefined;
  let statutSocieteMereUrl: string | undefined;
  
  // Upload extrait registre if provided
  if (personne.extraitRegistre) {
    console.log('=== DEBUG: Uploading extrait registre ===');
    extraitRegistreUrl = await uploadFile(personne.extraitRegistre, REGISTRE_BUCKET, userId);
    console.log('=== DEBUG: Extrait registre uploaded:', extraitRegistreUrl);
  }
  
  // Upload statut societe if provided
  if (personne.statutSocieteMere) {
    console.log('=== DEBUG: Uploading statut societe ===');
    statutSocieteMereUrl = await uploadFile(personne.statutSocieteMere, STATUT_BUCKET, userId);
    console.log('=== DEBUG: Statut societe uploaded:', statutSocieteMereUrl);
  }
  
  const personneMoraleData = {
    sasau_gerance_id: sasauGeranceId,
    nom_societe: personne.nomSociete,
    activite_societe: personne.activiteSociete,
    nombre_parts: personne.nombreParts,
    est_president: personne.estPresident,
    extrait_registre_url: extraitRegistreUrl,
    statut_societe_url: statutSocieteMereUrl,
    representant_nom_prenom: personne.representantLegal.nomPrenom,
    representant_type_identite: personne.representantLegal.typeIdentite,
    representant_numero_identite: personne.representantLegal.numeroIdentite,
    representant_adresse_postale: personne.representantLegal.adressePostale
  };
  
  console.log('=== DEBUG: Inserting personne morale data ===', personneMoraleData);
  
  const { data, error } = await supabase
    .from('sasau_gerance_personne_morale')
    .insert([personneMoraleData])
    .select('id')
    .single();
  
  if (error) {
    console.error('=== DEBUG: Error inserting personne morale ===', error);
    throw error;
  }
  
  console.log('=== DEBUG: Personne morale inserted successfully ===', data);
  return data;
};

/**
 * Delete all personne physique records for a sasau_gerance record
 */
const deletePersonnesPhysiques = async (sasauGeranceId: string): Promise<void> => {
  // First get all personne physique to get file URLs
  const { data: personnesData, error: fetchError } = await supabase
    .from('sasau_gerance_personne_physique')
    .select('*')
    .eq('sasau_gerance_id', sasauGeranceId);
  
  if (fetchError) {
    throw fetchError;
  }
  
  // Delete files from storage buckets
  if (personnesData) {
    for (const personne of personnesData) {
      if (personne.piece_identite_url) {
        const pieceIdentitePath = personne.piece_identite_url.split('/').pop();
        if (pieceIdentitePath) {
          await supabase.storage
            .from(IDENTITY_BUCKET)
            .remove([pieceIdentitePath]);
        }
      }
      
      if (personne.justificatif_adresse_url) {
        const justificatifPath = personne.justificatif_adresse_url.split('/').pop();
        if (justificatifPath) {
          await supabase.storage
            .from(ADDRESS_BUCKET)
            .remove([justificatifPath]);
        }
      }
    }
  }
  
  // Delete all personne physique records
  const { error: deleteError } = await supabase
    .from('sasau_gerance_personne_physique')
    .delete()
    .eq('sasau_gerance_id', sasauGeranceId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Delete all personne morale records for a sasau_gerance record
 */
const deletePersonnesMorales = async (sasauGeranceId: string): Promise<void> => {
  // First get all personne morale to get file URLs
  const { data: personnesData, error: fetchError } = await supabase
    .from('sasau_gerance_personne_morale')
    .select('*')
    .eq('sasau_gerance_id', sasauGeranceId);
  
  if (fetchError) {
    throw fetchError;
  }
  
  // Delete files from storage buckets
  if (personnesData) {
    for (const personne of personnesData) {
      if (personne.extrait_registre_url) {
        const extraitPath = personne.extrait_registre_url.split('/').pop();
        if (extraitPath) {
          await supabase.storage
            .from(REGISTRE_BUCKET)
            .remove([extraitPath]);
        }
      }
      
      if (personne.statut_societe_url) {
        const statutPath = personne.statut_societe_url.split('/').pop();
        if (statutPath) {
          await supabase.storage
            .from(STATUT_BUCKET)
            .remove([statutPath]);
        }
      }
    }
  }
  
  // Delete all personne morale records
  const { error: deleteError } = await supabase
    .from('sasau_gerance_personne_morale')
    .delete()
    .eq('sasau_gerance_id', sasauGeranceId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Delete a file from storage bucket
 */
const deleteFileFromStorage = async (fileUrl: string, bucket: string): Promise<boolean> => {
  try {
    // Extract filename from URL
    const urlParts = fileUrl.split('/');
    const fileName = urlParts[urlParts.length - 1];
    
    console.log('=== DEBUG: Deleting file from storage ===');
    console.log('bucket:', bucket);
    console.log('fileName:', fileName);
    console.log('fileUrl:', fileUrl);
    
    const { error } = await supabase.storage
      .from(bucket)
      .remove([fileName]);
    
    if (error) {
      console.error('=== DEBUG: Error deleting file ===', error);
      return false;
    }
    
    console.log('=== DEBUG: File deleted successfully ===');
    return true;
  } catch (error) {
    console.error('=== DEBUG: Exception deleting file ===', error);
    return false;
  }
};

/**
 * Delete a specific personne physique file (piece identite or justificatif adresse)
 */
export const deletePersonnePhysiqueFile = async (
  personneId: string,
  fileType: 'piece_identite' | 'justificatif_adresse'
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Get the current file URL
    const { data: personneData, error: fetchError } = await supabase
      .from('sasau_gerance_personne_physique')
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
      .from('sasau_gerance_personne_physique')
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
 * Delete a specific personne morale file (extrait registre or statut societe)
 */
export const deletePersonneMoraleFile = async (
  personneId: string,
  fileType: 'extrait_registre' | 'statut_societe'
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Get the current file URL
    const { data: personneData, error: fetchError } = await supabase
      .from('sasau_gerance_personne_morale')
      .select(`${fileType}_url`)
      .eq('id', personneId)
      .single();
    
    if (fetchError) {
      throw fetchError;
    }
    
    const fileUrl = (personneData as any)[`${fileType}_url`];
    if (fileUrl) {
      // Delete from storage
      const bucket = fileType === 'extrait_registre' ? REGISTRE_BUCKET : STATUT_BUCKET;
      await deleteFileFromStorage(fileUrl, bucket);
    }
    
    // Update database to remove file URL
    const { error: updateError } = await supabase
      .from('sasau_gerance_personne_morale')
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
 * Update an existing personne physique record
 */
const updatePersonnePhysique = async (
  personne: PersonnePhysique,
  userId: string
): Promise<any> => {
  console.log('=== DEBUG: updatePersonnePhysique called ===');
  console.log('personne:', JSON.stringify(personne, null, 2));
  console.log('userId:', userId);
  
  if (!personne.id) {
    throw new Error('ID is required for updating personne physique');
  }
  
  // Get existing record to preserve file URLs if files haven't changed
  const { data: existingData, error: fetchError } = await supabase
    .from('sasau_gerance_personne_physique')
    .select('piece_identite_url, justificatif_adresse_url')
    .eq('id', personne.id)
    .single();
  
  if (fetchError) {
    throw fetchError;
  }
  
  let pieceIdentiteUrl = existingData.piece_identite_url;
  let justificatifAdresseUrl = existingData.justificatif_adresse_url;
  
  // Upload new piece d'identite if provided and it's a new file
  if (personne.pieceIdentite && personne.pieceIdentite.name && !personne.pieceIdentite.preview?.startsWith('http')) {
    console.log('=== DEBUG: Uploading new piece identite ===');
    // Delete old file if exists
    if (existingData.piece_identite_url) {
      await deleteFileFromStorage(existingData.piece_identite_url, IDENTITY_BUCKET);
    }
    pieceIdentiteUrl = await uploadFile(personne.pieceIdentite, IDENTITY_BUCKET, userId);
    console.log('=== DEBUG: New piece identite uploaded:', pieceIdentiteUrl);
  }
  
  // Upload new justificatif d'adresse if provided and it's a new file
  if (personne.justificatifAdresse && personne.justificatifAdresse.name && !personne.justificatifAdresse.preview?.startsWith('http')) {
    console.log('=== DEBUG: Uploading new justificatif adresse ===');
    // Delete old file if exists
    if (existingData.justificatif_adresse_url) {
      await deleteFileFromStorage(existingData.justificatif_adresse_url, ADDRESS_BUCKET);
    }
    justificatifAdresseUrl = await uploadFile(personne.justificatifAdresse, ADDRESS_BUCKET, userId);
    console.log('=== DEBUG: New justificatif adresse uploaded:', justificatifAdresseUrl);
  }
  
  const personneData = {
    nom: personne.nom,
    prenom: personne.prenom,
    nationalite: personne.nationalite,
    date_naissance: personne.dateNaissance,
    lieu_naissance: personne.lieuNaissance,
    type_identite: personne.typeIdentite,
    numero_identite: personne.numeroIdentite,
    date_validite: personne.dateValidite,
    adresse_postale: personne.adressePostale,
    piece_identite_url: pieceIdentiteUrl,
    justificatif_adresse_url: justificatifAdresseUrl,
    role: personne.role,
    is_president: personne.role === 'president'
  };
  
  console.log('=== DEBUG: Updating personne data ===', personneData);
  
  const { data, error } = await supabase
    .from('sasau_gerance_personne_physique')
    .update(personneData)
    .eq('id', personne.id)
    .select('id')
    .single();
  
  if (error) {
    console.error('=== DEBUG: Error updating personne physique ===', error);
    throw error;
  }
  
  console.log('=== DEBUG: Personne physique updated successfully ===', data);
  return data;
};

/**
 * Update an existing personne morale record
 */
const updatePersonneMorale = async (
  personne: PersonneMorale,
  userId: string
): Promise<any> => {
  console.log('=== DEBUG: updatePersonneMorale called ===');
  console.log('personne:', JSON.stringify(personne, null, 2));
  console.log('userId:', userId);
  
  if (!personne.id) {
    throw new Error('ID is required for updating personne morale');
  }
  
  // Get existing record to preserve file URLs if files haven't changed
  const { data: existingData, error: fetchError } = await supabase
    .from('sasau_gerance_personne_morale')
    .select('extrait_registre_url, statut_societe_url')
    .eq('id', personne.id)
    .single();
  
  if (fetchError) {
    throw fetchError;
  }
  
  let extraitRegistreUrl = existingData.extrait_registre_url;
  let statutSocieteMereUrl = existingData.statut_societe_url;
  
  // Upload new extrait registre if provided and it's a new file
  if (personne.extraitRegistre && personne.extraitRegistre.name && !personne.extraitRegistre.preview?.startsWith('http')) {
    console.log('=== DEBUG: Uploading new extrait registre ===');
    // Delete old file if exists
    if (existingData.extrait_registre_url) {
      await deleteFileFromStorage(existingData.extrait_registre_url, REGISTRE_BUCKET);
    }
    extraitRegistreUrl = await uploadFile(personne.extraitRegistre, REGISTRE_BUCKET, userId);
    console.log('=== DEBUG: New extrait registre uploaded:', extraitRegistreUrl);
  }
  
  // Upload new statut societe if provided and it's a new file
  if (personne.statutSocieteMere && personne.statutSocieteMere.name && !personne.statutSocieteMere.preview?.startsWith('http')) {
    console.log('=== DEBUG: Uploading new statut societe ===');
    // Delete old file if exists
    if (existingData.statut_societe_url) {
      await deleteFileFromStorage(existingData.statut_societe_url, STATUT_BUCKET);
    }
    statutSocieteMereUrl = await uploadFile(personne.statutSocieteMere, STATUT_BUCKET, userId);
    console.log('=== DEBUG: New statut societe uploaded:', statutSocieteMereUrl);
  }
  
  const personneMoraleData = {
    nom_societe: personne.nomSociete,
    activite_societe: personne.activiteSociete,
    nombre_parts: personne.nombreParts,
    est_president: personne.estPresident,
    extrait_registre_url: extraitRegistreUrl,
    statut_societe_url: statutSocieteMereUrl,
    representant_nom_prenom: personne.representantLegal.nomPrenom,
    representant_type_identite: personne.representantLegal.typeIdentite,
    representant_numero_identite: personne.representantLegal.numeroIdentite,
    representant_adresse_postale: personne.representantLegal.adressePostale
  };
  
  console.log('=== DEBUG: Updating personne morale data ===', personneMoraleData);
  
  const { data, error } = await supabase
    .from('sasau_gerance_personne_morale')
    .update(personneMoraleData)
    .eq('id', personne.id)
    .select('id')
    .single();
  
  if (error) {
    console.error('=== DEBUG: Error updating personne morale ===', error);
    throw error;
  }
  
  console.log('=== DEBUG: Personne morale updated successfully ===', data);
  return data;
};

/**
 * Delete a specific personne physique record by ID
 */
const deletePersonnePhysiqueById = async (personneId: string): Promise<void> => {
  // Get the record to delete associated files
  const { data: personneData, error: fetchError } = await supabase
    .from('sasau_gerance_personne_physique')
    .select('piece_identite_url, justificatif_adresse_url')
    .eq('id', personneId)
    .single();
  
  if (fetchError) {
    throw fetchError;
  }
  
  // Delete files from storage
  if (personneData.piece_identite_url) {
    await deleteFileFromStorage(personneData.piece_identite_url, IDENTITY_BUCKET);
  }
  if (personneData.justificatif_adresse_url) {
    await deleteFileFromStorage(personneData.justificatif_adresse_url, ADDRESS_BUCKET);
  }
  
  // Delete the record
  const { error: deleteError } = await supabase
    .from('sasau_gerance_personne_physique')
    .delete()
    .eq('id', personneId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Delete a specific personne morale record by ID
 */
const deletePersonneMoraleById = async (personneId: string): Promise<void> => {
  // Get the record to delete associated files
  const { data: personneData, error: fetchError } = await supabase
    .from('sasau_gerance_personne_morale')
    .select('extrait_registre_url, statut_societe_url')
    .eq('id', personneId)
    .single();
  
  if (fetchError) {
    throw fetchError;
  }
  
  // Delete files from storage
  if (personneData.extrait_registre_url) {
    await deleteFileFromStorage(personneData.extrait_registre_url, REGISTRE_BUCKET);
  }
  if (personneData.statut_societe_url) {
    await deleteFileFromStorage(personneData.statut_societe_url, STATUT_BUCKET);
  }
  
  // Delete the record
  const { error: deleteError } = await supabase
    .from('sasau_gerance_personne_morale')
    .delete()
    .eq('id', personneId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Main function to save SASAU gerance data
 */
export const saveSasauGerance = async (
  formData: SasauGeranceFormData,
  demandeId: string,
  userId: string
): Promise<{ data: SasauGeranceData | null; error: Error | null }> => {
  try {
    console.log('=== DEBUG: saveSasauGerance called ===');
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

    // First, check if a SASAU gerance record exists
    const { data: existingGerance, error: existingError } = await supabase
      .from('sasau_gerance')
      .select('id')
      .eq('demande_id', demandeId)
      .single();
    
    if (existingError && existingError.code !== 'PGRST116') {
      console.error('=== DEBUG: Error fetching existing gerance ===', existingError);
      throw existingError;
    }
    
    let sasauGeranceId: string;
    
    if (existingGerance) {
      console.log('=== DEBUG: Updating existing record ===');
      // Update existing record
      const { data: updatedGerance, error: updateError } = await supabase
        .from('sasau_gerance')
        .update({
          has_membres_non_actionnaires: formData.hasMembresNonActionnaires === 'oui',
          nombre_personnes_physiques: formData.nombrePersonnesPhysiques || 0,
          nombre_personnes_morales: formData.nombrePersonnesMorales || 0,
          updated_at: new Date().toISOString()
        })
        .eq('demande_id', demandeId)
        .select('id')
        .single();
      
      if (updateError) {
        console.error('=== DEBUG: Error updating existing gerance ===', updateError);
        throw updateError;
      }
      
      sasauGeranceId = updatedGerance.id;
    } else {
      console.log('=== DEBUG: Creating new record ===');
      // Create new record
      const { data: newGerance, error: insertError } = await supabase
        .from('sasau_gerance')
        .insert([{
          demande_id: demandeId,
          has_membres_non_actionnaires: formData.hasMembresNonActionnaires === 'oui',
          nombre_personnes_physiques: formData.nombrePersonnesPhysiques || 0,
          nombre_personnes_morales: formData.nombrePersonnesMorales || 0
        }])
        .select('id')
        .single();
      
      if (insertError) {
        console.error('=== DEBUG: Error creating new gerance ===', insertError);
        throw insertError;
      }
      
      sasauGeranceId = newGerance.id;
    }
    
    console.log('=== DEBUG: sasauGeranceId ===', sasauGeranceId);
    
    // Handle personnes physiques with upsert logic
    if (formData.hasMembresNonActionnaires === 'oui' && 
        formData.personnesPhysiques && 
        Array.isArray(formData.personnesPhysiques)) {
      
      console.log('=== DEBUG: Processing personnes physiques with upsert logic ===');
      
      // Get existing personne physique IDs from database
      const { data: existingPersonnesPhysiques, error: fetchPhysiquesError } = await supabase
        .from('sasau_gerance_personne_physique')
        .select('id')
        .eq('sasau_gerance_id', sasauGeranceId);
      
      if (fetchPhysiquesError) {
        throw fetchPhysiquesError;
      }
      
      const existingPhysiqueIds = existingPersonnesPhysiques?.map(p => p.id) || [];
      const formPhysiqueIds = formData.personnesPhysiques
        .filter(p => p.id)
        .map(p => p.id);
      
      // Delete records that are no longer in the form
      const idsToDelete = existingPhysiqueIds.filter(id => !formPhysiqueIds.includes(id));
      for (const idToDelete of idsToDelete) {
        console.log(`=== DEBUG: Deleting personne physique with ID: ${idToDelete} ===`);
        await deletePersonnePhysiqueById(idToDelete);
      }
      
      // Process each personne physique (update existing or insert new)
      for (const [index, personne] of formData.personnesPhysiques.entries()) {
        console.log(`=== DEBUG: Processing personne physique ${index + 1} ===`, personne);
        
        // Validate required fields
        if (!personne.nom || !personne.prenom) {
          console.error(`=== DEBUG: Missing required fields for personne physique ${index + 1} ===`);
          throw new Error(`Personne physique ${index + 1}: Nom et prénom sont requis`);
        }
        
        try {
          if (personne.id) {
            // Update existing record
            console.log(`=== DEBUG: Updating existing personne physique ${index + 1} ===`);
            await updatePersonnePhysique(personne, userId);
          } else {
            // Insert new record
            console.log(`=== DEBUG: Inserting new personne physique ${index + 1} ===`);
            await savePersonnePhysique(personne, sasauGeranceId, userId);
          }
          console.log(`=== DEBUG: Successfully processed personne physique ${index + 1} ===`);
        } catch (error) {
          console.error(`=== DEBUG: Error processing personne physique ${index + 1} ===`, error);
          throw new Error(`Erreur lors de la sauvegarde de la personne physique ${index + 1}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        }
      }
    } else {
      // If no membres non actionnaires, delete all existing records
      console.log('=== DEBUG: No membres non actionnaires, deleting all existing personnes physiques ===');
      if (existingGerance) {
        await deletePersonnesPhysiques(sasauGeranceId);
      }
    }
    
    // Handle personnes morales with upsert logic
    if (formData.hasMembresNonActionnaires === 'oui' && 
        formData.personnesMorales && 
        Array.isArray(formData.personnesMorales)) {
      
      console.log('=== DEBUG: Processing personnes morales with upsert logic ===');
      
      // Get existing personne morale IDs from database
      const { data: existingPersonnesMorales, error: fetchMoralesError } = await supabase
        .from('sasau_gerance_personne_morale')
        .select('id')
        .eq('sasau_gerance_id', sasauGeranceId);
      
      if (fetchMoralesError) {
        throw fetchMoralesError;
      }
      
      const existingMoraleIds = existingPersonnesMorales?.map(p => p.id) || [];
      const formMoraleIds = formData.personnesMorales
        .filter(p => p.id)
        .map(p => p.id);
      
      // Delete records that are no longer in the form
      const idsToDelete = existingMoraleIds.filter(id => !formMoraleIds.includes(id));
      for (const idToDelete of idsToDelete) {
        console.log(`=== DEBUG: Deleting personne morale with ID: ${idToDelete} ===`);
        await deletePersonneMoraleById(idToDelete);
      }
      
      // Process each personne morale (update existing or insert new)
      for (const [index, personne] of formData.personnesMorales.entries()) {
        console.log(`=== DEBUG: Processing personne morale ${index + 1} ===`, personne);
        
        // Validate required fields
        if (!personne.nomSociete || !personne.activiteSociete) {
          console.error(`=== DEBUG: Missing required fields for personne morale ${index + 1} ===`);
          throw new Error(`Personne morale ${index + 1}: Nom de société et activité sont requis`);
        }
        
        try {
          if (personne.id) {
            // Update existing record
            console.log(`=== DEBUG: Updating existing personne morale ${index + 1} ===`);
            await updatePersonneMorale(personne, userId);
          } else {
            // Insert new record
            console.log(`=== DEBUG: Inserting new personne morale ${index + 1} ===`);
            await savePersonneMorale(personne, sasauGeranceId, userId);
          }
          console.log(`=== DEBUG: Successfully processed personne morale ${index + 1} ===`);
        } catch (error) {
          console.error(`=== DEBUG: Error processing personne morale ${index + 1} ===`, error);
          throw new Error(`Erreur lors de la sauvegarde de la personne morale ${index + 1}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
        }
      }
    } else {
      // If no membres non actionnaires, delete all existing records
      console.log('=== DEBUG: No membres non actionnaires, deleting all existing personnes morales ===');
      if (existingGerance) {
        await deletePersonnesMorales(sasauGeranceId);
      }
    }
    
    // Fetch and return the complete saved data
    console.log('=== DEBUG: Fetching saved data ===');
    const { data: savedData, error: fetchError } = await getSasauGeranceByDemandeId(demandeId);
    
    if (fetchError) {
      console.error('=== DEBUG: Error fetching saved data ===', fetchError);
      throw fetchError;
    }
    
    console.log('=== DEBUG: Final saved data ===', savedData);
    return { data: savedData, error: null };
  } catch (error) {
    console.error('=== ERROR: saveSasauGerance failed ===', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Get SASAU gerance data by demande ID
 */
export const getSasauGeranceByDemandeId = async (
  demandeId: string
): Promise<{ data: SasauGeranceData | null; error: Error | null }> => {
  try {
    // Get the main gerance record
    const { data: geranceData, error: geranceError } = await supabase
      .from('sasau_gerance')
      .select('*')
      .eq('demande_id', demandeId)
      .single();
    
    if (geranceError) {
      if (geranceError.code === 'PGRST116') {
        // No record found
        return { data: null, error: null };
      }
      throw geranceError;
    }
    
    // Get personnes physiques
    const { data: personnesPhysiques, error: physiquesError } = await supabase
      .from('sasau_gerance_personne_physique')
      .select('*')
      .eq('sasau_gerance_id', geranceData.id);
    
    if (physiquesError) {
      throw physiquesError;
    }
    
    // Get personnes morales
    const { data: personnesMorales, error: moralesError } = await supabase
      .from('sasau_gerance_personne_morale')
      .select('*')
      .eq('sasau_gerance_id', geranceData.id);
    
    if (moralesError) {
      throw moralesError;
    }
    
    // Map database personnes physiques to component format
    const mappedPersonnesPhysiques = personnesPhysiques ? personnesPhysiques.map(p => ({
      id: p.id, // Include database ID for file deletion
      nom: p.nom,
      prenom: p.prenom,
      nationalite: p.nationalite,
      dateNaissance: p.date_naissance,
      lieuNaissance: p.lieu_naissance,
      typeIdentite: p.type_identite as 'cin' | 'carte_sejour' | 'passeport',
      numeroIdentite: p.numero_identite,
      dateValidite: p.date_validite,
      adressePostale: p.adresse_postale,
      pieceIdentite: p.piece_identite_url ? { 
        preview: p.piece_identite_url,
        name: 'Pièce d\'identité'
      } as FileWithPreview : undefined,
      justificatifAdresse: p.justificatif_adresse_url ? { 
        preview: p.justificatif_adresse_url,
        name: 'Justificatif d\'adresse'
      } as FileWithPreview : undefined,
      role: p.role as 'president' | 'directeur_generale' | 'ne_fait_pas_partie' | 'autres'
    })) : [];
    
    // Map database personnes morales to component format
    const mappedPersonnesMorales = personnesMorales ? personnesMorales.map(p => ({
      id: p.id, // Include database ID for file deletion
      nomSociete: p.nom_societe,
      activiteSociete: p.activite_societe,
      nombreParts: p.nombre_parts,
      estPresident: p.est_president,
      extraitRegistre: p.extrait_registre_url ? { 
        preview: p.extrait_registre_url,
        name: 'Extrait du registre'
      } as FileWithPreview : undefined,
      statutSocieteMere: p.statut_societe_url ? { 
        preview: p.statut_societe_url,
        name: 'Statuts de la société'
      } as FileWithPreview : undefined,
      representantLegal: {
        nomPrenom: p.representant_nom_prenom || '',
        typeIdentite: (p.representant_type_identite as 'cin' | 'carte_sejour' | 'passeport') || 'cin',
        numeroIdentite: p.representant_numero_identite || '',
        adressePostale: p.representant_adresse_postale || ''
      }
    })) : [];
    
    // Return properly mapped data
    const result: SasauGeranceData = {
      ...geranceData,
      personnesPhysiques: mappedPersonnesPhysiques,
      personnesMorales: mappedPersonnesMorales
    };
    
    return { data: result, error: null };
  } catch (error) {
    console.error('Error fetching SASAU gerance:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Delete SASAU gerance data and all related records
 */
export const deleteSasauGerance = async (
  demandeId: string
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Get the gerance record
    const { data: geranceData, error: geranceError } = await supabase
      .from('sasau_gerance')
      .select('id')
      .eq('demande_id', demandeId)
      .single();
    
    if (geranceError) {
      if (geranceError.code === 'PGRST116') {
        // No record found, consider it successful
        return { success: true, error: null };
      }
      throw geranceError;
    }
    
    // Delete related records
    await deletePersonnesPhysiques(geranceData.id);
    await deletePersonnesMorales(geranceData.id);
    
    // Delete the main gerance record
    const { error: deleteError } = await supabase
      .from('sasau_gerance')
      .delete()
      .eq('demande_id', demandeId);
    
    if (deleteError) {
      throw deleteError;
    }
    
    return { success: true, error: null };
  } catch (error) {
    console.error('Error deleting SASAU gerance:', error);
    return { success: false, error: error as Error };
  }
}; 