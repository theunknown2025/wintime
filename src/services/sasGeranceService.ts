import { supabase } from '../utils/supabaseClient';
import { FileWithPreview } from '../types/file';

// Storage bucket constants
const IDENTITY_BUCKET = 'sas-gerance-identity';
const ADDRESS_BUCKET = 'sas-gerance-adress';
const REGISTRE_BUCKET = 'sas-gerance-registre';
const STATUT_BUCKET = 'sas-gerance-statut';

// Data interfaces
export interface PersonnePhysique {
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

export interface SasGeranceData {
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

export interface SasGeranceFormData {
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
  
  // If it's not a File object (e.g., it's our FileWithPreview type)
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
 * Save a single personne physique and its files
 */
const savePersonnePhysique = async (
  personne: PersonnePhysique,
  sasGeranceId: string,
  userId: string
): Promise<any> => {
  let pieceIdentiteUrl: string | undefined;
  let justificatifAdresseUrl: string | undefined;
  
  // Upload piece d'identite if provided
  if (personne.pieceIdentite) {
    pieceIdentiteUrl = await uploadFile(personne.pieceIdentite, IDENTITY_BUCKET, userId);
  }
  
  // Upload justificatif d'adresse if provided
  if (personne.justificatifAdresse) {
    justificatifAdresseUrl = await uploadFile(personne.justificatifAdresse, ADDRESS_BUCKET, userId);
  }
  
  const personneData = {
    sas_gerance_id: sasGeranceId,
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
  
  const { data, error } = await supabase
    .from('sas_gerance_personnes_physiques')
    .insert([personneData])
    .select('id')
    .single();
  
  if (error) {
    throw error;
  }
  
  return data;
};

/**
 * Save a single personne morale and its files
 */
const savePersonneMorale = async (
  personne: PersonneMorale,
  sasGeranceId: string,
  userId: string
): Promise<any> => {
  let extraitRegistreUrl: string | undefined;
  let statutSocieteMereUrl: string | undefined;
  
  // Upload extrait registre if provided
  if (personne.extraitRegistre) {
    extraitRegistreUrl = await uploadFile(personne.extraitRegistre, REGISTRE_BUCKET, userId);
  }
  
  // Upload statut societe if provided
  if (personne.statutSocieteMere) {
    statutSocieteMereUrl = await uploadFile(personne.statutSocieteMere, STATUT_BUCKET, userId);
  }
  
  const personneMoraleData = {
    sas_gerance_id: sasGeranceId,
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
  
  const { data, error } = await supabase
    .from('sas_gerance_personnes_morales')
    .insert([personneMoraleData])
    .select('id')
    .single();
  
  if (error) {
    throw error;
  }
  
  return data;
};

/**
 * Delete all personne physique records for a sas_gerance record
 */
const deletePersonnesPhysiques = async (sasGeranceId: string): Promise<void> => {
  // First get all personne physique to get file URLs
  const { data: personnesData, error: fetchError } = await supabase
    .from('sas_gerance_personnes_physiques')
    .select('*')
    .eq('sas_gerance_id', sasGeranceId);
  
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
    .from('sas_gerance_personnes_physiques')
    .delete()
    .eq('sas_gerance_id', sasGeranceId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Delete all personne morale records for a sas_gerance record
 */
const deletePersonnesMorales = async (sasGeranceId: string): Promise<void> => {
  // First get all personne morale to get file URLs
  const { data: personnesData, error: fetchError } = await supabase
    .from('sas_gerance_personnes_morales')
    .select('*')
    .eq('sas_gerance_id', sasGeranceId);
  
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
    .from('sas_gerance_personnes_morales')
    .delete()
    .eq('sas_gerance_id', sasGeranceId);
  
  if (deleteError) {
    throw deleteError;
  }
};

/**
 * Save SAS Gerance data
 */
export const saveSasGerance = async (
  formData: SasGeranceFormData,
  demandeId: string,
  userId: string
): Promise<{ data: SasGeranceData | null; error: Error | null }> => {
  try {
    // Check if a record already exists
    const { data: existingData } = await supabase
      .from('sas_gerance')
      .select('id')
      .eq('demande_id', demandeId)
      .single();
    
    // Prepare main record data
    const hasMembres = formData.hasMembresNonActionnaires === 'oui';
    const mainData = {
      demande_id: demandeId,
      has_membres_non_actionnaires: hasMembres,
      nombre_personnes_physiques: hasMembres ? formData.nombrePersonnesPhysiques : 0,
      nombre_personnes_morales: hasMembres ? formData.nombrePersonnesMorales : 0,
      updated_at: new Date().toISOString()
    };
    
    let sasGeranceId;
    
    if (existingData?.id) {
      // Update existing record
      const { error: updateError } = await supabase
        .from('sas_gerance')
        .update(mainData)
        .eq('id', existingData.id);
      
      if (updateError) {
        throw updateError;
      }
      
      sasGeranceId = existingData.id;
      
      // Delete existing records to replace with new ones
      await deletePersonnesPhysiques(sasGeranceId);
      await deletePersonnesMorales(sasGeranceId);
    } else {
      // Insert new record
      const { data: insertedData, error: insertError } = await supabase
        .from('sas_gerance')
        .insert([mainData])
        .select('id')
        .single();
      
      if (insertError) {
        throw insertError;
      }
      
      sasGeranceId = insertedData.id;
    }
    
    // Save personnes physiques if applicable
    if (hasMembres && formData.personnesPhysiques.length > 0) {
      for (const personne of formData.personnesPhysiques) {
        await savePersonnePhysique(personne, sasGeranceId, userId);
      }
    }

    // Save personnes morales if applicable
    if (hasMembres && formData.personnesMorales.length > 0) {
      for (const personne of formData.personnesMorales) {
        await savePersonneMorale(personne, sasGeranceId, userId);
      }
    }
    
    // Get the complete saved data to return
    const { data: savedData, error: fetchError } = await getSasGeranceByDemandeId(demandeId);
    
    if (fetchError) {
      throw fetchError;
    }
    
    return { data: savedData, error: null };
  } catch (error) {
    console.error('Error saving SAS Gerance data:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Get SAS Gerance data by demande ID, including all related records
 */
export const getSasGeranceByDemandeId = async (
  demandeId: string
): Promise<{ data: SasGeranceData | null; error: Error | null }> => {
  try {
    // Get main record
    const { data: mainData, error: mainError } = await supabase
      .from('sas_gerance')
      .select('*')
      .eq('demande_id', demandeId)
      .single();
    
    if (mainError) {
      throw mainError;
    }
    
    if (!mainData) {
      return { data: null, error: null };
    }
    
    // Get associated personnes physiques
    const { data: personnesPhysiquesData, error: personnesPhysiquesError } = await supabase
      .from('sas_gerance_personnes_physiques')
      .select('*')
      .eq('sas_gerance_id', mainData.id);
    
    if (personnesPhysiquesError) {
      throw personnesPhysiquesError;
    }
    
    // Get associated personnes morales
    const { data: personnesMoralesData, error: personnesMoralesError } = await supabase
      .from('sas_gerance_personnes_morales')
      .select('*')
      .eq('sas_gerance_id', mainData.id);
    
    if (personnesMoralesError) {
      throw personnesMoralesError;
    }
    
    // Map DB personnes physiques to the expected format
    const mappedPersonnesPhysiques = personnesPhysiquesData ? personnesPhysiquesData.map(p => ({
      nom: p.nom,
      prenom: p.prenom,
      nationalite: p.nationalite,
      dateNaissance: p.date_naissance,
      lieuNaissance: p.lieu_naissance,
      typeIdentite: p.type_identite as 'cin' | 'carte_sejour' | 'passeport',
      numeroIdentite: p.numero_identite,
      dateValidite: p.date_validite,
      adressePostale: p.adresse_postale,
      pieceIdentite: p.piece_identite_url ? { preview: p.piece_identite_url } as FileWithPreview : undefined,
      justificatifAdresse: p.justificatif_adresse_url ? { preview: p.justificatif_adresse_url } as FileWithPreview : undefined,
      role: p.role as 'president' | 'directeur_generale' | 'ne_fait_pas_partie' | 'autres'
    })) : [];
    
    // Map DB personnes morales to the expected format
    const mappedPersonnesMorales = personnesMoralesData ? personnesMoralesData.map(p => ({
      nomSociete: p.nom_societe,
      activiteSociete: p.activite_societe,
      nombreParts: p.nombre_parts,
      estPresident: p.est_president,
      extraitRegistre: p.extrait_registre_url ? { preview: p.extrait_registre_url } as FileWithPreview : undefined,
      statutSocieteMere: p.statut_societe_url ? { preview: p.statut_societe_url } as FileWithPreview : undefined,
      representantLegal: {
        nomPrenom: p.representant_nom_prenom,
        typeIdentite: p.representant_type_identite as 'cin' | 'carte_sejour' | 'passeport',
        numeroIdentite: p.representant_numero_identite,
        adressePostale: p.representant_adresse_postale
      }
    })) : [];
    
    // Combine into complete result
    const result: SasGeranceData = {
      ...mainData,
      has_membres_non_actionnaires: mainData.has_membres_non_actionnaires,
      personnesPhysiques: mappedPersonnesPhysiques,
      personnesMorales: mappedPersonnesMorales
    };
    
    return { data: result, error: null };
  } catch (error) {
    console.error('Error fetching SAS Gerance data:', error);
    return { data: null, error: error as Error };
  }
};

/**
 * Delete SAS Gerance data for a demande
 */
export const deleteSasGerance = async (
  demandeId: string
): Promise<{ success: boolean; error: Error | null }> => {
  try {
    // Get the record to find the ID
    const { data: mainData, error: mainError } = await supabase
      .from('sas_gerance')
      .select('id')
      .eq('demande_id', demandeId)
      .single();
    
    if (mainError) {
      throw mainError;
    }
    
    if (!mainData) {
      return { success: true, error: null }; // Nothing to delete
    }
    
    // Delete associated records and their files
    await deletePersonnesPhysiques(mainData.id);
    await deletePersonnesMorales(mainData.id);
    
    // Delete the main record
    const { error: deleteError } = await supabase
      .from('sas_gerance')
      .delete()
      .eq('id', mainData.id);
    
    if (deleteError) {
      throw deleteError;
    }
    
    return { success: true, error: null };
  } catch (error) {
    console.error('Error deleting SAS Gerance data:', error);
    return { success: false, error: error as Error };
  }
}; 