import { supabase } from '../utils/supabaseClient';
import { ensureCurrentUserInUsersTable } from '../utils/userService';

export interface DemandeStep1 {
  id?: string;
  user_id: string;
  forme_juridique: string;
  structure?: string;
  meeting_date?: Date;
  city?: string;
  timeframe?: string;
  status?: string;
  step?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DemandeResponse {
  demande?: any;
  error?: any;
}

/**
 * Save or update the Step1 form data to the database
 */
export const saveStep1 = async (
  demandeData: Omit<DemandeStep1, 'id' | 'created_at' | 'updated_at'>,
  demandeId?: string
): Promise<DemandeResponse> => {
  try {
    // Ensure the current user exists in the users table before creating/updating demande
    await ensureCurrentUserInUsersTable();

    // If a specific demande ID is provided, ALWAYS update that demande (don't create new)
    // Check for both truthy value and non-empty string
    if (demandeId && typeof demandeId === 'string' && demandeId.trim() !== '') {
      console.log('🟡 [saveStep1] Updating existing demande:', demandeId);
      const { data, error } = await supabase
        .from('demandes')
        .update({
          forme_juridique: demandeData.forme_juridique,
          structure: demandeData.structure,
          meeting_date: demandeData.meeting_date,
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId)
        .select()
        .single();

      if (error) {
        console.error('Error updating demande:', error);
        // Don't fall through to create logic - throw the error
        throw error;
      }
      
      if (!data) {
        // Demande not found - don't create a new one, throw error
        throw new Error(`Demande with ID ${demandeId} not found for update`);
      }
      
      console.log('✅ [saveStep1] Updated demande:', demandeId);
      return { demande: data };
    }

    // Only create new demande if no demandeId is provided
    // Check if this user already has a draft demande
    console.log('🟡 [saveStep1] No demandeId provided, checking for existing draft');
    const { data: existingDemande } = await supabase
      .from('demandes')
      .select('*')
      .eq('user_id', demandeData.user_id)
      .eq('status', 'draft')
      .is('edited_by', null) // Only check user's own demandes, not admin-edited ones
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingDemande) {
      // Update existing draft
      console.log('🟡 [saveStep1] Updating existing draft demande:', existingDemande.id);
      const { data, error } = await supabase
        .from('demandes')
        .update({
          forme_juridique: demandeData.forme_juridique,
          structure: demandeData.structure,
          meeting_date: demandeData.meeting_date,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingDemande.id)
        .select()
        .single();

      if (error) throw error;
      console.log('✅ [saveStep1] Updated existing draft:', existingDemande.id);
      return { demande: data };
    } else {
      // Insert new demande (only if no existing draft and no demandeId provided)
      console.log('🟡 [saveStep1] Creating new demande');
      const { data, error } = await supabase
        .from('demandes')
        .insert([{
          ...demandeData,
          status: 'draft',
          step: 'forme_juridique'
        }])
        .select()
        .single();

      if (error) throw error;
      console.log('✅ [saveStep1] Created new demande:', data.id);
      return { demande: data };
    }
  } catch (error) {
    console.error('Error saving demande:', error);
    return { error };
  }
};

/**
 * Save or update Step2 form data to the database
 */
export const saveStep2 = async (demandeId: string, data: { city: string }): Promise<DemandeResponse> => {
  try {
    const { data: updatedDemande, error } = await supabase
      .from('demandes')
      .update({
        city: data.city,
        step: 'information_creation',
        updated_at: new Date().toISOString()
      })
      .eq('id', demandeId)
      .select()
      .single();

    if (error) throw error;
    return { demande: updatedDemande };
  } catch (error) {
    console.error('Error saving step 2:', error);
    return { error };
  }
};

/**
 * Save or update Step3 form data to the database
 */
export const saveStep3 = async (demandeId: string, data: {
  has_certificate: boolean;
  certificate_file?: string;
  company_names?: string[];
  fill_names_later?: boolean;
  location_type: 'domiciliation' | 'bail';
  domiciliation_trust_us?: boolean;
  domiciliation_file?: string;
  bail_assistance?: boolean;
  bail_file?: string;
}): Promise<DemandeResponse> => {
  try {
    // First, update the main demande record
    const { data: updatedDemande, error: demandeError } = await supabase
      .from('demandes')
      .update({
        step: 'document_creation_complete',
        updated_at: new Date().toISOString()
      })
      .eq('id', demandeId)
      .select()
      .single();

    if (demandeError) throw demandeError;

    // Then, insert or update the document creation details
    const { data: docCreation, error: docError } = await supabase
      .from('document_creation')
      .upsert({
        demande_id: demandeId,
        has_certificate: data.has_certificate,
        certificate_file: data.certificate_file,
        company_names: data.company_names || [],
        fill_names_later: data.fill_names_later || false,
        location_type: data.location_type,
        domiciliation_trust_us: data.domiciliation_trust_us,
        domiciliation_file: data.domiciliation_file,
        bail_assistance: data.bail_assistance,
        bail_file: data.bail_file,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'demande_id'
      })
      .select()
      .single();

    if (docError) {
      console.error('Error saving document creation data:', docError);
      throw docError;
    }

    return { demande: updatedDemande };
  } catch (error) {
    console.error('Error saving step 3:', error);
    return { error };
  }
};

/**
 * Create a new empty demande record with just user_id
 * @param userId - The user ID creating the demande
 * @param demandeType - Type of demande: 'standard' (default) or 'fast'
 */
export const createNewDemande = async (userId: string, demandeType: 'standard' | 'fast' = 'standard'): Promise<DemandeResponse> => {
  try {
    const { data, error } = await supabase
      .from('demandes')
      .insert([{
        user_id: userId,
        forme_juridique: '',
        status: 'draft',
        step: 'introduction',
        demande_type: demandeType
      }])
      .select()
      .single();

    if (error) throw error;
    return { demande: data };
  } catch (error) {
    console.error('Error creating new demande:', error);
    return { error };
  }
};

/**
 * Get all demandes for a specific user (only user-created demandes, edited_by is NULL)
 */
export const getUserDemandes = async (userId: string): Promise<{ demandes: DemandeStep1[]; error?: any }> => {
  try {
    const { data, error } = await supabase
      .from('demandes')
      .select('*')
      .eq('user_id', userId)
      .is('edited_by', null)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { demandes: data || [] };
  } catch (error) {
    console.error('Error fetching demandes:', error);
    return { demandes: [], error };
  }
};

/**
 * Get a single demande by ID
 */
export const getDemandeById = async (demandeId: string): Promise<DemandeResponse> => {
  try {
    // First try with join - specify the correct foreign key relationship
    const { data, error } = await supabase
      .from('demandes')
      .select(`
        *,
        users!demandes_user_id_fkey (
          first_name,
          last_name,
          email,
          phone
        )
      `)
      .eq('id', demandeId)
      .single();

    if (error) {
      console.error('Join query failed, trying fallback:', error);
      
      // Fallback: fetch demande and user separately
      const { data: demandeData, error: demandeError } = await supabase
        .from('demandes')
        .select('*')
        .eq('id', demandeId)
        .single();

      if (demandeError) throw demandeError;

      if (demandeData?.user_id) {
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('first_name, last_name, email, phone')
          .eq('id', demandeData.user_id)
          .single();

        if (!userError && userData) {
          demandeData.users = userData;
        }
      }

      return { demande: demandeData };
    }

    return { demande: data };
  } catch (error) {
    console.error('Error fetching demande:', error);
    return { error };
  }
};

/**
 * Update demande progress
 */
export const updateDemandeProgress = async (demandeId: string, currentStep: number, totalSteps: number): Promise<DemandeResponse> => {
  try {
    // Calculate progress percentage (for future reference if needed)
    const progress = Math.round((currentStep / (totalSteps - 1)) * 100);
    
    // Get step name based on current step
    let stepName = '';
    switch (currentStep) {
      case 0:
        stepName = 'presentation';
        break;
      case 1:
        stepName = 'forme_juridique';
        break;
      case 2:
        stepName = 'information_creation';
        break;
      case 3:
        stepName = 'secteur_activite';
        break;
      case 4:
        stepName = 'document_creation';
        break;
      case 5:
        stepName = 'recapitulatif';
        break;
      default:
        stepName = 'draft';
    }
    
    const { data, error } = await supabase
      .from('demandes')
      .update({
        step: stepName,
        updated_at: new Date().toISOString()
      })
      .eq('id', demandeId)
      .select()
      .single();

    if (error) throw error;
    return { demande: data };
  } catch (error) {
    console.error('Error updating demande progress:', error);
    return { error };
  }
};

/**
 * Update demande status
 */
export const updateDemandeStatus = async (demandeId: string, status: string): Promise<DemandeResponse> => {
  try {
    const { data, error } = await supabase
      .from('demandes')
      .update({
        status,
        updated_at: new Date().toISOString()
      })
      .eq('id', demandeId)
      .select()
      .single();

    if (error) throw error;
    return { demande: data };
  } catch (error) {
    console.error('Error updating demande status:', error);
    return { error };
  }
}; 