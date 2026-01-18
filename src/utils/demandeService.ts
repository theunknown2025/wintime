import { supabase } from './supabaseClient';
import { PostgrestError } from '@supabase/supabase-js';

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
  demande_type?: string | null;
}

export interface DemandeResponse {
  demande?: DemandeStep1 | null;
  error?: PostgrestError | null;
}

export const demandeService = {
  /**
   * Save or update the Step1 form data to the database
   */
  async saveStep1(
    demandeData: Omit<DemandeStep1, 'id' | 'created_at' | 'updated_at'>,
    demandeId?: string
  ): Promise<DemandeResponse> {
    try {
      // If a specific demande ID is provided, update that demande
      if (demandeId) {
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

        if (error) throw error;
        return { demande: data };
      }

      // Check if this user already has a draft demande
      const { data: existingDemande } = await supabase
        .from('demandes')
        .select('*')
        .eq('user_id', demandeData.user_id)
        .eq('status', 'draft')
        .maybeSingle();

      if (existingDemande) {
        // Update existing draft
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
        return { demande: data };
      } else {
        // Insert new demande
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
        return { demande: data };
      }
    } catch (error) {
      console.error('Error saving demande:', error);
      return { error: error as PostgrestError };
    }
  },

  /**
   * Save or update Step2 form data to the database
   */
  async saveStep2(demandeId: string, data: { city: string, timeframe: string }): Promise<DemandeResponse> {
    try {
      const { data: updatedDemande, error } = await supabase
        .from('demandes')
        .update({
          city: data.city,
          timeframe: data.timeframe,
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
      return { error: error as PostgrestError };
    }
  },

  /**
   * Save or update Step3 form data to the database
   */
  async saveStep3(demandeId: string, data: {
    has_certificate: boolean;
    certificate_file?: string;
    company_names?: string[];
    location_type: 'domiciliation' | 'bail';
    domiciliation_trust_us?: boolean;
    domiciliation_file?: string;
    bail_assistance?: boolean;
    bail_file?: string;
  }): Promise<DemandeResponse> {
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
      return { error: error as PostgrestError };
    }
  },

  /**
   * Get all demandes for a specific user (only user-created demandes, edited_by is NULL)
   */
  async getUserDemandes(userId: string): Promise<{ demandes: DemandeStep1[]; error?: PostgrestError | null }> {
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
      return { demandes: [], error: error as PostgrestError };
    }
  },

  /**
   * Get a single demande by ID
   */
  async getDemandeById(demandeId: string): Promise<DemandeResponse> {
    try {
      const { data, error } = await supabase
        .from('demandes')
        .select('*')
        .eq('id', demandeId)
        .single();

      if (error) throw error;
      return { demande: data };
    } catch (error) {
      console.error('Error fetching demande:', error);
      return { error: error as PostgrestError };
    }
  },

  /**
   * Update demande status
   */
  async updateDemandeStatus(demandeId: string, status: string): Promise<DemandeResponse> {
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
      return { error: error as PostgrestError };
    }
  }
}; 