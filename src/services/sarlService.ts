import { supabase } from '../utils/supabaseClient';
import { FileWithPreview } from '../types/file';

// Bucket names for different file types
const SARL_PERSONNE_PHYSIQUE_IDENTITY_BUCKET = 'sarl-personne-physique-associe-identity';
const SARL_PERSONNE_PHYSIQUE_DOMICILE_BUCKET = 'sarl-personne-physique-associe-justificatif';
const SARL_PERSONNE_MORALE_REPRESENTANT_IDENTITY_BUCKET = 'sarl-personne-morale-representant-identity';
const SARL_PERSONNE_MORALE_REGISTRE_BUCKET = 'sarl-personne-morale-registre';
const SARL_PERSONNE_MORALE_STATUT_BUCKET = 'sarl-personne-morale-statut';

interface SarlPersonneMorale {
  nomSociete: string;
  pourcentage: number;
  numeroRC: string;
  activite: string;
  isPresident: boolean;
  representant: {
    nom: string;
    prenom: string;
    nationalite: string;
    dateNaissance: string;
    lieuNaissance: string;
    typeIdentite: string;
    numeroIdentite: string;
    dateValidite: string;
    adressePostale: string;
  };
}

interface SarlPersonnePhysique {
  nom: string;
  prenom: string;
  pourcentage: number;
  nationalite: string;
  dateNaissance: string;
  lieuNaissance: string;
  typeIdentite: string;
  numeroIdentite: string;
  dateValidite: string;
  adressePostale: string;
  role: string;
}

interface FileUrls {
  pieceIdentiteUrl?: string;
  justificatifDomicileUrl?: string;
  registreCommerceUrl?: string;
  statutUrl?: string;
}

/**
 * Upload a file to a specific storage bucket.
 * Uses the provided identifier to build a unique filename (userId or demandeId).
 */
