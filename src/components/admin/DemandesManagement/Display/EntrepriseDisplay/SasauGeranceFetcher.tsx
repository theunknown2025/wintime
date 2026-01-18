import React, { useState, useEffect } from 'react';
import { getSasauGeranceByDemandeId } from '../../../../../services/sasauGeranceService';
import { FileText, Download, ExternalLink } from 'lucide-react';

interface SasauGeranceFetcherProps {
  demandeId: string;
}

const SasauGeranceFetcher: React.FC<SasauGeranceFetcherProps> = ({ demandeId }) => {
  const [geranceData, setGeranceData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchGeranceData();
  }, [demandeId]);

  const fetchGeranceData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('=== DEBUG: Fetching SASAU gerance data for demandeId:', demandeId);
      
      // Fetch SASAU specific gérance data
      const { data, error } = await getSasauGeranceByDemandeId(demandeId);
      if (error) throw error;
      
      console.log('=== DEBUG: Fetched SASAU gerance data:', data);
      console.log('=== DEBUG: Personnes physiques:', data?.personnesPhysiques);
      console.log('=== DEBUG: Personnes morales:', data?.personnesMorales);
      
      setGeranceData(data);
    } catch (err) {
      console.error('Error fetching SASAU gérance data:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const renderFileLink = (fileUrl: string | null, fileName: string, bucketType: string) => {
    if (!fileUrl) return <span className="text-gray-400">Non fourni</span>;
    
    // Clean the URL if it has malformed parts
    let cleanUrl = fileUrl;
    if (fileUrl.includes('blob:http://localhost')) {
      // Extract just the Supabase part
      const supabaseMatch = fileUrl.match(/(https:\/\/[^\/]+\.supabase\.co\/[^"]+)/);
      cleanUrl = supabaseMatch ? supabaseMatch[1] : fileUrl;
    }
    
    return (
      <div className="flex items-center space-x-2">
        <FileText className="h-4 w-4 text-blue-500" />
        <a
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline flex items-center space-x-1"
        >
          <span>{fileName}</span>
          <ExternalLink className="h-3 w-3" />
        </a>
        <button
          onClick={() => window.open(cleanUrl, '_blank')}
          className="text-gray-500 hover:text-gray-700"
          title="Télécharger"
        >
          <Download className="h-3 w-3" />
        </button>
      </div>
    );
  };

  const renderPersonnePhysique = (personne: any, index: number) => (
    <div key={personne.id || index} className="border-l-4 border-blue-300 pl-4 mb-4 bg-blue-50 p-3 rounded-r">
      <div className="font-medium text-blue-800 mb-2">
        👤 Personne Physique {index + 1} - {personne.nom || 'N/A'} {personne.prenom || 'N/A'}
      </div>
      
      <div className="text-sm space-y-2">
        <div><strong>Type d'identité:</strong> {personne.typeIdentite || personne.type_identite || 'N/A'}</div>
        <div><strong>Numéro d'identité:</strong> {personne.numeroIdentite || personne.numero_identite || 'N/A'}</div>
        <div><strong>Date de validité:</strong> {personne.dateValidite || personne.date_validite || 'N/A'}</div>
        <div><strong>Adresse:</strong> {personne.adressePostale || personne.adresse_postale || 'N/A'}</div>
        <div><strong>Rôle:</strong> {personne.role || 'N/A'}</div>
        <div><strong>Est président:</strong> {personne.is_president ? 'Oui' : 'Non'}</div>
      </div>

      {/* Files section */}
      <div className="mt-3 pt-3 border-t border-blue-200">
        <h4 className="font-medium text-blue-700 mb-2">📁 Documents:</h4>
        <div className="space-y-2 text-sm">
          <div>
            <strong>Pièce d'identité:</strong>{' '}
            {renderFileLink(personne.piece_identite_url, 'Pièce d\'identité', 'sasau-gerance-cin')}
          </div>
          <div>
            <strong>Justificatif d'adresse:</strong>{' '}
            {renderFileLink(personne.justificatif_adresse_url, 'Justificatif d\'adresse', 'sasau-gerance-adress')}
          </div>
        </div>
      </div>
    </div>
  );

  const renderPersonneMorale = (personne: any, index: number) => (
    <div key={personne.id || index} className="border-l-4 border-green-300 pl-4 mb-4 bg-green-50 p-3 rounded-r">
      <div className="font-medium text-green-800 mb-2">
        🏢 Personne Morale {index + 1} - {personne.nomSociete || personne.nom_societe || 'N/A'}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <div className="space-y-2">
          <div><strong>Activité:</strong> {personne.activiteSociete || personne.activite_societe || 'N/A'}</div>
          <div><strong>Nombre de parts:</strong> {personne.nombreParts || personne.nombre_parts || 'N/A'}</div>
          <div><strong>Est président:</strong> {personne.estPresident || personne.est_president ? 'Oui' : 'Non'}</div>
        </div>
        
        <div className="space-y-2">
          <div className="font-medium text-green-700">Représentant légal:</div>
          <div><strong>Nom:</strong> {personne.representantLegal?.nomPrenom || personne.representant_nom_prenom || 'N/A'}</div>
          <div><strong>Type d'identité:</strong> {personne.representantLegal?.typeIdentite || personne.representant_type_identite || 'N/A'}</div>
          <div><strong>Numéro d'identité:</strong> {personne.representantLegal?.numeroIdentite || personne.representant_numero_identite || 'N/A'}</div>
          <div><strong>Adresse:</strong> {personne.representantLegal?.adressePostale || personne.representant_adresse_postale || 'N/A'}</div>
        </div>
      </div>

      {/* Files section */}
      <div className="mt-3 pt-3 border-t border-green-200">
        <h4 className="font-medium text-green-700 mb-2">📁 Documents:</h4>
        <div className="space-y-2 text-sm">
          <div>
            <strong>Extrait registre de commerce:</strong>{' '}
            {renderFileLink(personne.extrait_registre_url, 'Registre de commerce', 'sasau-gerance-registre')}
          </div>
          <div>
            <strong>Statuts de la société:</strong>{' '}
            {renderFileLink(personne.statut_societe_url, 'Statuts société', 'sasau-gerance-statut')}
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center p-6">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        <span className="ml-2 text-blue-600">Chargement de la gérance SASAU...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-500 text-sm p-4 bg-red-50 border border-red-200 rounded">
        <div className="font-medium">Erreur de chargement:</div>
        <div>{error}</div>
      </div>
    );
  }

  if (!geranceData) {
    return (
      <div className="text-gray-500 text-sm bg-gray-50 p-4 rounded border">
        <div className="flex items-center space-x-2">
          <FileText className="h-4 w-4" />
          <span>Aucune information de gérance SASAU disponible.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with SASAU type */}
      <div className="bg-blue-100 p-3 rounded border-l-4 border-blue-500">
        <div className="font-medium text-blue-800">🏢 SASAU - Société par Actions Simplifiée Associé Unique</div>
        <div className="text-sm text-blue-600 mt-1">
          Structure: Associé unique • Type: SAS unipersonnelle
        </div>
      </div>

      {/* Basic information */}
      <div className="bg-white p-4 rounded border space-y-2 text-sm">
        <h3 className="font-medium text-gray-800 border-b pb-1">ℹ️ Informations générales</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div><strong>Membres non actionnaires:</strong> {geranceData.has_membres_non_actionnaires ? 'Oui' : 'Non'}</div>
          <div><strong>Nombre de personnes physiques:</strong> {geranceData.nombre_personnes_physiques || 0}</div>
          <div><strong>Nombre de personnes morales:</strong> {geranceData.nombre_personnes_morales || 0}</div>
        </div>
      </div>

      {/* Physical persons in management */}
      {geranceData.personnesPhysiques && geranceData.personnesPhysiques.length > 0 && (
        <div>
          <h3 className="font-medium text-blue-800 mb-3 flex items-center space-x-2">
            <span>👥 Direction - Personnes physiques ({geranceData.personnesPhysiques.length})</span>
          </h3>
          <div className="space-y-3">
            {geranceData.personnesPhysiques.map((personne: any, index: number) => 
              renderPersonnePhysique(personne, index)
            )}
          </div>
        </div>
      )}

      {/* Legal entities in management */}
      {geranceData.personnesMorales && geranceData.personnesMorales.length > 0 && (
        <div>
          <h3 className="font-medium text-green-800 mb-3 flex items-center space-x-2">
            <span>🏢 Direction - Personnes morales ({geranceData.personnesMorales.length})</span>
          </h3>
          <div className="space-y-3">
            {geranceData.personnesMorales.map((personne: any, index: number) => 
              renderPersonneMorale(personne, index)
            )}
          </div>
        </div>
      )}

      {/* No data messages */}
      {(!geranceData.personnesPhysiques || geranceData.personnesPhysiques.length === 0) && 
       (!geranceData.personnesMorales || geranceData.personnesMorales.length === 0) && (
        <div className="text-gray-500 bg-gray-50 p-4 rounded border text-center">
          <div className="text-gray-400 mb-1">📋</div>
          <div>Aucun membre de direction enregistré pour cette SASAU.</div>
        </div>
      )}

      {/* Summary footer */}
      <div className="bg-blue-50 p-3 rounded border border-blue-200 text-sm">
        <div className="text-blue-700 font-medium">📊 Résumé:</div>
        <div className="text-blue-600 mt-1">
          Cette SASAU comprend {geranceData.nombre_personnes_physiques || 0} personne(s) physique(s) 
          et {geranceData.nombre_personnes_morales || 0} personne(s) morale(s) dans sa direction.
          {geranceData.has_membres_non_actionnaires && " Inclut des membres non actionnaires."}
        </div>
      </div>
    </div>
  );
};

export default SasauGeranceFetcher; 