import { supabase } from '../utils/supabaseClient';

export const getCompanyInfo = async (demandeId: string) => {
  try {
    const { data, error } = await supabase
      .from('company_info')
      .select('*')
      .eq('demande_id', demandeId)
      .single();

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error fetching company info:', error);
    throw error;
  }
}; 