const uploadFile = async (file: File, bucket: string, identifier: string): Promise<string> => {
    console.log('=== UPLOAD FILE DEBUG (SASAU APPROACH) ===');
    console.log('Input file:', file);
    console.log('File name:', file.name);
    console.log('File size:', file.size);
    console.log('File type:', file.type);
    console.log('Bucket:', bucket);
    console.log('Identifier for filename:', identifier);
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${identifier}-${Date.now()}.${fileExt}`;
    
    console.log('Generated filename:', fileName);
    
    const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file);
        
    if (error) {
        console.error('Supabase storage error:', error);
        throw new Error(`Error uploading file: ${error.message}`);
    }
    
    console.log('Upload successful, data:', data);
    console.log('Returning filename:', fileName);
    
    // Store the file path instead of public URL for better security
    return fileName;
};

export const saveSarlPersonneMorale = async (
  demandeId: string,
  data: SarlPersonneMorale,
  files: {
    pieceIdentite?: File;
    registreCommerce?: File;
    statut?: File;
  },
  userId?: string
): Promise<void> => {
  try {
    console.log('Saving personne morale with data:', data);
    console.log('Files to upload:', files);
    
    const fileUrls: FileUrls = {};
    // Use userId when available, otherwise fall back to demandeId so files are always uploaded
    const uploaderId = userId || demandeId;

    // Upload files if provided
    if (files.pieceIdentite) {
      console.log('Uploading piece identite...');
      fileUrls.pieceIdentiteUrl = await uploadFile(
        files.pieceIdentite,
        SARL_PERSONNE_MORALE_REPRESENTANT_IDENTITY_BUCKET,
        uploaderId
      );
      console.log('Piece identite uploaded:', fileUrls.pieceIdentiteUrl);
    }

    if (files.registreCommerce) {
      console.log('Uploading registre commerce...');
      fileUrls.registreCommerceUrl = await uploadFile(
        files.registreCommerce,
        SARL_PERSONNE_MORALE_REGISTRE_BUCKET,
        uploaderId
      );
      console.log('Registre commerce uploaded:', fileUrls.registreCommerceUrl);
    }

    if (files.statut) {
      console.log('Uploading statut...');
      fileUrls.statutUrl = await uploadFile(
        files.statut,
        SARL_PERSONNE_MORALE_STATUT_BUCKET,
        uploaderId
      );
      console.log('Statut uploaded:', fileUrls.statutUrl);
    }

    // First, delete existing records for this demande to avoid duplicates
    await supabase
      .from('sarl_associe_personne_morale')
      .delete()
      .eq('demande_id', demandeId)
      .eq('nom_societe', data.nomSociete);

    // Save data to database
    const insertData = {
      demande_id: demandeId,
      nom_societe: data.nomSociete,
      pourcentage: data.pourcentage,
      numero_rc: data.numeroRC,
      activite: data.activite,
      is_president: data.isPresident,
      representant_nom: data.representant.nom,
      representant_prenom: data.representant.prenom,
      representant_nationalite: data.representant.nationalite,
      representant_date_naissance: data.representant.dateNaissance,
      representant_lieu_naissance: data.representant.lieuNaissance,
      representant_type_identite: data.representant.typeIdentite,
      representant_numero_identite: data.representant.numeroIdentite,
      representant_date_validite: data.representant.dateValidite,
      representant_adresse_postale: data.representant.adressePostale,
      representant_piece_identite_url: fileUrls.pieceIdentiteUrl,
      registre_commerce_url: fileUrls.registreCommerceUrl,
      statut_url: fileUrls.statutUrl
    };

    console.log('Inserting data into database:', insertData);

    const { error } = await supabase
      .from('sarl_associe_personne_morale')
      .insert(insertData);

    if (error) {
      console.error('Database insert error:', error);
      throw error;
    }

    console.log('Personne morale saved successfully');
  } catch (error) {
    console.error('Error saving personne morale:', error);
    throw error;
  }
};

export const saveSarlPersonnePhysique = async (
  demandeId: string,
  data: SarlPersonnePhysique,
  files: {
    pieceIdentite?: File;
    justificatifDomicile?: File;
  },
  userId?: string
): Promise<void> => {
  try {
    console.log('Saving personne physique with data:', data);
    console.log('Files to upload:', files);
    
    // Validate required fields
    if (!data.nom || !data.prenom) {
      throw new Error('Nom et prénom sont obligatoires');
    }
    
    if (!data.pourcentage || data.pourcentage < 1 || data.pourcentage > 100) {
      throw new Error('Le pourcentage doit être entre 1 et 100');
    }
    
    if (!data.nationalite || !data.dateNaissance || !data.lieuNaissance) {
      throw new Error('Nationalité, date de naissance et lieu de naissance sont obligatoires');
    }
    
    if (!data.typeIdentite || !data.numeroIdentite || !data.dateValidite) {
      throw new Error('Informations de pièce d\'identité obligatoires');
    }
    
    if (!data.adressePostale) {
      throw new Error('Adresse postale obligatoire');
    }
    
    if (!data.role) {
      throw new Error('Rôle obligatoire');
    }
    
    // Validate type_identite constraint
    const validTypeIdentite = ['passeport', 'cin', 'carte-sejour'];
    if (!validTypeIdentite.includes(data.typeIdentite)) {
      throw new Error(`Type d'identité invalide. Valeurs acceptées: ${validTypeIdentite.join(', ')}`);
    }
    
    // Validate role constraint
    const validRoles = ['president', 'directeur-general', 'autre', 'non', 'gerant'];
    console.log('Validating role:', data.role, 'Type:', typeof data.role);
    if (!validRoles.includes(data.role)) {
      throw new Error(`Rôle invalide: "${data.role}". Valeurs acceptées: ${validRoles.join(', ')}`);
    }
    
    const fileUrls: FileUrls = {};
    // Use userId when available, otherwise fall back to demandeId so files are always uploaded
    const uploaderId = userId || demandeId;

    // Upload files if provided
    if (files.pieceIdentite) {
      console.log('Uploading piece identite...');
      fileUrls.pieceIdentiteUrl = await uploadFile(
        files.pieceIdentite,
        SARL_PERSONNE_PHYSIQUE_IDENTITY_BUCKET,
        uploaderId
      );
      console.log('Piece identite uploaded:', fileUrls.pieceIdentiteUrl);
    }

    if (files.justificatifDomicile) {
      console.log('Uploading justificatif domicile...');
      fileUrls.justificatifDomicileUrl = await uploadFile(
        files.justificatifDomicile,
        SARL_PERSONNE_PHYSIQUE_DOMICILE_BUCKET,
        uploaderId
      );
      console.log('Justificatif domicile uploaded:', fileUrls.justificatifDomicileUrl);
    }

    // First, delete existing records for this demande to avoid duplicates
    const { error: deleteError } = await supabase
      .from('sarl_associe_personne_physique')
      .delete()
      .eq('demande_id', demandeId)
      .eq('nom', data.nom)
      .eq('prenom', data.prenom);
      
    if (deleteError) {
      console.warn('Warning during delete operation:', deleteError);
      // Don't throw error here as the record might not exist yet
    }

    // Prepare data for insertion with proper validation
    const insertData = {
      demande_id: demandeId,
      nom: data.nom.trim(),
      prenom: data.prenom.trim(),
      pourcentage: parseInt(data.pourcentage.toString()),
      nationalite: data.nationalite.trim(),
      date_naissance: data.dateNaissance, // Should be in YYYY-MM-DD format
      lieu_naissance: data.lieuNaissance.trim(),
      type_identite: data.typeIdentite,
      numero_identite: data.numeroIdentite.trim(),
      date_validite: data.dateValidite, // Should be in YYYY-MM-DD format
      adresse_postale: data.adressePostale.trim(),
      role: data.role,
      piece_identite_url: fileUrls.pieceIdentiteUrl || null,
      justificatif_domicile_url: fileUrls.justificatifDomicileUrl || null,
      edited_by: userId || null
    };

    console.log('Inserting data into database:', insertData);

    const { data: insertResult, error } = await supabase
      .from('sarl_associe_personne_physique')
      .insert(insertData)
      .select();

    if (error) {
      console.error('Database insert error:', error);
      
      // Provide more specific error messages
      if (error.code === '23505') {
        throw new Error('Une personne avec ce nom et prénom existe déjà pour cette demande');
      } else if (error.code === '23514') {
        throw new Error('Données invalides: vérifiez le pourcentage, le type d\'identité et le rôle');
      } else if (error.code === '23503') {
        throw new Error('ID de demande invalide');
      } else {
        throw new Error(`Erreur de base de données: ${error.message}`);
      }
    }

    console.log('Personne physique saved successfully:', insertResult);
  } catch (error) {
    console.error('Error saving personne physique:', error);
    throw error;
  }
};

