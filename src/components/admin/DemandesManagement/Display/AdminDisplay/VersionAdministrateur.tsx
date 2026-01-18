import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Eye, Edit2 } from 'lucide-react';
import { Button } from '../../../../ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../../ui/accordion';
import { supabase } from '../../../../../utils/supabaseClient';
import { fileUploadService } from '../../../../../utils/fileUploadService';
import SasActionnairesFetcher from './SasActionnairesFetcher';
import SasauActionnairesFetcher from './SasauActionnairesFetcher';
import SarlActionnairesFetcher from './SarlActionnairesFetcher';
import SarlauActionnairesFetcher from './SarlauActionnairesFetcher';
import GeranceFetcher from './GeranceFetcher';
import SasauGeranceFetcher from './SasauGeranceFetcher';
import SecteurActiviteFetcher from './SecteurActiviteFetcher';
import FromeJuridiqueEdit from './AdminVersionEdit/FromeJuridiqueEdit';
import InfoCreationEdit from './AdminVersionEdit/InfoCreationEdit';
import SecteurActiviteEdit from './AdminVersionEdit/SecteurActiviteEdit';
import DocCreaEdit from './AdminVersionEdit/DocCreaEdit';
import DocumentCreationFetcher from './DocumentCreationFetcher';
import PaymentFetcher from '../EntrepriseDisplay/PaymentFetcher';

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
  users: {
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

interface AdminEdits {
  demande_admin_edits?: any;
  latest_demande?: any;
  denomination?: any;
  secteur_activite?: any;
  document_creation?: any;
  associes?: any;
  gerance?: any;
  comp_elements?: any;
  accounting_services?: any;
}

interface VersionAdministrateurProps {
  demande: DemandeDetails;
  accordionValue: string[];
  onAccordionValueChange: (value: string[]) => void;
}

const VersionAdministrateur: React.FC<VersionAdministrateurProps> = ({ demande, accordionValue, onAccordionValueChange }) => {
  const [adminEdits, setAdminEdits] = useState<AdminEdits>({});
  const [loading, setLoading] = useState(true);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [currentDemande, setCurrentDemande] = useState<DemandeDetails>(demande);
  const [refreshKey, setRefreshKey] = useState(0); // Add refresh key to trigger component refreshes

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchAdminEdits();
  }, [demande.id]);

  useEffect(() => {
    setCurrentDemande(demande);
  }, [demande]);

  const fetchAdminEdits = async () => {
    try {
      setLoading(true);
      
      // Fetch the latest demande record (could be original or admin-edited)
      // We query by user_id since admin edits create new rows with same user_id
      const { data: latestDemande, error: demandeError } = await supabase
        .from('demandes')
        .select(`
          *,
          users!demandes_edited_by_fkey(first_name, last_name)
        `)
        .eq('user_id', demande.user_id)
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      if (demandeError) {
        console.error('Error fetching latest demande:', demandeError);
      } else {
        console.log('Latest demande fetched:', latestDemande);
        console.log('Is edited by admin:', latestDemande?.edited_by ? 'Yes' : 'No');
      }

      // Fetch admin edits for main demande fields (keeping for other sections)
      const { data: demandeEdits } = await supabase
        .from('demande_admin_edits')
        .select('*')
        .eq('demande_id', demande.id)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch denomination edits
      const { data: denominationEdits } = await supabase
        .from('denomination')
        .select('*')
        .eq('demande_id', demande.id)
        .not('edited_by', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch secteur activite edits
      const { data: secteurEdits } = await supabase
        .from('secteur_activite')
        .select('*')
        .eq('demande_id', demande.id)
        .not('edited_by', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch document creation edits
      const { data: documentEdits } = await supabase
        .from('document_creation')
        .select('*')
        .eq('demande_id', demande.id)
        .not('edited_by', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch complementary elements edits
      const { data: compElementsEdits } = await supabase
        .from('comp_elements')
        .select('*')
        .eq('demande_id', demande.id)
        .not('edited_by', 'is', null)
        .order('created_at', { ascending: false });

      // Fetch accounting services edits
      const { data: accountingEdits } = await supabase
        .from('accounting_services')
        .select('*')
        .eq('demande_id', demande.id)
        .not('edited_by', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1);

      setAdminEdits({
        demande_admin_edits: demandeEdits?.[0],
        latest_demande: latestDemande, // Add the latest demande record
        denomination: denominationEdits?.[0],
        secteur_activite: secteurEdits?.[0],
        document_creation: documentEdits?.[0],
        comp_elements: compElementsEdits,
        accounting_services: accountingEdits?.[0]
      });

    } catch (error) {
      console.error('Error fetching admin edits:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFile = async (filePath: string, fileName: string) => {
    try {
      const url = await fileUploadService.getFileUrl(filePath);
      if (url) {
        window.open(url, '_blank');
      } else {
        alert('Impossible d\'ouvrir le fichier');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      alert('Erreur lors de l\'ouverture du fichier');
    }
  };

  const getFileName = (filePath: string) => {
    return filePath.split('/').pop() || 'document';
  };

  const renderEditedIndicator = (editedBy: string, editedAt: string) => (
    <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded mt-2 border border-blue-200">
      ✏️ Modifié le {formatDate(editedAt)} par {editedBy}
    </div>
  );

  const handleEditSection = (section: string) => {
    setEditingSection(section);
  };

  const handleSaveEdit = async () => {
    // Refresh only the admin edits after save
    try {
      await fetchAdminEdits();
      setEditingSection(null);
      // Increment refresh key to trigger child component refreshes
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      console.error('Error refreshing admin edits:', error);
      setEditingSection(null);
      // Still increment refresh key even on error to trigger refresh
      setRefreshKey(prev => prev + 1);
    }
  };

  const handleCancelEdit = () => {
    setEditingSection(null);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Accordion 
        type="multiple" 
        className="w-full space-y-4"
        value={accordionValue}
        onValueChange={onAccordionValueChange}
      >
        {/* Step 1: Forme Juridique */}
        <AccordionItem value="forme-juridique" className="border rounded-lg group">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">⚖️</span>
                Forme Juridique
              </h3>
              {editingSection !== 'forme-juridique' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditSection('forme-juridique');
                  }}
                  className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Edit2 className="h-4 w-4 text-gray-600 hover:text-blue-600" />
                </Button>
              )}
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {editingSection === 'forme-juridique' ? (
              <FromeJuridiqueEdit
                demandeId={currentDemande.id}
                currentFormeJuridique={currentDemande.forme_juridique}
                currentStructure={currentDemande.structure}
                onSave={handleSaveEdit}
                onCancel={handleCancelEdit}
              />
            ) : (
              <div>
                <div className="grid grid-cols-1 gap-2 text-sm">
                  <div><strong>Forme juridique:</strong> {adminEdits.latest_demande?.forme_juridique || currentDemande.forme_juridique}</div>
                  <div><strong>Structure:</strong> {adminEdits.latest_demande?.structure || currentDemande.structure}</div>
                  {adminEdits.denomination && (
                    <>
                      <div><strong>Dénomination sociale:</strong> {adminEdits.denomination.denomination_sociale}</div>
                      <div><strong>ICE:</strong> {adminEdits.denomination.ice}</div>
                    </>
                  )}
                </div>
                {adminEdits.latest_demande?.edited_by && adminEdits.latest_demande.users && (
                  <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded mt-2 border border-blue-200">
                    ✏️ Modifié le {formatDate(adminEdits.latest_demande.updated_at)} par {adminEdits.latest_demande.users[0]?.first_name} {adminEdits.latest_demande.users[0]?.last_name}
                  </div>
                )}
                {adminEdits.denomination && (
                  renderEditedIndicator(adminEdits.denomination.edited_by, adminEdits.denomination.updated_at)
                )}
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Step 2: Information Création */}
        <AccordionItem value="info-creation" className="border rounded-lg group">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-green-100 text-green-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">🏗️</span>
                Information Création
              </h3>
              {editingSection !== 'info-creation' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditSection('info-creation');
                  }}
                  className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Edit2 className="h-4 w-4 text-gray-600 hover:text-blue-600" />
                </Button>
              )}
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {editingSection === 'info-creation' ? (
              <InfoCreationEdit
                demandeId={currentDemande.id}
                currentCity={adminEdits.latest_demande?.city || currentDemande.city}
                currentTimeframe={adminEdits.latest_demande?.timeframe || currentDemande.timeframe}
                onSave={handleSaveEdit}
                onCancel={handleCancelEdit}
              />
            ) : (
              <div>
                <div className="grid grid-cols-1 gap-2 text-sm">
                  <div><strong>Ville:</strong> {adminEdits.latest_demande?.city || currentDemande.city}</div>
                </div>
                {adminEdits.latest_demande?.edited_by && adminEdits.latest_demande.users && (
                  <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded mt-2 border border-blue-200">
                    ✏️ Modifié le {formatDate(adminEdits.latest_demande.updated_at)} par {adminEdits.latest_demande.users[0]?.first_name} {adminEdits.latest_demande.users[0]?.last_name}
                  </div>
                )}
              </div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Step 3: Secteur d'activité */}
        <AccordionItem value="secteur-activite" className="border rounded-lg group">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">🏢</span>
                Secteur d'Activité
              </h3>
              {editingSection !== 'secteur-activite' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditSection('secteur-activite');
                  }}
                  className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Edit2 className="h-4 w-4 text-gray-600 hover:text-blue-600" />
                </Button>
              )}
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {editingSection === 'secteur-activite' ? (
              <SecteurActiviteEdit
                demandeId={currentDemande.id}
                onSave={handleSaveEdit}
                onCancel={handleCancelEdit}
              />
            ) : (
              <SecteurActiviteFetcher demandeId={currentDemande.id} />
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Step 4: Documents Création */}
        <AccordionItem value="documents-creation" className="border rounded-lg group">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-yellow-100 text-yellow-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">📄</span>
                Documents Création
              </h3>
              {editingSection !== 'documents-creation' && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditSection('documents-creation');
                  }}
                  className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Edit2 className="h-4 w-4 text-gray-600 hover:text-blue-600" />
                </Button>
              )}
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {editingSection === 'documents-creation' ? (
              <DocCreaEdit
                demandeId={currentDemande.id}
                onSave={handleSaveEdit}
                onCancel={handleCancelEdit}
              />
            ) : (
              <DocumentCreationFetcher
                demandeId={currentDemande.id}
                refreshKey={refreshKey}
              />
            )}
          </AccordionContent>
        </AccordionItem>

      </Accordion>
    </div>
  );
};

export default VersionAdministrateur;