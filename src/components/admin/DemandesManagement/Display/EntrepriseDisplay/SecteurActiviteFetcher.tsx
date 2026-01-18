import React, { useState, useEffect } from 'react';
import { supabase } from '../../../../../utils/supabaseClient';

// Mapping for secteur labels
const secteurLabels: Record<string, string> = {
  'e-commerce': 'E-commerce',
  'import-export': 'Import & Export',
  'alimentation-restauration': 'Alimentation & Restauration',
  'consultants': 'Consultants',
  'information-web': 'Information & Web',
  'automobile-transport': 'Automobile & Transport',
  'commerce': 'Commerce',
  'services-entreprises': 'Services aux entreprises',
  'autres': 'Autres'
};

interface SecteurActiviteData {
  secteur: string;
  description: string;
  autre_secteur?: string;
}

interface SecteurActiviteFetcherProps {
  demandeId: string;
}

const SecteurActiviteFetcher: React.FC<SecteurActiviteFetcherProps> = ({ demandeId }) => {
  const [secteurData, setSecteurData] = useState<SecteurActiviteData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOriginalSecteurActivite();
  }, [demandeId]);

  const fetchOriginalSecteurActivite = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch ONLY original enterprise records (where edited_by IS NULL)
      const { data: originalData, error: originalError } = await supabase
        .from('secteur_activite')
        .select('secteur, description, autre_secteur')
        .eq('demande_id', demandeId)
        .is('edited_by', null)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (originalError && originalError.code !== 'PGRST116') {
        console.error('Error fetching original secteur data:', originalError);
        setError('Erreur lors du chargement des données entreprise');
        return;
      }

      if (originalData) {
        setSecteurData({
          secteur: originalData.secteur,
          description: originalData.description,
          autre_secteur: originalData.autre_secteur || undefined
        });
      } else {
        setSecteurData(null);
      }
    } catch (err) {
      console.error('Error fetching enterprise secteur data:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-4">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-500 text-sm p-4">
        Erreur: {error}
      </div>
    );
  }

  if (!secteurData) {
    return (
      <div className="text-gray-500 text-sm p-4">
        Aucune information entreprise disponible.
      </div>
    );
  }

  const secteurName = secteurLabels[secteurData.secteur] || secteurData.secteur;

  return (
    <div className="grid grid-cols-1 gap-2 text-sm">
      <div><strong>Secteur:</strong> {secteurName}</div>
      {secteurData.autre_secteur && (
        <div><strong>Autre secteur:</strong> {secteurData.autre_secteur}</div>
      )}
      <div><strong>Description:</strong> {secteurData.description}</div>
    </div>
  );
};

export default SecteurActiviteFetcher; 