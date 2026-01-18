import React, { useState, useEffect } from 'react';
import { getComplementaryElements } from '../../../../../services/complementaryElementsService';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface ComplementaryElement {
  id?: string;
  name: string;
  description: string;
  file_path?: string;
}

interface ComplementaryData {
  elements: ComplementaryElement[];
  accountingService: boolean | null;
}

interface AdminEdit {
  elements?: ComplementaryElement[];
  accountingService?: boolean;
  updated_at: string;
  admin_user_name: string;
}

interface ComplementaryElementsFetcherProps {
  demandeId: string;
}

const ComplementaryElementsFetcher: React.FC<ComplementaryElementsFetcherProps> = ({ demandeId }) => {
  const [originalData, setOriginalData] = useState<ComplementaryData | null>(null);
  const [adminEdit, setAdminEdit] = useState<AdminEdit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchData();
  }, [demandeId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch original complementary elements data
      const result = await getComplementaryElements(demandeId);
      
      if (!result.success) throw result.error;

      setOriginalData(result.data || null);

      // Fetch admin edits for elements
      const { data: adminElements, error: elementsError } = await supabase
        .from('comp_elements')
        .select(`
          id,
          name,
          description,
          file_path,
          updated_at,
          admin_users!inner(full_name)
        `)
        .eq('demande_id', demandeId)
        .not('edited_by', 'is', null)
        .order('updated_at', { ascending: false });

      // Fetch admin edits for accounting service
      const { data: adminService, error: serviceError } = await supabase
        .from('accounting_services')
        .select(`
          wants_service,
          updated_at,
          admin_users!inner(full_name)
        `)
        .eq('demande_id', demandeId)
        .not('edited_by', 'is', null)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Determine the latest admin edit
      let latestAdminEdit: AdminEdit | null = null;
      
      if (adminElements && adminElements.length > 0 && adminService) {
        // Compare dates to find the latest edit
        const elementsDate = new Date(adminElements[0].updated_at);
        const serviceDate = new Date(adminService.updated_at);
        
        if (elementsDate > serviceDate) {
          latestAdminEdit = {
            elements: adminElements.map(el => ({
              id: el.id,
              name: el.name,
              description: el.description,
              file_path: el.file_path
            })),
            updated_at: adminElements[0].updated_at,
            admin_user_name: (adminElements[0].admin_users as any)?.full_name || 'Admin'
          };
        } else {
          latestAdminEdit = {
            accountingService: adminService.wants_service,
            updated_at: adminService.updated_at,
            admin_user_name: (adminService.admin_users as any)?.full_name || 'Admin'
          };
        }
      } else if (adminElements && adminElements.length > 0) {
        latestAdminEdit = {
          elements: adminElements.map(el => ({
            id: el.id,
            name: el.name,
            description: el.description,
            file_path: el.file_path
          })),
          updated_at: adminElements[0].updated_at,
          admin_user_name: (adminElements[0].admin_users as any)?.full_name || 'Admin'
        };
      } else if (adminService) {
        latestAdminEdit = {
          accountingService: adminService.wants_service,
          updated_at: adminService.updated_at,
          admin_user_name: (adminService.admin_users as any)?.full_name || 'Admin'
        };
      }

      setAdminEdit(latestAdminEdit);
    } catch (err) {
      console.error('Error fetching complementary elements:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const getDisplayElements = () => {
    return adminEdit?.elements ?? originalData?.elements ?? [];
  };

  const getDisplayAccountingService = () => {
    return adminEdit?.accountingService ?? originalData?.accountingService ?? false;
  };

  const isElementsEdited = () => {
    return adminEdit?.elements !== undefined;
  };

  const isAccountingServiceEdited = () => {
    return adminEdit?.accountingService !== undefined;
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

  if (!originalData) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information disponible.
      </div>
    );
  }

  const displayElements = getDisplayElements();
  const displayAccountingService = getDisplayAccountingService();

  return (
    <div className="text-sm space-y-3">
      {/* Elements count */}
      <div>
        <strong>Nombre d'éléments:</strong> {displayElements.length}
        {isElementsEdited() && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      
      {/* Service comptable */}
      <div>
        <strong>Service comptable:</strong> {displayAccountingService ? 'Oui' : 'Non'}
        {isAccountingServiceEdited() && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>

      {/* List of elements */}
      {displayElements && displayElements.length > 0 && (
        <div>
          <div className="font-medium mb-2">
            Éléments complémentaires:
            {isElementsEdited() && (
              <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
              </span>
            )}
          </div>
          <ul className="list-disc list-inside ml-4 space-y-1">
            {displayElements.map((element: ComplementaryElement, index: number) => (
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

      {displayElements.length === 0 && (
        <div className="text-gray-500">Aucun élément complémentaire enregistré.</div>
      )}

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

export default ComplementaryElementsFetcher; 