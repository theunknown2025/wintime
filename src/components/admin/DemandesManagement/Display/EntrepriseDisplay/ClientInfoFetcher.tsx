import React, { useState, useEffect } from 'react';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ClientInfo {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  created_at: string;
}

interface ClientInfoFetcherProps {
  userId: string;
  createdAt: string;
}

const ClientInfoFetcher: React.FC<ClientInfoFetcherProps> = ({ userId, createdAt }) => {
  const [clientInfo, setClientInfo] = useState<ClientInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchClientInfo();
  }, [userId]);

  const fetchClientInfo = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('users')
        .select('first_name, last_name, email, phone')
        .eq('id', userId)
        .single();

      if (error) throw error;

      setClientInfo({
        ...data,
        created_at: createdAt
      });
    } catch (err) {
      console.error('Error fetching client info:', err);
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

  if (!clientInfo) {
    return (
      <div className="text-gray-500 text-sm p-4">
        Aucune information client disponible.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2 text-sm">
      <div><strong>Nom:</strong> {clientInfo.first_name} {clientInfo.last_name}</div>
      <div><strong>Email:</strong> {clientInfo.email}</div>
      <div><strong>Téléphone:</strong> {clientInfo.phone}</div>
      <div><strong>Date de création:</strong> {formatDate(clientInfo.created_at)}</div>
    </div>
  );
};

export default ClientInfoFetcher; 