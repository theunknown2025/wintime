import type { NextApiRequest, NextApiResponse } from 'next';
import { supabase } from '../../../../utils/supabaseClient';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Only allow GET method for summary data
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Get the demande ID from the URL
    const { id } = req.query;
    
    if (!id || typeof id !== 'string') {
      return res.status(400).json({ message: 'Invalid demande ID' });
    }

    // Get the demande from the database
    const { data: demande, error: demandeError } = await supabase
      .from('demandes')
      .select('user_id, forme_juridique, city, status')
      .eq('id', id)
      .single();

    if (demandeError) {
      console.error('Error fetching demande:', demandeError);
      return res.status(500).json({ message: 'Error fetching demande' });
    }

    if (!demande) {
      return res.status(404).json({ message: 'Demande not found' });
    }

    // Get document creation info for summary
    const { data: documentCreation, error: docError } = await supabase
      .from('document_creation')
      .select('location_type, domiciliation_trust_us, bail_assistance')
      .eq('demande_id', id)
      .single();

    // Return summary information
    return res.status(200).json({
      message: 'Demande summary retrieved successfully',
      demande: {
        id,
        forme_juridique: demande.forme_juridique,
        city: demande.city,
        status: demande.status,
        document_creation: documentCreation
      },
      step: 8
    });
  } catch (error) {
    console.error('Error in step8 handler:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
} 