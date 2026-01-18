import { supabase } from '../utils/supabaseClient';
import { SarlauAssocieData, SarlauAssocieFormData } from '../types/sarlau';

const PIECE_IDENTITE_BUCKET = 'sarlau-pieces-identite';
const JUSTIFICATIF_DOMICILE_BUCKET = 'sarlau-justificatifs-domicile';

/**
 * Generic function to get signed URL for a file
 */
const getSignedUrlForFile = async (filePath: string, bucket: string) => {
    try {
        const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrl(filePath, 3600); // 1 hour expiry
            
        if (error) {
            console.error('Error creating signed URL:', error);
            return { signedUrl: null, error };
        }
        
        return { signedUrl: data.signedUrl, error: null };
    } catch (error) {
        console.error('Error in getSignedUrlForFile:', error);
        return { signedUrl: null, error };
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
 * Extract file path from URL
 */
export const extractFilePath = (url: string): string => {
    if (!url) return '';
    
    // Handle different URL formats
    if (url.includes('/storage/v1/object/public/')) {
        // Public URL format
        const parts = url.split('/storage/v1/object/public/');
        if (parts.length > 1) {
            const pathParts = parts[1].split('/');
            if (pathParts.length > 1) {
                return pathParts.slice(1).join('/');
            }
        }
    } else if (url.includes('/storage/v1/object/sign/')) {
        // Signed URL format
        const parts = url.split('/storage/v1/object/sign/');
        if (parts.length > 1) {
            const pathParts = parts[1].split('?')[0].split('/');
            if (pathParts.length > 1) {
                return pathParts.slice(1).join('/');
            }
        }
    }
    
    // If it's already just a file path, return as is
    return url;
};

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
 * Convert form data to database format
 */
const convertFormDataToDbFormat = async (
    formData: SarlauAssocieFormData,
    demandeId: string,
    userId: string
): Promise<SarlauAssocieData> => {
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
        justificatif_domicile_url: justificatifDomicileUrl,
        is_gerant: formData.isGerant
    };
};

/**
 * Save SARLAU associate data
 */
export const saveSarlauAssocie = async (
    formData: SarlauAssocieFormData,
    demandeId: string,
    userId: string
): Promise<{ data: SarlauAssocieData | null; error: Error | null }> => {
    try {
        // First check if a record exists
        const { data: existingData } = await supabase
            .from('sarlau_associe')
            .select('*')
            .eq('demande_id', demandeId)
            .single();

        const dbData = await convertFormDataToDbFormat(formData, demandeId, userId);

        let result;
        if (existingData) {
            // Update existing record
            result = await supabase
                .from('sarlau_associe')
                .update(dbData)
                .eq('demande_id', demandeId)
                .select()
                .single();
        } else {
            // Insert new record
            result = await supabase
                .from('sarlau_associe')
                .insert([dbData])
                .select()
                .single();
        }

        if (result.error) {
            throw result.error;
        }

        return { data: result.data, error: null };
    } catch (error) {
        console.error('Error saving SARLAU associate:', error);
        return { data: null, error: error as Error };
    }
};

/**
 * Get SARLAU associate data by demande ID
 */
export const getSarlauAssocieByDemandeId = async (
    demandeId: string
): Promise<{ data: SarlauAssocieData | null; error: Error | null }> => {
    try {
        const { data, error } = await supabase
            .from('sarlau_associe')
            .select('*')
            .eq('demande_id', demandeId)
            .single();
            
        if (error) {
            throw error;
        }
        
        return { data, error: null };
    } catch (error) {
        console.error('Error fetching SARLAU associate:', error);
        return { data: null, error: error as Error };
    }
};

/**
 * Delete SARLAU associate data and associated files
 */
export const deleteSarlauAssocie = async (
    demandeId: string
): Promise<{ success: boolean; error: Error | null }> => {
    try {
        // First get the data to get file URLs
        const { data: associeData } = await getSarlauAssocieByDemandeId(demandeId);
        
        if (associeData) {
            // Delete files if they exist
            if (associeData.piece_identite_url) {
                const pieceIdentitePath = associeData.piece_identite_url.split('/').pop();
                if (pieceIdentitePath) {
                    await supabase.storage
                        .from(PIECE_IDENTITE_BUCKET)
                        .remove([pieceIdentitePath]);
                }
            }
            
            if (associeData.justificatif_domicile_url) {
                const justificatifPath = associeData.justificatif_domicile_url.split('/').pop();
                if (justificatifPath) {
                    await supabase.storage
                        .from(JUSTIFICATIF_DOMICILE_BUCKET)
                        .remove([justificatifPath]);
                }
            }
        }
        
        // Delete the database record
        const { error } = await supabase
            .from('sarlau_associe')
            .delete()
            .eq('demande_id', demandeId);
            
        if (error) {
            throw error;
        }
        
        return { success: true, error: null };
    } catch (error) {
        console.error('Error deleting SARLAU associate:', error);
        return { success: false, error: error as Error };
    }
}; 