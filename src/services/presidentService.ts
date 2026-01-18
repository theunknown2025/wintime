import { supabase } from '../utils/supabaseClient';

interface PersonneMoralePresident {
  id: string;
  nom_societe: string;
  numero_rc: string;
  activite: string;
  representant_nom: string;
  representant_prenom: string;
  representant_nationalite: string;
  representant_date_naissance: string;
  representant_lieu_naissance: string;
  representant_type_identite: string;
  representant_numero_identite: string;
  representant_date_validite: string;
  representant_adresse_postale: string;
  type: 'morale';
}

interface PersonnePhysiquePresident {
  id: string;
  nom: string;
  prenom: string;
  nationalite: string;
  date_naissance: string;
  lieu_naissance: string;
  type_identite: string;
  numero_identite: string;
  date_validite: string;
  adresse_postale: string;
  role: string;
  type: 'physique';
}

type PresidentInfo = PersonneMoralePresident | PersonnePhysiquePresident;

export const getPresidentInfo = async (demandeId: string): Promise<PresidentInfo | null> => {
  try {
    // Check sas_personne_morale_actionnaires first
    const { data: moralePresident, error: moraleError } = await supabase
      .from('sas_personne_morale_actionnaires')
      .select('*')
      .eq('demande_id', demandeId)
      .eq('is_president', true)
      .single();

    if (moraleError && moraleError.code !== 'PGRST116') throw moraleError;

    if (moralePresident) {
      return {
        ...moralePresident,
        type: 'morale'
      };
    }

    // If no moral president found, check sas_personne_physique_actionnaires
    const { data: physiquePresident, error: physiqueError } = await supabase
      .from('sas_personne_physique_actionnaires')
      .select('*')
      .eq('demande_id', demandeId)
      .eq('is_president', true)
      .single();

    if (physiqueError && physiqueError.code !== 'PGRST116') throw physiqueError;

    if (physiquePresident) {
      return {
        ...physiquePresident,
        type: 'physique'
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching president info:', error);
    throw error;
  }
}; 