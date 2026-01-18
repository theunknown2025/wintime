import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Building, Home, FileText, Pencil, ExternalLink, Briefcase, User as UserIcon, CreditCard, Briefcase as BriefcaseIcon, Users } from 'lucide-react';
import { fileUploadService } from '../../../../../utils/fileUploadService';
import { supabase } from '../../../../../utils/supabaseClient';
import { User } from '../../../../../utils/userService';
import { getUserDemandes } from '../../../../../services/demandeService';
import { getSecteurActivite } from '../../../../../services/secteurActiviteService';
import { getSarlauAssocieByDemandeId } from '../../../../../services/sarlauService';
import { getSasauActionnaireByDemandeId } from '../../../../../services/sasauService';
import { getSarlAssocies, getCapitalSocial } from '../../../../../services/sarlService';
import { getSasAssocies, SasPersonneMorale, SasPersonnePhysique } from '../../../../../services/sasService';
import { SarlauAssocieData } from '../../../../../types/sarlau';
import { SasauActionnaireData } from '../../../../../types/sasau';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../../../components/ui/accordion';
import { Box, Typography, Link } from '@mui/material';

// Form mapping for display
const formeJuridiqueLabels: Record<string, string> = {
  'sas': 'SAS',
  'sarl': 'SARL',
  'sa': 'SA',
  'sci': 'SCI',
  'succursale': 'Succursale'
};

const structureLabels: Record<string, string> = {
  'seul': 'En tant qu\'entrepreneur individuel',
  'plusieurs': 'En tant que société avec plusieurs associés'
};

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

interface SavedFiles {
  certificateFileUrl?: string;
  certificateFileName?: string;
  domiciliationFileUrl?: string;
  domiciliationFileName?: string;
  bailFileUrl?: string;
  bailFileName?: string;
  pieceIdentiteUrl?: string;
  pieceIdentiteFileName?: string;
  justificatifDomicileUrl?: string;
  justificatifDomicileFileName?: string;
  sasauPieceIdentiteUrl?: string;
  sasauPieceIdentiteFileName?: string;
  sasauJustificatifDomicileUrl?: string;
  sasauJustificatifDomicileFileName?: string;
  sarlPersonneMoraleFiles?: Record<string, {
    pieceIdentiteUrl?: string;
    registreCommerceUrl?: string;
    statutUrl?: string;
  }>;
  sarlPersonnePhysiqueFiles?: Record<string, {
    pieceIdentiteUrl?: string;
    justificatifDomicileUrl?: string;
  }>;
  sasPersonneMoraleFiles?: {
    [key: string]: {
      representant_piece_identite_url?: string;
      registre_commerce_url?: string;
      statut_url?: string;
    };
  };
  sasPersonnePhysiqueFiles?: {
    [key: string]: {
      piece_identite_url?: string;
      justificatif_domicile_url?: string;
    };
  };
}

interface RecapProps {
  formData: {
    formeJuridique: string;
    structure: string;
    city?: string;
    timeframe?: string;
    meetingDate?: Date;
    hasCertificate?: boolean;
    certificateFile?: File;
    companyNames?: string[];
    locationType?: 'domiciliation' | 'bail';
    domiciliationTrustUs?: boolean;
    domiciliationFile?: File;
    bailAssistance?: boolean;
    bailFile?: File;
  };
  onPrevious: () => void;
  onSubmit: () => void;
  onEditStep?: (step: number) => void;
  user: User;
  savedFiles: SavedFiles;
  demandeId?: string | null;
}

