import { supabase } from './supabaseClient';
import { REDACTION_TYPES, CREATION_STEPS, type RedactionType, type CreationStep } from './redactionConstants';

export interface Redaction {
  id?: string;
  title: string;
  content: string;
  user_id: string;
  status?: 'draft' | 'published';
  type_redaction?: RedactionType;
  etape_redaction?: CreationStep;
  created_at?: string;
  updated_at?: string;
}

/**
 * Enhanced Redactions Table Structure:
 * - type_redaction: 'Email' | 'Document' (Default: 'Document')
 * - etape_redaction: 1-6 representing creation workflow steps (Default: 1)
 *   1 = Dénomination
 *   2 = Documents Juridique  
 *   3 = Enregistrement Fiscale
 *   4 = Immatriculation
 *   5 = Publication Légales
 *   6 = Finalisation
 */

/**
 * Creates a new redaction in the database
 */
export const createRedaction = async (redaction: Omit<Redaction, 'id' | 'created_at' | 'updated_at'>): Promise<{ data: Redaction | null; error: any }> => {
  try {
    const { data, error } = await supabase
      .from('redactions')
      .insert([redaction])
      .select()
      .single();

    if (error) {
      console.error('Error creating redaction:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Unexpected error creating redaction:', error);
    return { data: null, error };
  }
};

/**
 * Updates an existing redaction in the database
 */
export const updateRedaction = async (id: string, updates: Partial<Omit<Redaction, 'id' | 'created_at' | 'updated_at'>>): Promise<{ data: Redaction | null; error: any }> => {
  try {
    const { data, error } = await supabase
      .from('redactions')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating redaction:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Unexpected error updating redaction:', error);
    return { data: null, error };
  }
};

/**
 * Gets all redactions for a user
 */
export const getRedactionsByUser = async (userId: string): Promise<{ data: Redaction[] | null; error: any }> => {
  try {
    const { data, error } = await supabase
      .from('redactions')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching redactions:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Unexpected error fetching redactions:', error);
    return { data: null, error };
  }
};

/**
 * Gets a specific redaction by ID
 */
export const getRedactionById = async (id: string): Promise<{ data: Redaction | null; error: any }> => {
  try {
    const { data, error } = await supabase
      .from('redactions')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching redaction:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Unexpected error fetching redaction:', error);
    return { data: null, error };
  }
};

/**
 * Deletes a redaction by ID
 */
export const deleteRedaction = async (id: string): Promise<{ success: boolean; error: any }> => {
  try {
    const { error } = await supabase
      .from('redactions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting redaction:', error);
      return { success: false, error };
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('Unexpected error deleting redaction:', error);
    return { success: false, error };
  }
};

/**
 * Changes a redaction's status (draft/published)
 */
export const updateRedactionStatus = async (id: string, status: 'draft' | 'published'): Promise<{ data: Redaction | null; error: any }> => {
  return updateRedaction(id, { status });
};

/**
 * Advances a redaction to the next workflow step
 */
export const advanceRedactionStep = async (id: string): Promise<{ data: Redaction | null; error: any }> => {
  try {
    // First get current step
    const { data: currentRedaction, error: fetchError } = await getRedactionById(id);
    if (fetchError || !currentRedaction) {
      return { data: null, error: fetchError || 'Redaction not found' };
    }

    const currentStep = currentRedaction.etape_redaction || 1;
    const nextStep = Math.min(currentStep + 1, CREATION_STEPS.FINALISATION) as CreationStep;

    return updateRedaction(id, { etape_redaction: nextStep });
  } catch (error) {
    console.error('Unexpected error advancing redaction step:', error);
    return { data: null, error };
  }
};

/**
 * Sets a redaction to a specific workflow step
 */
export const setRedactionStep = async (id: string, step: CreationStep): Promise<{ data: Redaction | null; error: any }> => {
  return updateRedaction(id, { etape_redaction: step });
};

/**
 * Gets redactions filtered by type and/or step
 */
export const getRedactionsByTypeAndStep = async (
  userId: string,
  type?: RedactionType,
  step?: CreationStep
): Promise<{ data: Redaction[] | null; error: any }> => {
  try {
    let query = supabase
      .from('redactions')
      .select('*')
      .eq('user_id', userId);

    if (type) {
      query = query.eq('type_redaction', type);
    }

    if (step) {
      query = query.eq('etape_redaction', step);
    }

    const { data, error } = await query.order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching redactions by type/step:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Unexpected error fetching redactions by type/step:', error);
    return { data: null, error };
  }
}; 