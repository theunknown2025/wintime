import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { demandeService } from '../../../utils/demandeService';
import VersionEntreprise from '../../admin/DemandesManagement/Display/EntrepriseDisplay/VersionEntreprise';
import UnifiedDemandeSections from '../../admin/DemandesManagement/Display/UnifiedDemandeSections';

interface DemandeDetailsModalProps {
  demandeId: string;
  isOpen: boolean;
  onClose: () => void;
}

interface DemandeDetails {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure: string;
  meeting_date: string | null;
  city: string;
  timeframe: string;
  status: string;
  step: string;
  created_at: string;
  updated_at: string;
  capital_social: number | null;
  step7_completed: boolean;
  edited_by: string | null;
  users?: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
  secteurActivite?: any;
  complementaryElements?: any;
  associes?: any;
  actionnaires?: any;
  gerance?: any;
  president?: any;
  documentCreation?: {
    has_certificate: boolean;
    certificate_file?: string;
    company_names: string[];
    location_type: 'domiciliation' | 'bail';
    domiciliation_trust_us: boolean;
    domiciliation_file?: string;
    bail_assistance: boolean;
    bail_file?: string;
  };
}

const DemandeDetailsModal: React.FC<DemandeDetailsModalProps> = ({ demandeId, isOpen, onClose }) => {
  const [demande, setDemande] = useState<DemandeDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accordionValue, setAccordionValue] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen && demandeId) {
      fetchDemandeDetails();
    } else {
      // Reset state when modal closes
      setDemande(null);
      setError(null);
      setAccordionValue([]);
    }
  }, [isOpen, demandeId]);

  const fetchDemandeDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      const { demande: fetchedDemande, error: fetchError } = await demandeService.getDemandeById(demandeId);

      if (fetchError || !fetchedDemande) {
        throw new Error(fetchError?.message || 'Impossible de charger les détails de la demande');
      }

      // Transform the demande to match the expected format
      const demandeDetails: DemandeDetails = {
        id: fetchedDemande.id,
        user_id: fetchedDemande.user_id,
        forme_juridique: fetchedDemande.forme_juridique || '',
        structure: fetchedDemande.structure || '',
        meeting_date: fetchedDemande.meeting_date || null,
        city: fetchedDemande.city || '',
        timeframe: fetchedDemande.timeframe || '',
        status: fetchedDemande.status || 'draft',
        step: fetchedDemande.step || '',
        created_at: fetchedDemande.created_at || new Date().toISOString(),
        updated_at: fetchedDemande.updated_at || new Date().toISOString(),
        capital_social: fetchedDemande.capital_social || null,
        step7_completed: fetchedDemande.step7_completed || false,
        edited_by: fetchedDemande.edited_by || null,
      };

      setDemande(demandeDetails);
    } catch (err) {
      console.error('Error fetching demande details:', err);
      setError(err instanceof Error ? err.message : 'Une erreur est survenue lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-10 mx-auto p-5 border w-11/12 md:w-4/5 lg:w-3/4 xl:w-2/3 shadow-lg rounded-md bg-white max-h-[90vh] overflow-y-auto">
        <div className="mt-3">
          {/* Modal Header */}
          <div className="flex items-center justify-between pb-4 border-b sticky top-0 bg-white z-10">
            <h3 className="text-xl font-semibold text-gray-900">
              Détails de la demande
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Fermer"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Modal Content */}
          <div className="mt-6">
            {loading && (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 p-4 rounded-lg">
                <p className="text-red-700">{error}</p>
              </div>
            )}

            {!loading && !error && demande && (
              <>
                <VersionEntreprise
                  demande={demande}
                  accordionValue={accordionValue}
                  onAccordionValueChange={setAccordionValue}
                />
                <UnifiedDemandeSections
                  demande={demande}
                  accordionValue={accordionValue}
                  onAccordionValueChange={setAccordionValue}
                  showHeader={false}
                />
              </>
            )}
          </div>

          {/* Modal Footer */}
          <div className="mt-6 flex justify-end pt-4 border-t">
            <button
              onClick={onClose}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemandeDetailsModal;

