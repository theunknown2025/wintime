import { supabase } from '../utils/supabaseClient';

export interface ComplementaryElement {
  id?: string;
  demande_id: string;
  name: string;
  description: string;
  file_path?: string;
}

/**
 * Save complementary elements for a demande
 * @param demande_id The demande ID
 * @param elements Array of complementary elements to save
 * @param accountingService Boolean indicating if the user wants accounting services
 * @returns Object with success status and data or error
 */
export const saveComplementaryElements = async (
  demande_id: string,
  elements: Omit<ComplementaryElement, 'demande_id'>[],
  accountingService: boolean
) => {
  try {
    // First, delete any existing elements for this demande to avoid duplicates
    await supabase
      .from('comp_elements')
      .delete()
      .eq('demande_id', demande_id);

    // Insert new elements if there are any
    if (elements.length > 0) {
      const elementsToInsert = elements.map(element => ({
        demande_id,
        name: element.name,
        description: element.description,
        file_path: element.file_path || ''
      }));

      const { data: insertedElements, error: insertError } = await supabase
        .from('comp_elements')
        .insert(elementsToInsert)
        .select();

      if (insertError) {
        console.error('Error inserting complementary elements:', insertError);
        return { success: false, error: insertError };
      }
    }

    // Save or update accounting service preference
    const { data: existingService, error: checkError } = await supabase
      .from('accounting_services')
      .select('id')
      .eq('demande_id', demande_id)
      .single();

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 is "not found" error code
      console.error('Error checking existing accounting service:', checkError);
      return { success: false, error: checkError };
    }

    let serviceResult;
    if (existingService) {
      // Update existing preference
      serviceResult = await supabase
        .from('accounting_services')
        .update({ 
          wants_service: accountingService,
          updated_at: new Date().toISOString()
        })
        .eq('demande_id', demande_id);
    } else {
      // Insert new preference
      serviceResult = await supabase
        .from('accounting_services')
        .insert({
          demande_id,
          wants_service: accountingService
        });
    }

    if (serviceResult.error) {
      console.error('Error saving accounting service preference:', serviceResult.error);
      return { success: false, error: serviceResult.error };
    }

    return { success: true, data: { message: 'Complementary elements saved successfully' } };
  } catch (error) {
    console.error('Error in saveComplementaryElements:', error);
    return { success: false, error };
  }
};

/**
 * Get complementary elements for a demande
 * @param demande_id The demande ID
 * @returns Object with elements array and accounting service preference
 */
export const getComplementaryElements = async (demande_id: string) => {
  try {
    // Get elements
    const { data: elements, error: elementsError } = await supabase
      .from('comp_elements')
      .select('*')
      .eq('demande_id', demande_id);

    if (elementsError) {
      console.error('Error fetching complementary elements:', elementsError);
      return { success: false, error: elementsError };
    }

    // Get accounting service preference
    const { data: service, error: serviceError } = await supabase
      .from('accounting_services')
      .select('wants_service')
      .eq('demande_id', demande_id)
      .single();

    if (serviceError && serviceError.code !== 'PGRST116') { // PGRST116 is "not found" error code
      console.error('Error fetching accounting service preference:', serviceError);
      return { success: false, error: serviceError };
    }

    return { 
      success: true, 
      data: {
        elements: elements || [],
        accountingService: service ? service.wants_service : null
      }
    };
  } catch (error) {
    console.error('Error in getComplementaryElements:', error);
    return { success: false, error };
  }
};

/**
 * Delete a specific complementary element
 * @param element_id The element ID to delete
 * @returns Success status and error if any
 */
export const deleteComplementaryElement = async (element_id: string) => {
  try {
    const { error } = await supabase
      .from('comp_elements')
      .delete()
      .eq('id', element_id);

    if (error) {
      console.error('Error deleting complementary element:', error);
      return { success: false, error };
    }

    return { success: true };
  } catch (error) {
    console.error('Error in deleteComplementaryElement:', error);
    return { success: false, error };
  }
}; 