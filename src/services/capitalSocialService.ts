import { supabase } from '../utils/supabaseClient';

export const getCapitalSocial = async (demandeId: string) => {
  try {
    // First, try to get capital social from SAS tables (for SAS/SASAU forms)
    const { data: sasPhysiqueData, error: sasPhysiqueError } = await supabase
      .from('sas_personne_physique_actionnaires')
      .select('capital_social')
      .eq('demande_id', demandeId)
      .limit(1)
      .single();

    // If we found data in SAS physique table and no error (or just "no rows" error)
    if (!sasPhysiqueError && sasPhysiqueData?.capital_social) {
      return {
        montant: sasPhysiqueData.capital_social
      };
    }

    // If no data in SAS physique table, try SASAU table
    const { data: sasauData, error: sasauError } = await supabase
      .from('sasau_actionnaires')
      .select('capital_social')
      .eq('demande_id', demandeId)
      .single();

    if (!sasauError && sasauData?.capital_social) {
      return {
        montant: sasauData.capital_social
      };
    }

    // If no data in SAS tables, try SARLAU table
    const { data: sarlauData, error: sarlauError } = await supabase
      .from('sarlau_associes')
      .select('capital_social')
      .eq('demande_id', demandeId)
      .single();

    if (!sarlauError && sarlauData?.capital_social) {
      return {
        montant: sarlauData.capital_social
      };
    }

    // Fall back to the main demandes table (for SARL with multiple associés)
    const { data: demandeData, error: demandeError } = await supabase
      .from('demandes')
      .select('capital_social')
      .eq('id', demandeId)
      .single();

    if (demandeError) {
      // Only throw error if it's not a "no rows" error
      if (demandeError.code !== 'PGRST116') {
        throw demandeError;
      }
    }

    return {
      montant: demandeData?.capital_social || 0
    };
  } catch (error) {
    console.error('Error fetching capital social:', error);
    // Return 0 instead of throwing to prevent component crashes
    return {
      montant: 0
    };
  }
};

export const saveCapitalSocial = async (demandeId: string, capitalSocial: number) => {
  try {
    // Update capital social in the demandes table
    const { error } = await supabase
      .from('demandes')
      .update({ 
        capital_social: capitalSocial,
        updated_at: new Date().toISOString()
      })
      .eq('id', demandeId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error saving capital social:', error);
    throw error;
  }
}; 