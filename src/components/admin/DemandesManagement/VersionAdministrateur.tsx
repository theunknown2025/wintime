import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Eye, Edit2 } from 'lucide-react';
import { Button } from '../../ui/button';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../ui/accordion';
import { supabase } from '../../../utils/supabaseClient';
import { fileUploadService } from '../../../utils/fileUploadService';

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

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchAdminEdits();
  }, [demande.id]);

  const fetchAdminEdits = async () => {
    try {
      setLoading(true);
      
      // Fetch admin edits for main demande fields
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
    // TODO: Implement edit functionality
    console.log(`Edit section: ${section}`);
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
        {/* Client Information */}
        <AccordionItem value="client-info" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-gray-100 text-gray-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">👤</span>
                Informations Client
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEditSection('client-info');
                }}
                className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                disabled
                title="Modification non disponible pour les informations client"
              >
                <Edit2 className="h-4 w-4 text-gray-400" />
              </Button>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div><strong>Nom:</strong> {demande.users?.first_name} {demande.users?.last_name}</div>
              <div><strong>Email:</strong> {demande.users?.email}</div>
              <div><strong>Téléphone:</strong> {demande.users?.phone}</div>
              <div><strong>Date de création:</strong> {formatDate(demande.created_at)}</div>
            </div>
            <div className="text-xs text-gray-500 mt-2">
              ℹ️ Les informations client ne sont pas modifiables par l'administrateur
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Step 1: Forme Juridique */}
        <AccordionItem value="forme-juridique" className="border rounded-lg group">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">⚖️</span>
                Forme Juridique
              </h3>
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
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div><strong>Forme juridique:</strong> {adminEdits.demande_admin_edits?.forme_juridique || demande.forme_juridique}</div>
              <div><strong>Structure:</strong> {adminEdits.demande_admin_edits?.structure || demande.structure}</div>
              {adminEdits.denomination && (
                <>
                  <div><strong>Dénomination sociale:</strong> {adminEdits.denomination.denomination_sociale}</div>
                  <div><strong>ICE:</strong> {adminEdits.denomination.ice}</div>
                </>
              )}
            </div>
            {adminEdits.demande_admin_edits && (
              renderEditedIndicator(adminEdits.demande_admin_edits.edited_by, adminEdits.demande_admin_edits.updated_at)
            )}
            {adminEdits.denomination && (
              renderEditedIndicator(adminEdits.denomination.edited_by, adminEdits.denomination.updated_at)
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
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div><strong>Ville:</strong> {adminEdits.demande_admin_edits?.city || demande.city}</div>
              <div><strong>Délai:</strong> {adminEdits.demande_admin_edits?.timeframe || demande.timeframe}</div>
              {(adminEdits.demande_admin_edits?.capital_social || demande.capital_social) && (
                <div><strong>Capital social:</strong> {(adminEdits.demande_admin_edits?.capital_social || demande.capital_social).toLocaleString()} MAD</div>
              )}
              {(adminEdits.demande_admin_edits?.meeting_date || demande.meeting_date) && (
                <div><strong>Date de rendez-vous:</strong> {formatDate(adminEdits.demande_admin_edits?.meeting_date || demande.meeting_date)}</div>
              )}
            </div>
            {adminEdits.demande_admin_edits && (
              renderEditedIndicator(adminEdits.demande_admin_edits.edited_by, adminEdits.demande_admin_edits.updated_at)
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
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {(adminEdits.secteur_activite || demande.secteurActivite) ? (
              <div className="grid grid-cols-1 gap-2 text-sm">
                <div><strong>Secteur:</strong> {adminEdits.secteur_activite?.secteur || demande.secteurActivite?.name}</div>
                {adminEdits.secteur_activite?.autre_secteur && (
                  <div><strong>Autre secteur:</strong> {adminEdits.secteur_activite.autre_secteur}</div>
                )}
                <div><strong>Description:</strong> {adminEdits.secteur_activite?.description || demande.secteurActivite?.description}</div>
                {adminEdits.secteur_activite && (
                  renderEditedIndicator(adminEdits.secteur_activite.edited_by, adminEdits.secteur_activite.updated_at)
                )}
              </div>
            ) : (
              <div className="text-gray-500 text-sm">Aucune information disponible.</div>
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
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {(adminEdits.document_creation || demande.documentCreation) ? (
              <div className="space-y-3 text-sm">
                <div><strong>Certificat négatif:</strong> {(adminEdits.document_creation?.has_certificate ?? demande.documentCreation?.has_certificate) ? 'Oui' : 'Non'}</div>
                {(adminEdits.document_creation?.certificate_file || demande.documentCreation?.certificate_file) && (
                  <div className="flex items-center gap-2">
                    <strong>Fichier certificat:</strong>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadFile(
                        adminEdits.document_creation?.certificate_file || demande.documentCreation!.certificate_file!,
                        getFileName(adminEdits.document_creation?.certificate_file || demande.documentCreation!.certificate_file!)
                      )}
                      className="flex items-center gap-1 text-xs h-6"
                    >
                      <Eye className="h-3 w-3" />
                      Voir
                    </Button>
                  </div>
                )}
                <div><strong>Type de localisation:</strong> {(adminEdits.document_creation?.location_type || demande.documentCreation?.location_type) === 'domiciliation' ? 'Domiciliation' : 'Bail'}</div>
                {(adminEdits.document_creation?.location_type || demande.documentCreation?.location_type) === 'domiciliation' && (
                  <div><strong>Nous faire confiance:</strong> {(adminEdits.document_creation?.domiciliation_trust_us ?? demande.documentCreation?.domiciliation_trust_us) ? 'Oui' : 'Non'}</div>
                )}
                {(adminEdits.document_creation?.location_type || demande.documentCreation?.location_type) === 'bail' && (
                  <div><strong>Assistance pour le bail:</strong> {(adminEdits.document_creation?.bail_assistance ?? demande.documentCreation?.bail_assistance) ? 'Oui' : 'Non'}</div>
                )}
                {adminEdits.document_creation && (
                  renderEditedIndicator(adminEdits.document_creation.edited_by, adminEdits.document_creation.updated_at)
                )}
              </div>
            ) : (
              <div className="text-gray-500 text-sm">Aucune information disponible.</div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Step 5: Actionnaires/Associés */}
        {((demande.forme_juridique.toLowerCase() === 'sarl' && demande.associes) ||
          (demande.forme_juridique.toLowerCase() === 'sas' && demande.actionnaires)) && (
          <AccordionItem value="actionnaires-associes" className="border rounded-lg group">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">
              <div className="flex items-center justify-between w-full">
                <h3 className="text-lg font-semibold flex items-center">
                  <span className="bg-orange-100 text-orange-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">👥</span>
                  Actionnaires/Associés
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditSection('actionnaires-associes');
                  }}
                  className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                  disabled
                  title="Modification complexe - processus de duplication requis"
                >
                  <Edit2 className="h-4 w-4 text-gray-400" />
                </Button>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="text-sm">
                {demande.forme_juridique.toLowerCase() === 'sarl' && demande.associes && (
                  <div>
                    {demande.structure?.toLowerCase() === 'seul' ? (
                      <div>
                        <strong>Associé unique:</strong> {demande.associes.nom} {demande.associes.prenom}
                      </div>
                    ) : (
                      <div>
                        <div><strong>Personnes physiques:</strong> {demande.associes.personnesPhysiques?.length || 0}</div>
                        <div><strong>Personnes morales:</strong> {demande.associes.personnesMorales?.length || 0}</div>
                      </div>
                    )}
                  </div>
                )}
                {demande.forme_juridique.toLowerCase() === 'sas' && demande.actionnaires && (
                  <div>
                    {demande.structure?.toLowerCase() === 'seul' ? (
                      <div>
                        <strong>Actionnaire unique:</strong> {demande.actionnaires.nom} {demande.actionnaires.prenom}
                      </div>
                    ) : (
                      <div>
                        <div><strong>Personnes physiques:</strong> {demande.actionnaires.personnesPhysiques?.length || 0}</div>
                        <div><strong>Personnes morales:</strong> {demande.actionnaires.personnesMorales?.length || 0}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="text-xs text-gray-500 mt-2">
                ⚠️ Les modifications d'actionnaires/associés sont gérées par des processus de duplication complexes
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Step 6: Gérance */}
        {demande.gerance && (
          <AccordionItem value="gerance" className="border rounded-lg group">
            <AccordionTrigger className="px-4 py-3 hover:no-underline">
              <div className="flex items-center justify-between w-full">
                <h3 className="text-lg font-semibold flex items-center">
                  <span className="bg-indigo-100 text-indigo-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">👔</span>
                  Gérance
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditSection('gerance');
                  }}
                  className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                  disabled
                  title="Modification complexe - processus de duplication requis"
                >
                  <Edit2 className="h-4 w-4 text-gray-400" />
                </Button>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="text-sm">
                <div><strong>Type de gérance:</strong> {demande.gerance.type_gerance || 'Non spécifié'}</div>
                <div><strong>Gérants non associés:</strong> {demande.gerance.has_gerants_non_associes ? 'Oui' : 'Non'}</div>
              </div>
              <div className="text-xs text-gray-500 mt-2">
                ⚠️ Les modifications de gérance sont gérées par des processus de duplication complexes
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Step 7: Éléments complémentaires */}
        <AccordionItem value="elements-complementaires" className="border rounded-lg group">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-pink-100 text-pink-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">⚙️</span>
                Éléments complémentaires
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEditSection('elements-complementaires');
                }}
                className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Edit2 className="h-4 w-4 text-gray-600 hover:text-blue-600" />
              </Button>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {(adminEdits.comp_elements?.length > 0 || adminEdits.accounting_services || demande.complementaryElements?.data) ? (
              <div className="text-sm">
                <div><strong>Éléments:</strong> {adminEdits.comp_elements?.length || demande.complementaryElements?.data?.elements?.length || 0}</div>
                <div><strong>Service comptable:</strong> {
                  adminEdits.accounting_services?.wants_service ?? demande.complementaryElements?.data?.accountingService ? 'Oui' : 'Non'
                }</div>
                {(adminEdits.comp_elements?.length > 0 || adminEdits.accounting_services) && (
                  renderEditedIndicator(
                    adminEdits.comp_elements?.[0]?.edited_by || adminEdits.accounting_services?.edited_by,
                    adminEdits.comp_elements?.[0]?.updated_at || adminEdits.accounting_services?.updated_at
                  )
                )}
              </div>
            ) : (
              <div className="text-gray-500 text-sm">Aucune information disponible.</div>
            )}
          </AccordionContent>
        </AccordionItem>

        {/* Step 8: Paiement */}
        <AccordionItem value="paiement" className="border rounded-lg group">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <div className="flex items-center justify-between w-full">
              <h3 className="text-lg font-semibold flex items-center">
                <span className="bg-red-100 text-red-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">💳</span>
                Paiement
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEditSection('paiement');
                }}
                className="p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                disabled
                title="Modification non disponible pour les informations de paiement"
              >
                <Edit2 className="h-4 w-4 text-gray-400" />
              </Button>
            </div>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="text-gray-500 text-sm">
              Informations de paiement non disponibles.
            </div>
            <div className="text-xs text-gray-500 mt-2">
              ℹ️ Les informations de paiement ne sont pas modifiables par l'administrateur
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default VersionAdministrateur;