import React, { useState, useEffect } from 'react';
import { Users, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';

interface Personnel {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  role: 'admin' | 'user';
  created_at: string;
}

interface FetchPersonnelProps {
  onPersonnelFetched: (personnel: Personnel[]) => void;
  onError: (error: string) => void;
  onLoadingChange: (loading: boolean) => void;
}

const FetchPersonnel: React.FC<FetchPersonnelProps> = ({ 
  onPersonnelFetched, 
  onError, 
  onLoadingChange 
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPersonnel = async () => {
    try {
      setLoading(true);
      setError(null);
      onLoadingChange(true);

      const { data, error: fetchError } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (fetchError) {
        throw fetchError;
      }

      onPersonnelFetched(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors du chargement du personnel';
      setError(errorMessage);
      onError(errorMessage);
    } finally {
      setLoading(false);
      onLoadingChange(false);
    }
  };

  useEffect(() => {
    fetchPersonnel();
  }, []);

  const handleRetry = () => {
    fetchPersonnel();
  };

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-center space-x-3 text-red-600">
          <AlertCircle size={24} />
          <div>
            <h3 className="text-lg font-medium">Erreur de chargement</h3>
            <p className="text-sm text-gray-600">{error}</p>
          </div>
        </div>
        <div className="mt-4 flex justify-center">
          <button
            onClick={handleRetry}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <RefreshCw size={16} />
            <span>Réessayer</span>
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-8">
        <div className="flex items-center justify-center space-x-3">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <div>
            <h3 className="text-lg font-medium text-gray-900">Chargement du personnel</h3>
            <p className="text-sm text-gray-600">Récupération des données...</p>
          </div>
        </div>
      </div>
    );
  }

  return null; // This component doesn't render anything when successful
};

export default FetchPersonnel; 