export const getSarlAssocies = async (demandeId: string) => {
  try {
    const [personnesMorales, personnesPhysiques] = await Promise.all([
      supabase
        .from('sarl_associe_personne_morale')
        .select('*')
        .eq('demande_id', demandeId),
      supabase
        .from('sarl_associe_personne_physique')
        .select('*')
        .eq('demande_id', demandeId)
    ]);

    return {
      personnesMorales: personnesMorales.data || [],
      personnesPhysiques: personnesPhysiques.data || [],
      error: personnesMorales.error || personnesPhysiques.error
    };
  } catch (error) {
    console.error('Error fetching SARL associes:', error);
    throw error;
  }
};

export const deleteSarlAssocieMorale = async (id: string) => {
  try {
    const { error } = await supabase
      .from('sarl_associe_personne_morale')
      .delete()
      .eq('id', id);

    if (error) throw error;
  } catch (error) {
    console.error('Error deleting personne morale:', error);
    throw error;
  }
};

export const deleteSarlAssociePhysique = async (id: string) => {
  try {
    const { error } = await supabase
      .from('sarl_associe_personne_physique')
      .delete()
      .eq('id', id);

    if (error) throw error;
  } catch (error) {
    console.error('Error deleting personne physique:', error);
    throw error;
  }
};

/**
 * Save capital social for a SARL demande
 */
export const saveCapitalSocial = async (demandeId: string, capitalSocial: number): Promise<void> => {
  try {
    const { error } = await supabase
      .from('demandes')
      .update({ capital_social: capitalSocial })
      .eq('id', demandeId);

    if (error) throw error;
  } catch (error) {
    console.error('Error saving capital social:', error);
    throw error;
  }
};

/**
 * Get capital social for a SARL demande
 */
export const getCapitalSocial = async (demandeId: string): Promise<number | null> => {
  try {
    const { data, error } = await supabase
      .from('demandes')
      .select('capital_social')
      .eq('id', demandeId)
      .single();

    if (error) throw error;
    return data?.capital_social || null;
  } catch (error) {
    console.error('Error getting capital social:', error);
    throw error;
  }
};

/**
 * Test database connection and table access
 */
export const testDatabaseConnection = async (): Promise<boolean> => {
  try {
    console.log('Testing database connection...');
    
    // Test basic connection
    const { data, error } = await supabase
      .from('sarl_associe_personne_physique')
      .select('id')
      .limit(1);
      
    if (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
    
    console.log('Database connection test successful');
    return true;
  } catch (error) {
    console.error('Database connection test error:', error);
    return false;
  }
};

/**
 * Get current user information for debugging
 */
export const getCurrentUser = async () => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('Error getting current user:', error);
      return null;
    }
    
    console.log('Current user:', user);
    return user;
  } catch (error) {
    console.error('Error in getCurrentUser:', error);
    return null;
  }
};

