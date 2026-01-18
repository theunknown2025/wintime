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

interface AdminEdit {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  updated_at: string;
  admin_user_name: string;
}

interface ClientInfoFetcherProps {
  userId: string;
  demandeId: string;
  createdAt: string;
}

const ClientInfoFetcher: React.FC<ClientInfoFetcherProps> = ({ userId, demandeId, createdAt }) => {
  const [originalInfo, setOriginalInfo] = useState<ClientInfo | null>(null);
  const [adminEdit, setAdminEdit] = useState<AdminEdit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchData();
  }, [userId, demandeId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch original client info
      const { data: originalData, error: originalError } = await supabase
        .from('users')
        .select('first_name, last_name, email, phone')
        .eq('id', userId)
        .single();

      if (originalError) throw originalError;

      setOriginalInfo({
        ...originalData,
        created_at: createdAt
      });

      // Fetch admin edits
      const { data: adminData, error: adminError } = await supabase
        .from('demande_admin_edits')
        .select(`
          first_name,
          last_name,
          email,
          phone,
          updated_at,
          admin_users!inner(full_name)
        `)
        .eq('demande_id', demandeId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (adminError && adminError.code !== 'PGRST116') {
        console.warn('Error fetching admin edits:', adminError);
      }

      if (adminData) {
        setAdminEdit({
          first_name: adminData.first_name,
          last_name: adminData.last_name,
          email: adminData.email,
          phone: adminData.phone,
          updated_at: adminData.updated_at,
          admin_user_name: (adminData.admin_users as any)?.full_name || 'Admin'
        });
      }
    } catch (err) {
      console.error('Error fetching client info:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const getDisplayValue = (field: keyof Omit<ClientInfo, 'created_at'>) => {
    return adminEdit?.[field] ?? originalInfo?.[field] ?? '';
  };

  const isEdited = (field: keyof Omit<ClientInfo, 'created_at'>) => {
    return adminEdit?.[field] !== undefined && adminEdit[field] !== null;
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

  if (!originalInfo) {
    return (
      <div className="text-gray-500 text-sm p-4">
        Aucune information client disponible.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2 text-sm">
      <div>
        <strong>Nom:</strong> {getDisplayValue('first_name')} {getDisplayValue('last_name')}
        {(isEdited('first_name') || isEdited('last_name')) && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      
      <div>
        <strong>Email:</strong> {getDisplayValue('email')}
        {isEdited('email') && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      
      <div>
        <strong>Téléphone:</strong> {getDisplayValue('phone')}
        {isEdited('phone') && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      
      <div><strong>Date de création:</strong> {formatDate(originalInfo.created_at)}</div>
      
      {adminEdit && (
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="text-xs text-blue-600">
            Dernière modification administrative: {formatDate(adminEdit.updated_at)} par {adminEdit.admin_user_name}
          </div>
        </div>
      )}
    </div>
  );
};

export default ClientInfoFetcher; 