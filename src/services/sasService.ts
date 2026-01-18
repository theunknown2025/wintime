import { supabase } from '../utils/supabaseClient';
import { v4 as uuidv4 } from 'uuid';
import { FileWithPreview } from '../types/file';

interface PersonnePhysique {
  id?: string;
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
  piece_identite_file?: FileWithPreview;
  justificatif_domicile_file?: FileWithPreview;
  is_president?: boolean;
  is_directeur_general?: boolean;
  is_autre?: boolean;
  is_not_direction?: boolean;
  role?: string;
}

interface PersonneMorale {
  id?: string;
  nom_societe: string;
  pourcentage: number;
  numero_rc: string;
  activite: string;
  statut_file?: FileWithPreview;
  registre_commerce_file?: FileWithPreview;
  piece_identite_file?: FileWithPreview;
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
}

// File validation function
const validateFile = (file: File): void => {
  if (!file) {
    throw new Error('No file provided');
  }
  
  if (!file.name) {
    throw new Error('File name is missing');
  }
  
  // Handle cases where file.type might be undefined
  const fileType = file.type || '';
  
  // If type is missing, try to infer from file extension
  let inferredType = fileType;
  if (!fileType && file.name) {
    const extension = file.name.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'pdf':
        inferredType = 'application/pdf';
        break;
      case 'jpg':
      case 'jpeg':
        inferredType = 'image/jpeg';
        break;
      case 'png':
        inferredType = 'image/png';
        break;
      case 'webp':
        inferredType = 'image/webp';
        break;
      default:
        inferredType = 'unknown';
    }
  }
  
  const maxSizeInBytes = 10 * 1024 * 1024; // 10MB
  const allowedTypes = [
    'application/pdf',
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'image/webp'
  ];
  
  if (file.size > maxSizeInBytes) {
    throw new Error(`File size (${Math.round(file.size / 1024 / 1024)}MB) exceeds maximum limit of 10MB`);
  }
  
  if (!allowedTypes.includes(inferredType)) {
    throw new Error(`File type "${inferredType}" (extension: ${file.name.split('.').pop()}) is not allowed. Allowed types: PDF, JPEG, PNG, WebP`);
  }
  
  console.log('File validation passed:', {
    name: file.name,
    originalType: fileType,
    inferredType: inferredType,
    size: file.size
  });
};