const Recap: React.FC<RecapProps> = ({ formData, onPrevious, onSubmit, onEditStep, user, savedFiles = {} as SavedFiles, demandeId }) => {
  const [loading, setLoading] = useState(true);
  const [secteurData, setSecteurData] = useState<{
    secteur: string;
    autre_secteur?: string | null;
    description: string;
  } | null>(null);
  const [sarlauData, setSarlauData] = useState<SarlauAssocieData | null>(null);
  const [sasauData, setSasauData] = useState<SasauActionnaireData | null>(null);
  const [sarlData, setSarlData] = useState<{
    personnesMorales: any[];
    personnesPhysiques: any[];
    capitalSocial?: number;
  } | null>(null);
  const [sasData, setSasData] = useState<{
    personnesMorales: SasPersonneMorale[];
    personnesPhysiques: SasPersonnePhysique[];
  } | null>(null);
  const [localSavedFiles, setLocalSavedFiles] = useState<SavedFiles>(savedFiles);
  
  const formeJuridique = formeJuridiqueLabels[formData.formeJuridique] || formData.formeJuridique;
  const structure = structureLabels[formData.structure] || formData.structure;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        console.log('🔍 [Recap/MainRecap.tsx] Received demandeId prop:', demandeId);
        console.log('🔍 [Recap/MainRecap.tsx] Forme juridique:', formData.formeJuridique, 'Structure:', formData.structure);
        
        if (!user.id) {
          console.error('User ID not defined');
          return;
        }

        // Use the specific demandeId if provided, otherwise fall back to finding a draft
        let targetDemandeId = demandeId;
        console.log('🎯 [Recap/MainRecap.tsx] Target demandeId to fetch:', targetDemandeId);
        
        if (!targetDemandeId) {
          const { demandes, error: demandesError } = await getUserDemandes(user.id);
          
          if (demandesError) throw demandesError;
          
          if (demandes && demandes.length > 0) {
            const draftDemande = demandes.find(d => d.status === 'draft');
            targetDemandeId = draftDemande?.id;
          }
        }

        if (!targetDemandeId) {
          console.error('❌ [Recap/MainRecap.tsx] No demande ID available');
          return;
        }

        console.log('✅ [Recap/MainRecap.tsx] Using targetDemandeId:', targetDemandeId);
          
        // Get secteur activité data
        try {
          console.log('🔍 [Recap/MainRecap.tsx] Fetching secteur activité for:', targetDemandeId);
          const secteurActiviteData = await getSecteurActivite(targetDemandeId);
          if (secteurActiviteData) {
            setSecteurData({
              secteur: secteurActiviteData.secteur,
              autre_secteur: secteurActiviteData.autre_secteur,
              description: secteurActiviteData.description
            });
          }
        } catch (secteurError) {
          console.error('Error fetching secteur activité:', secteurError);
        }
        
        // Get document creation data
        const { data: docData, error: docError } = await supabase
          .from('document_creation')
          .select('*')
          .eq('demande_id', targetDemandeId)
          .single();
            
        if (docError && docError.code !== 'PGRST116') { // PGRST116 is "no rows returned" which is OK
          throw docError;
        }
        
        if (docData) {
          const files: SavedFiles = {};
          
          // Get certificate file
          if (docData.certificate_file) {
            files.certificateFileUrl = await fileUploadService.getFileUrl(docData.certificate_file);
            files.certificateFileName = docData.certificate_file.split('/').pop() || 'certificate';
          }
          
          // Get domiciliation file
          if (docData.domiciliation_file) {
            files.domiciliationFileUrl = await fileUploadService.getFileUrl(docData.domiciliation_file);
            files.domiciliationFileName = docData.domiciliation_file.split('/').pop() || 'domiciliation';
          }
          
          // Get bail file
          if (docData.bail_file) {
            files.bailFileUrl = await fileUploadService.getFileUrl(docData.bail_file);
            files.bailFileName = docData.bail_file.split('/').pop() || 'bail';
          }
          
          setLocalSavedFiles(files);
        }
        
        // Get SARLAU data if applicable
        if (formData.formeJuridique === 'sarl' && formData.structure === 'seul') {
          try {
            const { data: sarlauAssocieData, error: sarlauError } = await getSarlauAssocieByDemandeId(targetDemandeId);
              if (sarlauError) throw sarlauError;
              
              if (sarlauAssocieData) {
                setSarlauData(sarlauAssocieData);
                
                // Get file URLs
                if (sarlauAssocieData.piece_identite_url) {
                  try {
                    const pieceIdentiteUrl = await fileUploadService.getFileUrl(sarlauAssocieData.piece_identite_url);
                    if (pieceIdentiteUrl) {
                      const pieceIdentiteFileName = sarlauAssocieData.piece_identite_url.split('/').pop() || 'piece-identite';
                      setLocalSavedFiles((prev: SavedFiles) => ({ ...prev, pieceIdentiteUrl, pieceIdentiteFileName }));
                    }
                  } catch (error) {
                    console.error('Error getting piece identite URL:', error);
                  }
                }
                
                if (sarlauAssocieData.justificatif_domicile_url) {
                  try {
                    const justificatifDomicileUrl = await fileUploadService.getFileUrl(sarlauAssocieData.justificatif_domicile_url);
                    if (justificatifDomicileUrl) {
                      const justificatifDomicileFileName = sarlauAssocieData.justificatif_domicile_url.split('/').pop() || 'justificatif-domicile';
                      setLocalSavedFiles((prev: SavedFiles) => ({ ...prev, justificatifDomicileUrl, justificatifDomicileFileName }));
                    }
                  } catch (error) {
                    console.error('Error getting justificatif domicile URL:', error);
                  }
                }
              }
            } catch (sarlauError) {
              console.error('Error fetching SARLAU data:', sarlauError);
            }
          }

        // Get SASAU data if applicable
        if (formData.formeJuridique === 'sas' && formData.structure === 'seul') {
          try {
            const { data: sasauActionnaireData, error: sasauError } = await getSasauActionnaireByDemandeId(targetDemandeId);
              if (sasauError) throw sasauError;
              
              if (sasauActionnaireData) {
                setSasauData(sasauActionnaireData);
                
                // Get file URLs
                if (sasauActionnaireData.piece_identite_url) {
                  try {
                    const sasauPieceIdentiteUrl = await fileUploadService.getFileUrl(sasauActionnaireData.piece_identite_url);
                    if (sasauPieceIdentiteUrl) {
                      const sasauPieceIdentiteFileName = sasauActionnaireData.piece_identite_url.split('/').pop() || 'piece-identite';
                      setLocalSavedFiles((prev: SavedFiles) => ({ ...prev, sasauPieceIdentiteUrl, sasauPieceIdentiteFileName }));
                    }
                  } catch (error) {
                    console.error('Error getting SASAU piece identite URL:', error);
                  }
                }
                
                if (sasauActionnaireData.justificatif_domicile_url) {
                  try {
                    const sasauJustificatifDomicileUrl = await fileUploadService.getFileUrl(sasauActionnaireData.justificatif_domicile_url);
                    if (sasauJustificatifDomicileUrl) {
                      const sasauJustificatifDomicileFileName = sasauActionnaireData.justificatif_domicile_url.split('/').pop() || 'justificatif-domicile';
                      setLocalSavedFiles((prev: SavedFiles) => ({ ...prev, sasauJustificatifDomicileUrl, sasauJustificatifDomicileFileName }));
                    }
                  } catch (error) {
                    console.error('Error getting SASAU justificatif domicile URL:', error);
                  }
                }
              }
            } catch (sasauError) {
              console.error('Error fetching SASAU data:', sasauError);
            }
          }

        // Get SARL data if applicable
        if (formData.formeJuridique === 'sarl' && formData.structure === 'plusieurs') {
          try {
            const { personnesMorales, personnesPhysiques } = await getSarlAssocies(targetDemandeId);
            
            // Get capital social
            const capitalSocial = await getCapitalSocial(targetDemandeId);
              
              setSarlData({
                personnesMorales: personnesMorales || [],
                personnesPhysiques: personnesPhysiques || [],
                capitalSocial: capitalSocial || 0
              });

              // Get file URLs for personnes morales
              const moralesFiles: Record<string, any> = {};
              for (const morale of personnesMorales) {
                moralesFiles[morale.id] = {
                  pieceIdentiteUrl: morale.representant_piece_identite_url ? 
                    await fileUploadService.getFileUrl(morale.representant_piece_identite_url) : undefined,
                  registreCommerceUrl: morale.registre_commerce_url ? 
                    await fileUploadService.getFileUrl(morale.registre_commerce_url) : undefined,
                  statutUrl: morale.statut_url ? 
                    await fileUploadService.getFileUrl(morale.statut_url) : undefined
                };
              }

              // Get file URLs for personnes physiques
              const physiquesFiles: Record<string, any> = {};
              for (const physique of personnesPhysiques) {
                physiquesFiles[physique.id] = {
                  pieceIdentiteUrl: physique.piece_identite_url ? 
                    await fileUploadService.getFileUrl(physique.piece_identite_url) : undefined,
                  justificatifDomicileUrl: physique.justificatif_domicile_url ? 
                    await fileUploadService.getFileUrl(physique.justificatif_domicile_url) : undefined
                };
              }

              setLocalSavedFiles((prev: SavedFiles) => ({
                ...prev,
                sarlPersonneMoraleFiles: moralesFiles,
                sarlPersonnePhysiqueFiles: physiquesFiles
              }));
            } catch (error) {
              console.error('Error fetching SARL data:', error);
            }
          }

        // Get SAS data if applicable
        if (formData.formeJuridique === 'sas' && formData.structure === 'plusieurs') {
          try {
            const sasAssocies = await getSasAssocies(targetDemandeId);
            setSasData(sasAssocies);
          } catch (error) {
            console.error('Error fetching SAS data:', error);
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    if (user && user.id) {
      fetchData();
    }
  }, [user, formData.formeJuridique, formData.structure, demandeId]);

  // Add a function to format the capital social
  const formatCapitalSocial = (value: number) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'MAD' }).format(value);
  };

  return (
    <div className="space-y-6">
      {loading && (
        <div className="flex items-center justify-center py-4 bg-white rounded-lg shadow-sm">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500 mr-3"></div>
          <p className="text-gray-600">Chargement des données...</p>
        </div>
      )}
      
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Récapitulatif de votre demande</h2>
        
        <div className="space-y-6">
          {/* Etape 1: Forme Juridique */}
          <div className="border-b border-gray-200 pb-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-medium text-gray-900">Forme Juridique</h3>
              {onEditStep && (
                <button 
                  onClick={() => onEditStep(1)} 
                  className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                  title="Modifier la forme juridique"
                >
                  <Pencil className="h-5 w-5" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Statut juridique</p>
                <p className="mt-1 text-base text-gray-900">{formeJuridique}</p>
              </div>
              {formData.structure && (
                <div>
                  <p className="text-sm font-medium text-gray-500">Structure</p>
                  <p className="mt-1 text-base text-gray-900">{structure}</p>
                </div>
              )}
              {formData.meetingDate && (
                <div className="sm:col-span-2">
                  <p className="text-sm font-medium text-gray-500">Rendez-vous planifié</p>
                  <p className="mt-1 text-base text-gray-900">
                    {formData.meetingDate.toLocaleDateString('fr-FR')} à {formData.meetingDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              )}
            </div>
          </div>
          
          {/* Etape 2: Information Création */}
          {(formData.city || formData.timeframe) && (
            <div className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-medium text-gray-900">Information Création</h3>
                {onEditStep && (
                  <button 
                    onClick={() => onEditStep(2)} 
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                    title="Modifier les informations de création"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {formData.city && (
                  <div>
                    <p className="text-sm font-medium text-gray-500">Ville</p>
                    <p className="mt-1 text-base text-gray-900">{formData.city}</p>
                  </div>
                )}
                {formData.timeframe && (
                  <div>
                    <p className="text-sm font-medium text-gray-500">Délai souhaité</p>
                    <p className="mt-1 text-base text-gray-900">{formData.timeframe}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Etape 3: Secteur d'Activité */}
          {secteurData && (
            <div className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-medium text-gray-900">Secteur d'Activité</h3>
                {onEditStep && (
                  <button 
                    onClick={() => onEditStep(3)} 
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                    title="Modifier le secteur d'activité"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Secteur</p>
                  <div className="flex items-center mt-1">
                    <Briefcase className="h-5 w-5 text-blue-500 mr-2" />
                    <p className="text-base text-gray-900">
                      {secteurLabels[secteurData.secteur] || secteurData.secteur}
                      {secteurData.secteur === 'autres' && secteurData.autre_secteur && (
                        <span className="ml-1">({secteurData.autre_secteur})</span>
                      )}
                    </p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Description de l'activité</p>
                  <p className="mt-1 text-base text-gray-900 whitespace-pre-line">
                    {secteurData.description}
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {/* Etape 4: Documents Création */}
          {(formData.hasCertificate !== undefined || formData.companyNames?.length || formData.locationType) && (
            <div className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-medium text-gray-900">Documents Création</h3>
                {onEditStep && (
                  <button 
                    onClick={() => onEditStep(4)} 
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                    title="Modifier les documents de création"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* Certificate information */}
              {formData.hasCertificate !== undefined && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-500">Certificat négatif</p>
                  <div className="flex items-center mt-1">
                    <p className="text-base text-gray-900 mr-2">
                      {formData.hasCertificate ? 'Oui, disponible' : 'Non, propositions de noms ci-dessous'}
                    </p>
                    {formData.hasCertificate && formData.certificateFile && (
                      <span className="text-sm text-blue-600 flex items-center">
                        <FileText className="h-4 w-4 mr-1" />
                        Fichier: {formData.certificateFile.name}
                      </span>
                    )}
                    {formData.hasCertificate && localSavedFiles?.certificateFileUrl && (
                      <a 
                        href={localSavedFiles.certificateFileUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="ml-2 text-sm text-blue-600 flex items-center hover:underline"
                      >
                        <ExternalLink className="h-4 w-4 mr-1" />
                        Voir certificat enregistré
                      </a>
                    )}
                  </div>
                </div>
              )}
              
              {/* Company names */}
              {!formData.hasCertificate && formData.companyNames && formData.companyNames.some(name => name) && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-500">Noms proposés</p>
                  <ul className="mt-1 pl-5 list-disc">
                    {formData.companyNames.map((name, index) => (
                      name && <li key={index} className="text-base text-gray-900">{name}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {/* Location type */}
              {formData.locationType && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-500">Type d'adresse</p>
                  <div className="flex items-center mt-1">
                    {formData.locationType === 'domiciliation' ? (
                      <div className="flex flex-wrap items-center">
                        <Building className="h-5 w-5 text-blue-500 mr-2" />
                        <p className="text-base text-gray-900">Domiciliation</p>
                        {formData.domiciliationTrustUs !== undefined && (
                          <span className="ml-2 text-sm text-gray-600">
                            ({formData.domiciliationTrustUs ? 'Nous confier la domiciliation' : 'Fichier fourni'})
                          </span>
                        )}
                        {!formData.domiciliationTrustUs && formData.domiciliationFile && (
                          <span className="ml-2 text-sm text-blue-600 flex items-center">
                            <FileText className="h-4 w-4 mr-1" />
                            {formData.domiciliationFile.name}
                          </span>
                        )}
                        {!formData.domiciliationTrustUs && localSavedFiles?.domiciliationFileUrl && (
                          <a 
                            href={localSavedFiles.domiciliationFileUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="ml-2 text-sm text-blue-600 flex items-center hover:underline"
                          >
                            <ExternalLink className="h-4 w-4 mr-1" />
                            Voir domiciliation enregistrée
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center">
                        <Home className="h-5 w-5 text-blue-500 mr-2" />
                        <p className="text-base text-gray-900">Bail</p>
                        {formData.bailAssistance !== undefined && (
                          <span className="ml-2 text-sm text-gray-600">
                            ({formData.bailAssistance ? 'Avec assistance' : 'Fichier fourni'})
                          </span>
                        )}
                        {!formData.bailAssistance && formData.bailFile && (
                          <span className="ml-2 text-sm text-blue-600 flex items-center">
                            <FileText className="h-4 w-4 mr-1" />
                            {formData.bailFile.name}
                          </span>
                        )}
                        {!formData.bailAssistance && localSavedFiles?.bailFileUrl && (
                          <a 
                            href={localSavedFiles.bailFileUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="ml-2 text-sm text-blue-600 flex items-center hover:underline"
                          >
                            <ExternalLink className="h-4 w-4 mr-1" />
                            Voir bail enregistré
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          
          {/* SARLAU Associate Information */}
          {formData.formeJuridique === 'sarl' && formData.structure === 'seul' && sarlauData && (
            <div className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-medium text-gray-900">Associé Unique SARLU</h3>
                {onEditStep && (
                  <button 
                    onClick={() => onEditStep(5)} 
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                    title="Modifier les informations de l'associé"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* Capital Social */}
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-500">Capital Social</p>
                <div className="flex items-center mt-1">
                  <CreditCard className="h-5 w-5 text-blue-500 mr-2" />
                  <p className="text-base text-gray-900">
                    {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(sarlauData.capital_social)}
                  </p>
                </div>
              </div>
              
              {/* Identity Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Identité</p>
                  <div className="flex items-center mt-1">
                    <UserIcon className="h-5 w-5 text-blue-500 mr-2" />
                    <p className="text-base text-gray-900">{sarlauData.nom} {sarlauData.prenom}</p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Nationalité</p>
                  <p className="mt-1 text-base text-gray-900">{sarlauData.nationalite}</p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Date de naissance</p>
                  <p className="mt-1 text-base text-gray-900">
                    {new Date(sarlauData.date_naissance).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Lieu de naissance</p>
                  <p className="mt-1 text-base text-gray-900">{sarlauData.lieu_naissance}</p>
                </div>
              </div>
              
              {/* Identity Document */}
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-500">Pièce d'identité</p>
                <div className="flex flex-wrap items-center mt-1">
                  <CreditCard className="h-5 w-5 text-blue-500 mr-2" />
                  <p className="text-base text-gray-900 mr-2">
                    {sarlauData.type_identite === 'cin' ? 'CIN' :
                     sarlauData.type_identite === 'passeport' ? 'Passeport' : 'Carte de séjour'}
                  </p>
                  <span className="text-sm text-gray-600 mr-2">
                    N° {sarlauData.numero_identite}
                  </span>
                  <span className="text-sm text-gray-600">
                    (Valide jusqu'au {new Date(sarlauData.date_validite).toLocaleDateString('fr-FR')})
                  </span>
                  {localSavedFiles.pieceIdentiteUrl && (
                    <a 
                      href={localSavedFiles.pieceIdentiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-sm text-blue-600 flex items-center hover:underline"
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Voir le document
                    </a>
                  )}
                </div>
              </div>
              
              {/* Address */}
              <div>
                <p className="text-sm font-medium text-gray-500">Adresse</p>
                <div className="flex flex-wrap items-center mt-1">
                  <Home className="h-5 w-5 text-blue-500 mr-2" />
                  <p className="text-base text-gray-900">{sarlauData.adresse_postale}</p>
                  {localSavedFiles.justificatifDomicileUrl && (
                    <a 
                      href={localSavedFiles.justificatifDomicileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-sm text-blue-600 flex items-center hover:underline"
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Voir le justificatif
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* SASAU Associate Information */}
          {formData.formeJuridique === 'sas' && formData.structure === 'seul' && sasauData && (
            <div className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-medium text-gray-900">Associé Unique SASAU</h3>
                {onEditStep && (
                  <button 
                    onClick={() => onEditStep(6)} 
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                    title="Modifier les informations de l'associé"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* Capital Social */}
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-500">Capital Social</p>
                <div className="flex items-center mt-1">
                  <CreditCard className="h-5 w-5 text-blue-500 mr-2" />
                  <p className="text-base text-gray-900">
                    {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(sasauData.capital_social)}
                  </p>
                </div>
              </div>
              
              {/* Identity Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">Identité</p>
                  <div className="flex items-center mt-1">
                    <UserIcon className="h-5 w-5 text-blue-500 mr-2" />
                    <p className="text-base text-gray-900">{sasauData.nom} {sasauData.prenom}</p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Nationalité</p>
                  <p className="mt-1 text-base text-gray-900">{sasauData.nationalite}</p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Date de naissance</p>
                  <p className="mt-1 text-base text-gray-900">
                    {new Date(sasauData.date_naissance).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                
                <div>
                  <p className="text-sm font-medium text-gray-500">Lieu de naissance</p>
                  <p className="mt-1 text-base text-gray-900">{sasauData.lieu_naissance}</p>
                </div>
              </div>
              
              {/* Identity Document */}
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-500">Pièce d'identité</p>
                <div className="flex flex-wrap items-center mt-1">
                  <CreditCard className="h-5 w-5 text-blue-500 mr-2" />
                  <p className="text-base text-gray-900 mr-2">
                    {sasauData.type_identite === 'cin' ? 'CIN' :
                     sasauData.type_identite === 'passeport' ? 'Passeport' : 'Carte de séjour'}
                  </p>
                  <span className="text-sm text-gray-600 mr-2">
                    N° {sasauData.numero_identite}
                  </span>
                  <span className="text-sm text-gray-600">
                    (Valide jusqu'au {new Date(sasauData.date_validite).toLocaleDateString('fr-FR')})
                  </span>
                  {localSavedFiles.sasauPieceIdentiteUrl && (
                    <a 
                      href={localSavedFiles.sasauPieceIdentiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-sm text-blue-600 flex items-center hover:underline"
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Voir le document
                    </a>
                  )}
                </div>
              </div>
              
              {/* Address */}
              <div>
                <p className="text-sm font-medium text-gray-500">Adresse</p>
                <div className="flex flex-wrap items-center mt-1">
                  <Home className="h-5 w-5 text-blue-500 mr-2" />
                  <p className="text-base text-gray-900">{sasauData.adresse_postale}</p>
                  {localSavedFiles.sasauJustificatifDomicileUrl && (
                    <a 
                      href={localSavedFiles.sasauJustificatifDomicileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-sm text-blue-600 flex items-center hover:underline"
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Voir le justificatif
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
          
          {/* SARL Section */}
          {formData.formeJuridique === 'sarl' && formData.structure === 'plusieurs' && sarlData && (
            <div className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-medium text-gray-900">Associés SARL</h3>
                {onEditStep && (
                  <button 
                    onClick={() => onEditStep(5)} 
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                    title="Modifier les informations des associés"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
              </div>
              
              {/* Capital Social */}
              {sarlData.capitalSocial && (
                <div className="bg-white rounded-lg border border-gray-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <CreditCard className="h-5 w-5 text-gray-500" />
                      <h2 className="text-lg font-semibold text-gray-900">Capital Social</h2>
                    </div>
                    {onEditStep && (
                      <button
                        onClick={() => onEditStep(5)}
                        className="flex items-center text-sm text-blue-600 hover:text-blue-700"
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        Modifier
                      </button>
                    )}
                  </div>
                  <p className="text-gray-700">
                    Montant du capital social : <span className="font-semibold">{formatCapitalSocial(sarlData.capitalSocial || 0)}</span>
                  </p>
                </div>
              )}
              
              {/* Personnes Physiques */}
              {sarlData.personnesPhysiques.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center mb-2">
                    <UserIcon className="h-5 w-5 text-blue-500 mr-2" />
                    <h4 className="text-base font-medium text-gray-700">Personnes Physiques</h4>
                  </div>
                  
                  <Accordion type="multiple" className="space-y-2">
                    {sarlData.personnesPhysiques.map((personne, index) => (
                      <AccordionItem 
                        key={`physique-${personne.id || index}`}
                        value={`physique-${personne.id || index}`}
                        className="border border-gray-200 rounded-lg overflow-hidden"
                      >
                        <AccordionTrigger className="px-4 py-3 bg-gray-50 hover:bg-gray-100">
                          <div className="flex items-center text-left">
                            <UserIcon className="h-4 w-4 text-blue-500 mr-2" />
                            <span className="font-medium">{personne.nom} {personne.prenom}</span>
                            <span className="ml-auto text-sm text-gray-500">{personne.pourcentage}%</span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm font-medium text-gray-500">Nationalité</p>
                              <p className="text-sm text-gray-900">{personne.nationalite}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Date de naissance</p>
                              <p className="text-sm text-gray-900">
                                {new Date(personne.date_naissance).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Lieu de naissance</p>
                              <p className="text-sm text-gray-900">{personne.lieu_naissance}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Type pièce d'identité</p>
                              <p className="text-sm text-gray-900">{personne.type_identite === 'cin' ? 'CIN' : personne.type_identite === 'passeport' ? 'Passeport' : 'Carte de séjour'}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Numéro pièce d'identité</p>
                              <p className="text-sm text-gray-900">{personne.numero_identite}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Rôle</p>
                              <p className="text-sm text-gray-900">
                                {personne.role === 'president' ? 'Président' : 
                                 personne.role === 'directeur-general' ? 'Directeur général' : 
                                 personne.role === 'autre' ? 'Autre' : 'Ne fait pas partie de la direction'}
                              </p>
                            </div>
                            <div className="sm:col-span-2">
                              <p className="text-sm font-medium text-gray-500">Adresse</p>
                              <p className="text-sm text-gray-900">{personne.adresse_postale}</p>
                            </div>
                            
                            {/* Documents */}
                            {localSavedFiles.sarlPersonnePhysiqueFiles?.[personne.id]?.pieceIdentiteUrl && (
                              <div>
                                <p className="text-sm font-medium text-gray-500">Pièce d'identité</p>
                                <a 
                                  href={localSavedFiles.sarlPersonnePhysiqueFiles[personne.id].pieceIdentiteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                >
                                  <FileText className="h-4 w-4 mr-1" />
                                  Voir le document
                                  <ExternalLink className="h-3 w-3 ml-1" />
                                </a>
                              </div>
                            )}
                            
                            {localSavedFiles.sarlPersonnePhysiqueFiles?.[personne.id]?.justificatifDomicileUrl && (
                              <div>
                                <p className="text-sm font-medium text-gray-500">Justificatif de domicile</p>
                                <a 
                                  href={localSavedFiles.sarlPersonnePhysiqueFiles[personne.id].justificatifDomicileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                >
                                  <FileText className="h-4 w-4 mr-1" />
                                  Voir le document
                                  <ExternalLink className="h-3 w-3 ml-1" />
                                </a>
                              </div>
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              )}
              
              {/* Personnes Morales */}
              {sarlData.personnesMorales.length > 0 && (
                <div>
                  <div className="flex items-center mb-2">
                    <BriefcaseIcon className="h-5 w-5 text-blue-500 mr-2" />
                    <h4 className="text-base font-medium text-gray-700">Personnes Morales</h4>
                  </div>
                  
                  <Accordion type="multiple" className="space-y-2">
                    {sarlData.personnesMorales.map((personne, index) => (
                      <AccordionItem 
                        key={`morale-${personne.id || index}`}
                        value={`morale-${personne.id || index}`}
                        className="border border-gray-200 rounded-lg overflow-hidden"
                      >
                        <AccordionTrigger className="px-4 py-3 bg-gray-50 hover:bg-gray-100">
                          <div className="flex items-center text-left">
                            <Building className="h-4 w-4 text-blue-500 mr-2" />
                            <span className="font-medium">{personne.nom_societe}</span>
                            <span className="ml-auto text-sm text-gray-500">{personne.pourcentage}%</span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 py-3">
                          <div className="space-y-4">
                            {/* Company Information */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2">Informations Société</h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Numéro RC</p>
                                  <p className="text-sm text-gray-900">{personne.numero_rc}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Activité</p>
                                  <p className="text-sm text-gray-900">{personne.activite}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Président</p>
                                  <p className="text-sm text-gray-900">{personne.is_president ? 'Oui' : 'Non'}</p>
                                </div>
                              </div>
                            </div>
                            
                            {/* Représentant légal */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2">Représentant Légal</h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Nom complet</p>
                                  <p className="text-sm text-gray-900">{personne.representant_nom} {personne.representant_prenom}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Nationalité</p>
                                  <p className="text-sm text-gray-900">{personne.representant_nationalite}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Date de naissance</p>
                                  <p className="text-sm text-gray-900">
                                    {new Date(personne.representant_date_naissance).toLocaleDateString('fr-FR')}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Lieu de naissance</p>
                                  <p className="text-sm text-gray-900">{personne.representant_lieu_naissance}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Type pièce d'identité</p>
                                  <p className="text-sm text-gray-900">
                                    {personne.representant_type_identite === 'cin' ? 'CIN' : 
                                     personne.representant_type_identite === 'passeport' ? 'Passeport' : 'Carte de séjour'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Numéro pièce d'identité</p>
                                  <p className="text-sm text-gray-900">{personne.representant_numero_identite}</p>
                                </div>
                                <div className="sm:col-span-2">
                                  <p className="text-sm font-medium text-gray-500">Adresse</p>
                                  <p className="text-sm text-gray-900">{personne.representant_adresse_postale}</p>
                                </div>
                              </div>
                            </div>
                            
                            {/* Documents */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2">Documents</h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {localSavedFiles.sarlPersonneMoraleFiles?.[personne.id]?.pieceIdentiteUrl && (
                                  <div>
                                    <p className="text-sm font-medium text-gray-500">Pièce d'identité du représentant</p>
                                    <a 
                                      href={localSavedFiles.sarlPersonneMoraleFiles[personne.id].pieceIdentiteUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                    >
                                      <FileText className="h-4 w-4 mr-1" />
                                      Voir le document
                                      <ExternalLink className="h-3 w-3 ml-1" />
                                    </a>
                                  </div>
                                )}
                                
                                {localSavedFiles.sarlPersonneMoraleFiles?.[personne.id]?.registreCommerceUrl && (
                                  <div>
                                    <p className="text-sm font-medium text-gray-500">Extrait du registre de commerce</p>
                                    <a 
                                      href={localSavedFiles.sarlPersonneMoraleFiles[personne.id].registreCommerceUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                    >
                                      <FileText className="h-4 w-4 mr-1" />
                                      Voir le document
                                      <ExternalLink className="h-3 w-3 ml-1" />
                                    </a>
                                  </div>
                                )}
                                
                                {localSavedFiles.sarlPersonneMoraleFiles?.[personne.id]?.statutUrl && (
                                  <div>
                                    <p className="text-sm font-medium text-gray-500">Statut de la société</p>
                                    <a 
                                      href={localSavedFiles.sarlPersonneMoraleFiles[personne.id].statutUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                    >
                                      <FileText className="h-4 w-4 mr-1" />
                                      Voir le document
                                      <ExternalLink className="h-3 w-3 ml-1" />
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              )}
            </div>
          )}
          
          {/* SAS Section */}
          {formData.formeJuridique === 'sas' && formData.structure === 'plusieurs' && sasData && (
            <div className="border-b border-gray-200 pb-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-medium text-gray-900">Associés SAS</h3>
                {onEditStep && (
                  <button 
                    onClick={() => onEditStep(5)} 
                    className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                    title="Modifier les informations des associés"
                  >
                    <Pencil className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* Personnes Morales */}
              {sasData.personnesMorales.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center mb-2">
                    <BriefcaseIcon className="h-5 w-5 text-blue-500 mr-2" />
                    <h4 className="text-base font-medium text-gray-700">Personnes Morales</h4>
                  </div>
                  
                  <Accordion type="multiple" className="space-y-2">
                    {sasData.personnesMorales.map((personne, index) => (
                      <AccordionItem 
                        key={`morale-${personne.id || index}`}
                        value={`morale-${personne.id || index}`}
                        className="border border-gray-200 rounded-lg overflow-hidden"
                      >
                        <AccordionTrigger className="px-4 py-3 bg-gray-50 hover:bg-gray-100">
                          <div className="flex items-center text-left">
                            <Building className="h-4 w-4 text-blue-500 mr-2" />
                            <span className="font-medium">{personne.nom_societe}</span>
                            <span className="ml-auto text-sm text-gray-500">{personne.pourcentage}%</span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 py-3">
                          <div className="space-y-4">
                            {/* Company Information */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2">Informations Société</h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Numéro RC</p>
                                  <p className="text-sm text-gray-900">{personne.numero_rc}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Activité</p>
                                  <p className="text-sm text-gray-900">{personne.activite}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Rôle</p>
                                  <p className="text-sm text-gray-900">
                                    {personne.is_president ? 'Président' : 'Associé'}
                                  </p>
                                </div>
                              </div>
                            </div>
                            
                            {/* Représentant légal */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2">Représentant Légal</h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Nom complet</p>
                                  <p className="text-sm text-gray-900">{personne.representant_nom} {personne.representant_prenom}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Nationalité</p>
                                  <p className="text-sm text-gray-900">{personne.representant_nationalite}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Date de naissance</p>
                                  <p className="text-sm text-gray-900">
                                    {new Date(personne.representant_date_naissance).toLocaleDateString('fr-FR')}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Lieu de naissance</p>
                                  <p className="text-sm text-gray-900">{personne.representant_lieu_naissance}</p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Type pièce d'identité</p>
                                  <p className="text-sm text-gray-900">
                                    {personne.representant_type_identite === 'cin' ? 'CIN' : 
                                     personne.representant_type_identite === 'passeport' ? 'Passeport' : 'Carte de séjour'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-gray-500">Numéro pièce d'identité</p>
                                  <p className="text-sm text-gray-900">{personne.representant_numero_identite}</p>
                                </div>
                                <div className="sm:col-span-2">
                                  <p className="text-sm font-medium text-gray-500">Adresse</p>
                                  <p className="text-sm text-gray-900">{personne.representant_adresse_postale}</p>
                                </div>
                              </div>
                            </div>
                            
                            {/* Documents */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-700 mb-2">Documents</h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {localSavedFiles?.sasPersonneMoraleFiles?.[personne.id]?.representant_piece_identite_url && (
                                  <div>
                                    <p className="text-sm font-medium text-gray-500">Pièce d'identité du représentant</p>
                                    <a 
                                      href={localSavedFiles?.sasPersonneMoraleFiles?.[personne.id]?.representant_piece_identite_url || ''}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                    >
                                      <FileText className="h-4 w-4 mr-1" />
                                      Voir le document
                                      <ExternalLink className="h-3 w-3 ml-1" />
                                    </a>
                                  </div>
                                )}
                                
                                {localSavedFiles?.sasPersonneMoraleFiles?.[personne.id]?.registre_commerce_url && (
                                  <div>
                                    <p className="text-sm font-medium text-gray-500">Registre du commerce</p>
                                    <a 
                                      href={localSavedFiles?.sasPersonneMoraleFiles?.[personne.id]?.registre_commerce_url || ''}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                    >
                                      <FileText className="h-4 w-4 mr-1" />
                                      Voir le document
                                      <ExternalLink className="h-3 w-3 ml-1" />
                                    </a>
                                  </div>
                                )}
                                
                                {localSavedFiles?.sasPersonneMoraleFiles?.[personne.id]?.statut_url && (
                                  <div>
                                    <p className="text-sm font-medium text-gray-500">Statuts</p>
                                    <a 
                                      href={localSavedFiles?.sasPersonneMoraleFiles?.[personne.id]?.statut_url || ''}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                    >
                                      <FileText className="h-4 w-4 mr-1" />
                                      Voir le document
                                      <ExternalLink className="h-3 w-3 ml-1" />
                                    </a>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              )}

              {/* Personnes Physiques */}
              {sasData.personnesPhysiques.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center mb-2">
                    <UserIcon className="h-5 w-5 text-blue-500 mr-2" />
                    <h4 className="text-base font-medium text-gray-700">Personnes Physiques</h4>
                  </div>
                  
                  <Accordion type="multiple" className="space-y-2">
                    {sasData.personnesPhysiques.map((personne, index) => (
                      <AccordionItem 
                        key={`physique-${personne.id || index}`}
                        value={`physique-${personne.id || index}`}
                        className="border border-gray-200 rounded-lg overflow-hidden"
                      >
                        <AccordionTrigger className="px-4 py-3 bg-gray-50 hover:bg-gray-100">
                          <div className="flex items-center text-left">
                            <UserIcon className="h-4 w-4 text-blue-500 mr-2" />
                            <span className="font-medium">{personne.nom} {personne.prenom}</span>
                            <span className="ml-auto text-sm text-gray-500">{personne.pourcentage}%</span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="px-4 py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm font-medium text-gray-500">Nationalité</p>
                              <p className="text-sm text-gray-900">{personne.nationalite}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Date de naissance</p>
                              <p className="text-sm text-gray-900">
                                {new Date(personne.date_naissance).toLocaleDateString('fr-FR')}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Lieu de naissance</p>
                              <p className="text-sm text-gray-900">{personne.lieu_naissance}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Type pièce d'identité</p>
                              <p className="text-sm text-gray-900">
                                {personne.type_identite === 'cin' ? 'CIN' : 
                                 personne.type_identite === 'passeport' ? 'Passeport' : 'Carte de séjour'}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Numéro pièce d'identité</p>
                              <p className="text-sm text-gray-900">{personne.numero_identite}</p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-500">Rôle</p>
                              <p className="text-sm text-gray-900">
                                {personne.role === 'president' ? 'Président' : 
                                 personne.role === 'directeur-general' ? 'Directeur général' : 
                                 personne.role === 'autre' ? 'Autre' : 'Ne fait pas partie de la direction'}
                              </p>
                            </div>
                            <div className="sm:col-span-2">
                              <p className="text-sm font-medium text-gray-500">Adresse</p>
                              <p className="text-sm text-gray-900">{personne.adresse_postale}</p>
                            </div>
                            
                            {/* Documents */}
                            {localSavedFiles?.sasPersonnePhysiqueFiles?.[personne.id]?.piece_identite_url && (
                              <div>
                                <p className="text-sm font-medium text-gray-500">Pièce d'identité</p>
                                <a 
                                  href={localSavedFiles?.sasPersonnePhysiqueFiles?.[personne.id]?.piece_identite_url || ''}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                >
                                  <FileText className="h-4 w-4 mr-1" />
                                  Voir le document
                                  <ExternalLink className="h-3 w-3 ml-1" />
                                </a>
                              </div>
                            )}
                            
                            {localSavedFiles?.sasPersonnePhysiqueFiles?.[personne.id]?.justificatif_domicile_url && (
                              <div>
                                <p className="text-sm font-medium text-gray-500">Justificatif de domicile</p>
                                <a 
                                  href={localSavedFiles?.sasPersonnePhysiqueFiles?.[personne.id]?.justificatif_domicile_url || ''}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 mt-1"
                                >
                                  <FileText className="h-4 w-4 mr-1" />
                                  Voir le document
                                  <ExternalLink className="h-3 w-3 ml-1" />
                                </a>
                              </div>
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              )}
            </div>
          )}
          
          {/* Note d'information */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-blue-700 text-sm">
              En soumettant cette demande, vous acceptez d'être contacté par notre équipe pour finaliser votre dossier. Un de nos conseillers vous contactera dans les plus brefs délais.
            </p>
          </div>
        </div>
      </div>
      
      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4">
        <button
          type="button"
          onClick={onPrevious}
          className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Précédent
        </button>
        
        <button
          type="button"
          onClick={onSubmit}
          className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
        >
          <Check className="h-4 w-4 mr-2" />
          Soumettre la demande
        </button>
      </div>
    </div>
  );
};

export default Recap; 