/**
 * Test insert operation with minimal data
 */
export const testInsertPersonnePhysique = async (demandeId: string) => {
  try {
    console.log('Testing insert with minimal data...');
    
    const testData = {
      demande_id: demandeId,
      nom: 'Test',
      prenom: 'User',
      pourcentage: 50,
      nationalite: 'Marocaine',
      date_naissance: '1990-01-01',
      lieu_naissance: 'Casablanca',
      type_identite: 'cin',
      numero_identite: 'TEST123',
      date_validite: '2030-01-01',
      adresse_postale: 'Test Address',
      role: 'non',
      piece_identite_url: null,
      justificatif_domicile_url: null,
      edited_by: null
    };
    
    const { data, error } = await supabase
      .from('sarl_associe_personne_physique')
      .insert(testData)
      .select();
      
    if (error) {
      console.error('Test insert failed:', error);
      return { success: false, error };
    }
    
    console.log('Test insert successful:', data);
    
    // Clean up test data
    if (data && data[0]) {
      await supabase
        .from('sarl_associe_personne_physique')
        .delete()
        .eq('id', data[0].id);
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('Test insert error:', error);
    return { success: false, error };
  }
};

/**
 * Get a signed URL for viewing a file
 */
export const getSignedUrlForFile = async (
  filePath: string, 
  bucket: string
): Promise<{ signedUrl?: string; error?: Error }> => {
  try {
    console.log('=== GET SIGNED URL DEBUG ===');
    console.log('FilePath:', filePath);
    console.log('Bucket:', bucket);
    
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(filePath, 3600); // URL valid for 1 hour
    
    console.log('Supabase response data:', data);
    console.log('Supabase response error:', error);
    
    if (error) {
      throw error;
    }
    
    console.log('Generated signed URL:', data?.signedUrl);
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
  return getSignedUrlForFile(filePath, SARL_PERSONNE_PHYSIQUE_IDENTITY_BUCKET);
};

/**
 * Get signed URL for personne physique justificatif de domicile
 */
export const getSignedUrlForPersonnePhysiqueJustificatifDomicile = async (filePath: string) => {
  return getSignedUrlForFile(filePath, SARL_PERSONNE_PHYSIQUE_DOMICILE_BUCKET);
};

/**
 * Get signed URL for personne morale representant piece d'identite
 */
export const getSignedUrlForPersonneMoraleRepresentantPieceIdentite = async (filePath: string) => {
  return getSignedUrlForFile(filePath, SARL_PERSONNE_MORALE_REPRESENTANT_IDENTITY_BUCKET);
};

/**
 * Get signed URL for personne morale registre de commerce
 */
export const getSignedUrlForPersonneMoraleRegistreCommerce = async (filePath: string) => {
  return getSignedUrlForFile(filePath, SARL_PERSONNE_MORALE_REGISTRE_BUCKET);
};

/**
 * Get signed URL for personne morale statut
 */
export const getSignedUrlForPersonneMoraleStatut = async (filePath: string) => {
  return getSignedUrlForFile(filePath, SARL_PERSONNE_MORALE_STATUT_BUCKET);
};

/**
 * Extract file path from stored URL or return as-is if it's already a path (SASAU approach)
 */
export const extractFilePath = (urlOrPath: string): string => {
    console.log('=== EXTRACT FILE PATH DEBUG (SASAU APPROACH) ===');
    console.log('Input urlOrPath:', urlOrPath);
    
    // If it's already a file path (no http), return as-is
    if (!urlOrPath.startsWith('http')) {
        console.log('Not an HTTP URL, returning as-is:', urlOrPath);
        return urlOrPath;
    }
    
    // Extract the file path from the URL
    const parts = urlOrPath.split('/');
    const filename = parts[parts.length - 1];
    console.log('URL parts:', parts);
    console.log('Extracted filename:', filename);
    return filename;
};

/**
 * Get current user ID for file uploads
 */
export const getCurrentUserId = async (): Promise<string | null> => {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('Error getting current user:', error);
      return null;
    }
    
    return user?.id || null;
  } catch (error) {
    console.error('Error in getCurrentUserId:', error);
    return null;
  }
}; 