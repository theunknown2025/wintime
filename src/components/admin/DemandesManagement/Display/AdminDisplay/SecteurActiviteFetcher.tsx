import React, { useState, useEffect } from 'react';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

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

interface AdminSecteurData {
  secteur: string;
  description: string;
  autre_secteur?: string;
  updated_at: string;
  admin_user_name: string;
}

interface SecteurActiviteFetcherProps {
  demandeId: string;
}

const SecteurActiviteFetcher: React.FC<SecteurActiviteFetcherProps> = ({ demandeId }) => {
  const [adminData, setAdminData] = useState<AdminSecteurData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchAdminData();
  }, [demandeId]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch ONLY admin modifications (where edited_by IS NOT NULL)
      const { data: adminEditData, error: adminError } = await supabase
        .from('secteur_activite')
        .select(`
          secteur,
          description,
          autre_secteur,
          updated_at,
          edited_by
        `)
        .eq('demande_id', demandeId)
        .not('edited_by', 'is', null)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (adminError && adminError.code !== 'PGRST116') {
        console.error('Error fetching admin edits:', adminError);
        setError('Erreur lors du chargement des modifications administratives');
        return;
      }

      if (adminEditData && adminEditData.edited_by) {
        // Fetch user details
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('first_name, last_name')
          .eq('id', adminEditData.edited_by)
          .single();
          
        const adminUserName = userData && !userError 
          ? `${userData.first_name} ${userData.last_name}`.trim()
          : 'Admin';
        
        setAdminData({
          secteur: adminEditData.secteur,
          description: adminEditData.description,
          autre_secteur: adminEditData.autre_secteur || undefined,
          updated_at: adminEditData.updated_at,
          admin_user_name: adminUserName
        });
      } else {
        setAdminData(null);
      }
    } catch (err) {
      console.error('Error fetching admin secteur data:', err);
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

  if (!adminData) {
    return (
      <div className="text-gray-500 text-sm p-4">
        Aucune modification administrative trouvée.
      </div>
    );
  }

  const secteurName = secteurLabels[adminData.secteur] || adminData.secteur;

  return (
    <div className="grid grid-cols-1 gap-2 text-sm">
      <div>
        <strong>Secteur:</strong> {secteurName}
      </div>
      
      {adminData.autre_secteur && (
        <div>
          <strong>Autre secteur:</strong> {adminData.autre_secteur}
        </div>
      )}
      
      <div>
        <strong>Description:</strong> {adminData.description}
      </div>
      
      <div className="mt-2 pt-2 border-t border-gray-200">
        <div className="text-xs text-blue-600">
          Dernière modification administrative: {formatDate(adminData.updated_at)} par {adminData.admin_user_name}
        </div>
      </div>
    </div>
  );
};

export default SecteurActiviteFetcher; 