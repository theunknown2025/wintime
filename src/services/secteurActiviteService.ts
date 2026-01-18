import { supabase } from '../utils/supabaseClient';

export interface SecteurActivite {
  id?: string;
  demande_id: string;
  secteur: string;
  autre_secteur?: string | null;
  description: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Get secteur d'activité data for a specific demande
 */
export const getSecteurActivite = async (demandeId: string): Promise<SecteurActivite | null> => {
  const { data, error } = await supabase
    .from('secteur_activite')
    .select('*')
    .eq('demande_id', demandeId)
    .single();
    
  if (error) {
    if (error.code === 'PGRST116') { // No rows returned
      return null;
    }
    throw error;
  }
  
  return data;
};

/**
 * Save or update secteur d'activité data
 */
export const saveSecteurActivite = async (data: SecteurActivite): Promise<SecteurActivite> => {
  // Check if record exists
  const { data: existingData, error: checkError } = await supabase
    .from('secteur_activite')
    .select('id')
    .eq('demande_id', data.demande_id);
    
  if (checkError) throw checkError;
  
  if (existingData && existingData.length > 0) {
    // Update existing record
    const { data: updatedData, error: updateError } = await supabase
      .from('secteur_activite')
      .update({
        secteur: data.secteur,
        autre_secteur: data.secteur === 'autres' ? data.autre_secteur : null,
        description: data.description,
        updated_at: new Date().toISOString()
      })
      .eq('demande_id', data.demande_id)
      .select()
      .single();
      
    if (updateError) throw updateError;
    return updatedData;
  } else {
    // Insert new record
    const { data: newData, error: insertError } = await supabase
      .from('secteur_activite')
      .insert({
        demande_id: data.demande_id,
        secteur: data.secteur,
        autre_secteur: data.secteur === 'autres' ? data.autre_secteur : null,
        description: data.description
      })
      .select()
      .single();
      
    if (insertError) throw insertError;
    return newData;
  }
};

/**
 * Delete secteur d'activité data for a specific demande
 */
export const deleteSecteurActivite = async (demandeId: string): Promise<void> => {
  const { error } = await supabase
    .from('secteur_activite')
    .delete()
    .eq('demande_id', demandeId);
    
  if (error) throw error;
}; 