// Helper function to upload file to storage bucket
const uploadFile = async (
  file: File | FileWithPreview,
  bucketName: string,
  path: string
): Promise<string> => {
  try {
    // If it's already a File object, use it directly
    let fileToUpload: File;
    
    if (file instanceof File) {
      fileToUpload = file;
    } else if (file && typeof file === 'object' && 'preview' in file) {
      // If it's a FileWithPreview with a preview URL, it might already be uploaded
      const fileWithPreview = file as FileWithPreview;
      if (fileWithPreview.preview && fileWithPreview.preview.startsWith('http')) {
        return fileWithPreview.preview; // Return existing URL
      }
      // Otherwise, treat it as a File
      fileToUpload = file as File;
    } else {
      throw new Error('Invalid file type provided');
    }

    // Validate file before upload
    try {
      validateFile(fileToUpload);
    } catch (validationError) {
      console.error('File validation error:', validationError);
      throw validationError;
    }

    // Generate unique filename to avoid conflicts
    const timestamp = Date.now();
    const uniquePath = `${path}_${timestamp}`;
    
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(uniquePath, fileToUpload);

    if (error) {
      console.error('Supabase storage upload error:', error);
      throw error;
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(data.path);

    return publicUrl;
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

// Save personne physique data - handles both insert and update
export const saveSasPersonnePhysique = async (
  demandeId: string,
  capitalSocial: number,
  personnePhysique: PersonnePhysique,
  files: {
    pieceIdentite?: FileWithPreview;
    justificatifDomicile?: FileWithPreview;
  }
): Promise<string> => {
  try {
    console.log('🚀 Starting personne physique save process...');
    console.log('Data to save:', personnePhysique);
    console.log('Files to upload:', files);
    
    // ===== STEP 1: UPLOAD ALL FILES FIRST =====
    console.log('📤 Step 1: Uploading all files...');
    
    let pieceIdentiteUrl = null;
    let justificatifDomicileUrl = null;
    const uploadPromises = [];

    // Prepare file upload promises
    if (files.pieceIdentite) {
      console.log('📄 Preparing piece identite upload...');
      const fileName = files.pieceIdentite.name || `piece_identite_${Date.now()}`;
      const uploadPromise = uploadFile(
        files.pieceIdentite,
        'sas-personne-physique-identity',
        `${demandeId}/${fileName}`
      ).then(url => {
        pieceIdentiteUrl = url;
        console.log('✅ Piece identite uploaded successfully:', url);
        return { type: 'piece_identite', url };
      }).catch(error => {
        console.error('❌ Piece identite upload failed:', error);
        throw new Error(`Échec du téléchargement de la pièce d'identité: ${error.message}`);
      });
      uploadPromises.push(uploadPromise);
    }

    if (files.justificatifDomicile) {
      console.log('🏠 Preparing justificatif domicile upload...');
      const fileName = files.justificatifDomicile.name || `justificatif_domicile_${Date.now()}`;
      const uploadPromise = uploadFile(
        files.justificatifDomicile,
        'sas-personne-physique-adresse',
        `${demandeId}/${fileName}`
      ).then(url => {
        justificatifDomicileUrl = url;
        console.log('✅ Justificatif domicile uploaded successfully:', url);
        return { type: 'justificatif_domicile', url };
      }).catch(error => {
        console.error('❌ Justificatif domicile upload failed:', error);
        throw new Error(`Échec du téléchargement du justificatif de domicile: ${error.message}`);
      });
      uploadPromises.push(uploadPromise);
    }

    // Execute all file uploads in parallel
    if (uploadPromises.length > 0) {
      console.log(`📤 Uploading ${uploadPromises.length} file(s) in parallel...`);
      try {
        const uploadResults = await Promise.all(uploadPromises);
        console.log('✅ All files uploaded successfully:', uploadResults);
        
        // Extract URLs from results
        uploadResults.forEach(result => {
          if (result.type === 'piece_identite') {
            pieceIdentiteUrl = result.url;
          } else if (result.type === 'justificatif_domicile') {
            justificatifDomicileUrl = result.url;
          }
        });
      } catch (error) {
        console.error('❌ File upload failed:', error);
        throw error; // Re-throw to stop the process
      }
    } else {
      console.log('ℹ️ No files to upload for this person');
    }

    // ===== STEP 2: SAVE DATA TO DATABASE =====
    console.log('💾 Step 2: Saving data to database...');

    // Prepare the data to save
    const personneData = {
      demande_id: demandeId,
      capital_social: capitalSocial,
      nom: personnePhysique.nom,
      prenom: personnePhysique.prenom,
      pourcentage: personnePhysique.pourcentage,
      nationalite: personnePhysique.nationalite,
      date_naissance: personnePhysique.date_naissance,
      lieu_naissance: personnePhysique.lieu_naissance,
      type_identite: personnePhysique.type_identite,
      numero_identite: personnePhysique.numero_identite,
      date_validite: personnePhysique.date_validite,
      adresse_postale: personnePhysique.adresse_postale,
      piece_identite_url: pieceIdentiteUrl,
      justificatif_domicile_url: justificatifDomicileUrl,
      is_president: personnePhysique.is_president,
      is_directeur_general: personnePhysique.is_directeur_general,
      is_autre: personnePhysique.is_autre,
      is_not_direction: personnePhysique.is_not_direction,
      role: personnePhysique.role
    };

    // Check if a record already exists for this person
    console.log('Inserting data into database:', personneData);
    const { data: existingRecord, error: searchError } = await supabase
      .from('sas_personne_physique_actionnaires')
      .select('id, piece_identite_url, justificatif_domicile_url')
      .eq('demande_id', demandeId)
      .eq('nom', personnePhysique.nom)
      .eq('prenom', personnePhysique.prenom)
      .single();

    if (searchError && searchError.code !== 'PGRST116') {
      console.error('Error checking for existing record:', searchError);
      throw new Error(`Erreur lors de la vérification des données existantes: ${searchError.message}`);
    }

    let resultData;

    if (existingRecord) {
      // Update existing record
      console.log('Updating existing personne physique with ID:', existingRecord.id);
      
      // Keep existing file URLs if new files weren't uploaded
      const updateData = {
        ...personneData,
        piece_identite_url: pieceIdentiteUrl || existingRecord.piece_identite_url,
        justificatif_domicile_url: justificatifDomicileUrl || existingRecord.justificatif_domicile_url,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('sas_personne_physique_actionnaires')
        .update(updateData)
        .eq('id', existingRecord.id)
        .select()
        .single();

      if (error) {
        console.error('Database update error:', error);
        throw new Error(`Erreur de mise à jour: ${error.message}`);
      }
      
      resultData = data;
    } else {
      // Insert new record
      console.log('Inserting new personne physique');
      
      const { data, error } = await supabase
        .from('sas_personne_physique_actionnaires')
        .insert(personneData)
        .select()
        .single();

      if (error) {
        console.error('Database insert error:', error);
        throw new Error(`Erreur d'insertion: ${error.message}`);
      }
      
      resultData = data;
    }
    
    console.log('Personne physique saved successfully');
    return resultData.id;
  } catch (error) {
    console.error('Error saving personne physique:', error);
    // Re-throw the error with original message if it's already a formatted error
    if (error instanceof Error && (error.message.startsWith('Échec du téléchargement') || error.message.startsWith('Erreur de'))) {
      throw error;
    }
    throw new Error('Une erreur inattendue est survenue lors de l\'enregistrement');
  }
};

// Save personne morale data - handles both insert and update
export const saveSasPersonneMorale = async (
  demandeId: string,
  personneMorale: PersonneMorale,
  files: {
    pieceIdentite?: FileWithPreview;
    registreCommerce?: FileWithPreview;
    statut?: FileWithPreview;
  }
): Promise<string> => {
  try {
    console.log('🚀 Starting personne morale save process...');
    console.log('Data to save:', personneMorale);
    console.log('Files to upload:', files);
    
    // ===== STEP 1: UPLOAD ALL FILES FIRST =====
    console.log('📤 Step 1: Uploading all files...');
    
    let statutUrl = null;
    let registreCommerceUrl = null;
    let representantPieceIdentiteUrl = null;
    const uploadPromises = [];

    // Prepare file upload promises
    if (files.statut) {
      console.log('📋 Preparing statut upload...');
      const fileName = files.statut.name || `statut_${Date.now()}`;
      const uploadPromise = uploadFile(
        files.statut,
        'sas-personne-morale-statut',
        `${demandeId}/${fileName}`
      ).then(url => {
        statutUrl = url;
        console.log('✅ Statut uploaded successfully:', url);
        return { type: 'statut', url };
      }).catch(error => {
        console.error('❌ Statut upload failed:', error);
        throw new Error(`Échec du téléchargement du fichier statut: ${error.message}`);
      });
      uploadPromises.push(uploadPromise);
    }

    if (files.registreCommerce) {
      console.log('🏢 Preparing registre commerce upload...');
      const fileName = files.registreCommerce.name || `registre_commerce_${Date.now()}`;
      const uploadPromise = uploadFile(
        files.registreCommerce,
        'sas-personne-morale-registre',
        `${demandeId}/${fileName}`
      ).then(url => {
        registreCommerceUrl = url;
        console.log('✅ Registre commerce uploaded successfully:', url);
        return { type: 'registre_commerce', url };
      }).catch(error => {
        console.error('❌ Registre commerce upload failed:', error);
        throw new Error(`Échec du téléchargement du fichier registre de commerce: ${error.message}`);
      });
      uploadPromises.push(uploadPromise);
    }

    if (files.pieceIdentite) {
      console.log('📄 Preparing representant piece identite upload...');
      const fileName = files.pieceIdentite.name || `piece_identite_${Date.now()}`;
      const uploadPromise = uploadFile(
        files.pieceIdentite,
        'sas-personne-moral-rep-identity',
        `${demandeId}/${fileName}`
      ).then(url => {
        representantPieceIdentiteUrl = url;
        console.log('✅ Representant piece identite uploaded successfully:', url);
        return { type: 'piece_identite', url };
      }).catch(error => {
        console.error('❌ Representant piece identite upload failed:', error);
        throw new Error(`Échec du téléchargement de la pièce d'identité du représentant: ${error.message}`);
      });
      uploadPromises.push(uploadPromise);
    }

    // Execute all file uploads in parallel
    if (uploadPromises.length > 0) {
      console.log(`📤 Uploading ${uploadPromises.length} file(s) in parallel...`);
      try {
        const uploadResults = await Promise.all(uploadPromises);
        console.log('✅ All files uploaded successfully:', uploadResults);
        
        // Extract URLs from results
        uploadResults.forEach(result => {
          if (result.type === 'statut') {
            statutUrl = result.url;
          } else if (result.type === 'registre_commerce') {
            registreCommerceUrl = result.url;
          } else if (result.type === 'piece_identite') {
            representantPieceIdentiteUrl = result.url;
          }
        });
      } catch (error) {
        console.error('❌ File upload failed:', error);
        throw error; // Re-throw to stop the process
      }
    } else {
      console.log('ℹ️ No files to upload for this company');
    }

    // ===== STEP 2: SAVE DATA TO DATABASE =====
    console.log('💾 Step 2: Saving data to database...');

    // Prepare the data to save
    const personneMoraleData = {
      demande_id: demandeId,
      nom_societe: personneMorale.nom_societe,
      pourcentage: personneMorale.pourcentage,
      numero_rc: personneMorale.numero_rc,
      activite: personneMorale.activite,
      statut_url: statutUrl,
      registre_commerce_url: registreCommerceUrl,
      is_president: personneMorale.is_president,
      representant_nom: personneMorale.representant_nom,
      representant_prenom: personneMorale.representant_prenom,
      representant_nationalite: personneMorale.representant_nationalite,
      representant_date_naissance: personneMorale.representant_date_naissance,
      representant_lieu_naissance: personneMorale.representant_lieu_naissance,
      representant_type_identite: personneMorale.representant_type_identite,
      representant_numero_identite: personneMorale.representant_numero_identite,
      representant_date_validite: personneMorale.representant_date_validite,
      representant_adresse_postale: personneMorale.representant_adresse_postale,
      representant_piece_identite_url: representantPieceIdentiteUrl
    };

    // Check if a record already exists for this company
    console.log('Inserting data into database:', personneMoraleData);
    const { data: existingRecord, error: searchError } = await supabase
      .from('sas_personne_morale_actionnaires')
      .select('id, statut_url, registre_commerce_url, representant_piece_identite_url')
      .eq('demande_id', demandeId)
      .eq('nom_societe', personneMorale.nom_societe)
      .single();

    if (searchError && searchError.code !== 'PGRST116') {
      console.error('Error checking for existing record:', searchError);
      throw new Error(`Erreur lors de la vérification des données existantes: ${searchError.message}`);
    }

    let resultData;

    if (existingRecord) {
      // Update existing record
      console.log('Updating existing personne morale with ID:', existingRecord.id);
      
      // Keep existing file URLs if new files weren't uploaded
      const updateData = {
        ...personneMoraleData,
        statut_url: statutUrl || existingRecord.statut_url,
        registre_commerce_url: registreCommerceUrl || existingRecord.registre_commerce_url,
        representant_piece_identite_url: representantPieceIdentiteUrl || existingRecord.representant_piece_identite_url,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('sas_personne_morale_actionnaires')
        .update(updateData)
        .eq('id', existingRecord.id)
        .select()
        .single();

      if (error) {
        console.error('Database update error:', error);
        throw new Error(`Erreur de mise à jour: ${error.message}`);
      }
      
      resultData = data;
    } else {
      // Insert new record
      console.log('Inserting new personne morale');
      
      const { data, error } = await supabase
        .from('sas_personne_morale_actionnaires')
        .insert(personneMoraleData)
        .select()
        .single();

      if (error) {
        console.error('Database insert error:', error);
        throw new Error(`Erreur d'insertion: ${error.message}`);
      }
      
      resultData = data;
    }
    
    console.log('Personne morale saved successfully');
    return resultData.id;
  } catch (error) {
    console.error('Error saving personne morale:', error);
    // Re-throw the error with original message if it's already a formatted error
    if (error instanceof Error && (error.message.startsWith('Échec du téléchargement') || error.message.startsWith('Erreur de'))) {
      throw error;
    }
    throw new Error('Une erreur inattendue est survenue lors de l\'enregistrement');
  }
};

// Get all actionnaires for a demande
export const getSasActionnaires = async (demandeId: string) => {
  try {
    const [personnesPhysiques, personnesMorales] = await Promise.all([
      supabase
        .from('sas_personne_physique_actionnaires')
        .select('*')
        .eq('demande_id', demandeId),
      supabase
        .from('sas_personne_morale_actionnaires')
        .select('*')
        .eq('demande_id', demandeId)
    ]);

    if (personnesPhysiques.error) throw personnesPhysiques.error;
    if (personnesMorales.error) throw personnesMorales.error;

    return {
      personnesPhysiques: personnesPhysiques.data,
      personnesMorales: personnesMorales.data
    };
  } catch (error) {
    console.error('Error fetching SAS actionnaires:', error);
    throw error;
  }
};

// Delete an actionnaire
export const deleteSasActionnaire = async (
  type: 'physique' | 'morale',
  id: string
) => {
  try {
    const table = type === 'physique' 
      ? 'sas_personne_physique_actionnaires' 
      : 'sas_personne_morale_actionnaires';
    
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', id);

    if (error) throw error;
  } catch (error) {
    console.error(`Error deleting ${type} actionnaire:`, error);
    throw error;
  }
};

export interface SasPersonneMorale {
  id: string;
  nom_societe: string;
  numero_rc: string;
  activite: string;
  pourcentage: number;
  is_president: boolean;
  representant_nom: string;
  representant_prenom: string;
  representant_nationalite: string;
  representant_date_naissance: string;
  representant_lieu_naissance: string;
  representant_type_identite: string;
  representant_numero_identite: string;
  representant_adresse_postale: string;
  representant_piece_identite_url?: string;
  registre_commerce_url?: string;
  statut_url?: string;
}

export interface SasPersonnePhysique {
  id: string;
  nom: string;
  prenom: string;
  nationalite: string;
  date_naissance: string;
  lieu_naissance: string;
  type_identite: string;
  numero_identite: string;
  adresse_postale: string;
  pourcentage: number;
  role: string;
  piece_identite_url?: string;
  justificatif_domicile_url?: string;
}

export const getSasAssocies = async (demandeId: string) => {
  try {
    // Fetch personnes morales
    const { data: personnesMorales, error: moralesError } = await supabase
      .from('sas_personne_morale_actionnaires')
      .select('*')
      .eq('demande_id', demandeId);

    if (moralesError) throw moralesError;

    // Fetch personnes physiques
    const { data: personnesPhysiques, error: physiquesError } = await supabase
      .from('sas_personne_physique_actionnaires')
      .select('*')
      .eq('demande_id', demandeId);

    if (physiquesError) throw physiquesError;

    return {
      personnesMorales,
      personnesPhysiques
    };
  } catch (error) {
    console.error('Error fetching SAS associes:', error);
    throw error;
  }
};

// Test function to debug file uploads
export const testFileUpload = async (file: File, bucket: string = 'sas-personne-morale-statut'): Promise<void> => {
  console.log('=== UPLOAD TEST START ===');
  try {
    const result = await uploadFile(file, bucket, `test_${Date.now()}`);
    console.log('✅ Upload successful:', result);
  } catch (error) {
    console.error('❌ Upload failed:', error);
    throw error;
  } finally {
    console.log('=== UPLOAD TEST END ===');
  }
};

// Diagnostic function to check all aspects of file upload
export const diagnoseUploadIssue = async (file: File, bucket: string = 'sas-personne-morale-statut'): Promise<any> => {
  const diagnosis = {
    fileValid: false,
    userAuthenticated: false,
    bucketExists: false,
    uploadError: null as any,
    details: {} as any
  };

  console.log('🔍 Starting upload diagnosis...');

  // 1. Check file validation
  try {
    validateFile(file);
    diagnosis.fileValid = true;
    diagnosis.details.file = {
      name: file.name,
      size: file.size,
      type: file.type,
      sizeInMB: Math.round(file.size / 1024 / 1024 * 100) / 100
    };
    console.log('✅ File validation passed');
  } catch (error) {
    diagnosis.details.fileError = error;
    console.log('❌ File validation failed:', error);
  }

  // 2. Check authentication
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      diagnosis.details.authError = authError;
      console.log('❌ Authentication failed:', authError);
    } else {
      diagnosis.userAuthenticated = true;
      diagnosis.details.user = { id: user.id, email: user.email };
      console.log('✅ User authenticated');
    }
  } catch (error) {
    diagnosis.details.authError = error;
    console.log('❌ Authentication check failed:', error);
  }

  // 3. Check bucket existence (try to list objects)
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list('', { limit: 1 });
    
    if (error) {
      diagnosis.details.bucketError = error;
      console.log('❌ Bucket access failed:', error);
    } else {
      diagnosis.bucketExists = true;
      console.log('✅ Bucket accessible');
    }
  } catch (error) {
    diagnosis.details.bucketError = error;
    console.log('❌ Bucket check failed:', error);
  }

  // 4. If all checks pass, try actual upload
  if (diagnosis.fileValid && diagnosis.userAuthenticated && diagnosis.bucketExists) {
    try {
      const result = await uploadFile(file, bucket, `test_${Date.now()}`);
      diagnosis.details.uploadSuccess = result;
      console.log('✅ Upload test successful:', result);
    } catch (error) {
      diagnosis.uploadError = error;
      diagnosis.details.uploadError = error;
      console.log('❌ Upload test failed:', error);
    }
  }

  console.log('🔍 Diagnosis complete:', diagnosis);
  return diagnosis;
}; 