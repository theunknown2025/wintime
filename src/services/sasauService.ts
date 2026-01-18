import { supabase } from '../utils/supabaseClient';
import { SasauActionnaireData, SasauActionnaireFormData } from '../types/sasau';

const PIECE_IDENTITE_BUCKET = 'sasau-pieces-identite';
const JUSTIFICATIF_DOMICILE_BUCKET = 'sasau-justificatifs-domicile';

/**
 * Upload a file to a specific storage bucket
 */
const uploadFile = async (file: File, bucket: string, userId: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}-${Date.now()}.${fileExt}`;
    
    const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file);
        
    if (error) {
        throw new Error(`Error uploading file: ${error.message}`);
    }
    
    // Store the file path instead of public URL for better security
    return fileName;
};

/**
 * Get a signed URL for viewing a file
 */
export const getSignedUrlForFile = async (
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
 * Get signed URL for piece d'identite
 */
export const getSignedUrlForPieceIdentite = async (filePath: string) => {
    return getSignedUrlForFile(filePath, PIECE_IDENTITE_BUCKET);
};

/**
 * Get signed URL for justificatif de domicile
 */
export const getSignedUrlForJustificatifDomicile = async (filePath: string) => {
    return getSignedUrlForFile(filePath, JUSTIFICATIF_DOMICILE_BUCKET);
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
 * Convert form data to database format
 */
const convertFormDataToDbFormat = async (
    formData: SasauActionnaireFormData,
    demandeId: string,
    userId: string
): Promise<SasauActionnaireData> => {
    let pieceIdentiteUrl: string | undefined;
    let justificatifDomicileUrl: string | undefined;
    
    // Upload piece d'identite if provided
    if (formData.pieceIdentite) {
        pieceIdentiteUrl = await uploadFile(formData.pieceIdentite, PIECE_IDENTITE_BUCKET, userId);
    }
    
    // Upload justificatif de domicile if provided
    if (formData.justificatifDomicile) {
        justificatifDomicileUrl = await uploadFile(formData.justificatifDomicile, JUSTIFICATIF_DOMICILE_BUCKET, userId);
    }
    
    return {
        demande_id: demandeId,
        capital_social: parseFloat(formData.capitalSocial),
        nom: formData.nom,
        prenom: formData.prenom,
        nationalite: formData.nationalite,
        date_naissance: formData.dateNaissance,
        lieu_naissance: formData.lieuNaissance,
        type_identite: formData.typeIdentite,
        numero_identite: formData.numeroIdentite,
        date_validite: formData.dateValidite,
        piece_identite_url: pieceIdentiteUrl,
        adresse_postale: formData.adressePostale,
        justificatif_domicile_url: justificatifDomicileUrl
    };
};

/**
 * Save SASAU actionnaire data
 */
export const saveSasauActionnaire = async (
    formData: SasauActionnaireFormData,
    demandeId: string,
    userId: string
): Promise<{ data: SasauActionnaireData | null; error: Error | null }> => {
    try {
        // First check if a record exists
        const { data: existingData } = await supabase
            .from('sasau_actionnaire')
            .select('*')
            .eq('demande_id', demandeId)
            .single();

        const dbData = await convertFormDataToDbFormat(formData, demandeId, userId);

        let result;
        if (existingData) {
            // Update existing record
            result = await supabase
                .from('sasau_actionnaire')
                .update(dbData)
                .eq('demande_id', demandeId)
                .select()
                .single();
        } else {
            // Insert new record
            result = await supabase
                .from('sasau_actionnaire')
                .insert([dbData])
                .select()
                .single();
        }

        if (result.error) {
            throw result.error;
        }

        return { data: result.data, error: null };
    } catch (error) {
        console.error('Error saving SASAU actionnaire:', error);
        return { data: null, error: error as Error };
    }
};

/**
 * Get SASAU actionnaire data by demande ID
 */
export const getSasauActionnaireByDemandeId = async (
    demandeId: string
): Promise<{ data: SasauActionnaireData | null; error: Error | null }> => {
    try {
        const { data, error } = await supabase
            .from('sasau_actionnaire')
            .select('*')
            .eq('demande_id', demandeId)
            .single();
            
        if (error) {
            throw error;
        }
        
        return { data, error: null };
    } catch (error) {
        console.error('Error fetching SASAU actionnaire:', error);
        return { data: null, error: error as Error };
    }
};

/**
 * Delete SASAU actionnaire data and associated files
 */
export const deleteSasauActionnaire = async (
    demandeId: string
): Promise<{ success: boolean; error: Error | null }> => {
    try {
        // First get the data to get file URLs
        const { data: actionnaireData } = await getSasauActionnaireByDemandeId(demandeId);
        
        if (actionnaireData) {
            // Delete files if they exist
            if (actionnaireData.piece_identite_url) {
                const pieceIdentitePath = actionnaireData.piece_identite_url.split('/').pop();
                if (pieceIdentitePath) {
                    await supabase.storage
                        .from(PIECE_IDENTITE_BUCKET)
                        .remove([pieceIdentitePath]);
                }
            }
            
            if (actionnaireData.justificatif_domicile_url) {
                const justificatifPath = actionnaireData.justificatif_domicile_url.split('/').pop();
                if (justificatifPath) {
                    await supabase.storage
                        .from(JUSTIFICATIF_DOMICILE_BUCKET)
                        .remove([justificatifPath]);
                }
            }
        }
        
        // Delete the database record
        const { error } = await supabase
            .from('sasau_actionnaire')
            .delete()
            .eq('demande_id', demandeId);
            
        if (error) {
            throw error;
        }
        
        return { success: true, error: null };
    } catch (error) {
        console.error('Error deleting SASAU actionnaire:', error);
        return { success: false, error: error as Error };
    }
}; 