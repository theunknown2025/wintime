import React, { useState, useEffect } from 'react';
import { getComplementaryElements } from '../../../../../services/complementaryElementsService';

interface ComplementaryElementsFetcherProps {
  demandeId: string;
}

const ComplementaryElementsFetcher: React.FC<ComplementaryElementsFetcherProps> = ({ demandeId }) => {
  const [complementaryData, setComplementaryData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchComplementaryElements();
  }, [demandeId]);

  const fetchComplementaryElements = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await getComplementaryElements(demandeId);
      
      if (!result.success) throw result.error;

      setComplementaryData(result.data);
    } catch (err) {
      console.error('Error fetching complementary elements:', err);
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

  if (!complementaryData) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information disponible.
      </div>
    );
  }

  return (
    <div className="text-sm space-y-3">
      {/* Elements count */}
      <div><strong>Nombre d'éléments:</strong> {complementaryData.elements?.length || 0}</div>
      
      {/* Service comptable */}
      <div><strong>Service comptable:</strong> {complementaryData.accountingService ? 'Oui' : 'Non'}</div>

      {/* List of elements */}
      {complementaryData.elements && complementaryData.elements.length > 0 && (
        <div>
          <div className="font-medium mb-2">Éléments complémentaires:</div>
          <ul className="list-disc list-inside ml-4 space-y-1">
            {complementaryData.elements.map((element: any, index: number) => (
              <li key={index} className="text-sm">
                <strong>{element.name}:</strong> {element.description}
                {element.file_path && (
                  <div className="text-gray-600 ml-4 text-xs">Fichier: {element.file_path}</div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {complementaryData.elements?.length === 0 && (
        <div className="text-gray-500">Aucun élément complémentaire enregistré.</div>
      )}
    </div>
  );
};

export default ComplementaryElementsFetcher; 