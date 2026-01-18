import type { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../../utils/supabaseClient';
import { getSession } from 'next-auth/react';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow POST method
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Get the demande ID from the URL
    const { id } = req.query;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: 'Invalid demande ID' });
    }

    // Get the current user from the session
    const session = await getSession({ req });
    if (!session || !session.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Get the demande from the database to verify ownership
    const { data: demande, error: demandeError } = await supabase
      .from('demandes')
      .select('user_id')
      .eq('id', id)
      .single();

    if (demandeError) {
      console.error('Error fetching demande:', demandeError);
      return res.status(500).json({ message: 'Error fetching demande' });
    }

    if (!demande) {
      return res.status(404).json({ message: 'Demande not found' });
    }

    // Verify that the current user owns this demande
    if (demande.user_id !== session.user.id) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    // Get the request body
    const { complementary_elements, accounting_service } = req.body;

    // Validate input
    if (accounting_service === undefined) {
      return res.status(400).json({ message: 'Accounting service preference is required' });
    }

    // Delete existing complementary elements for this demande
    const { error: deleteError } = await supabase
      .from('comp_elements')
      .delete()
      .eq('demande_id', id);

    if (deleteError) {
      console.error('Error deleting existing complementary elements:', deleteError);
      return res.status(500).json({ message: 'Error removing existing elements' });
    }

    // Insert new complementary elements if any are provided
    if (complementary_elements && complementary_elements.length > 0) {
      const elementsToInsert = complementary_elements.filter(
        (elem: any) => elem.name.trim() !== ''
      ).map((elem: any) => ({
        demande_id: id,
        name: elem.name,
        description: elem.description || '',
        file_path: elem.file_path || ''
      }));

      if (elementsToInsert.length > 0) {
        const { error: insertError } = await supabase
          .from('comp_elements')
          .insert(elementsToInsert);

        if (insertError) {
          console.error('Error inserting complementary elements:', insertError);
          return res.status(500).json({ message: 'Error saving complementary elements' });
        }
      }
    }

    // Check if accounting service preference already exists
    const { data: existingService, error: serviceCheckError } = await supabase
      .from('accounting_services')
      .select('id')
      .eq('demande_id', id)
      .single();

    if (serviceCheckError && serviceCheckError.code !== 'PGRST116') {
      console.error('Error checking existing accounting service:', serviceCheckError);
      return res.status(500).json({ message: 'Error checking accounting service' });
    }

    // Save or update the accounting service preference
    let serviceResult;
    if (existingService) {
      serviceResult = await supabase
        .from('accounting_services')
        .update({
          wants_service: accounting_service,
          updated_at: new Date().toISOString()
        })
        .eq('demande_id', id);
    } else {
      serviceResult = await supabase
        .from('accounting_services')
        .insert({
          demande_id: id,
          wants_service: accounting_service
        });
    }

    if (serviceResult.error) {
      console.error('Error saving accounting service preference:', serviceResult.error);
      return res.status(500).json({ message: 'Error saving accounting service preference' });
    }

    // Update the demande status to indicate step 7 is complete
    const { error: updateError } = await supabase
      .from('demandes')
      .update({ step7_completed: true, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (updateError) {
      console.error('Error updating demande status:', updateError);
      return res.status(500).json({ message: 'Error updating demande status' });
    }

    // Return success
    return res.status(200).json({
      message: 'Complementary elements saved successfully',
      step: 7
    });
  } catch (error) {
    console.error('Error in step7 handler:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
} 