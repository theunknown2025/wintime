import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Save, X, Plus, Trash2, Upload, FileText, Download, Eye } from 'lucide-react';
import { User } from '../../../../../utils/userService';
import { getUserDemandes } from '../../../../../services/demandeService';
import { updateDemandeProgress } from '../../../../../services/demandeService';
import { validateSasStepFive, formatValidationErrors } from '../validation/formValidation';
import { FileWithPreview } from '../../../../../types/file';
import {
  saveSasActionnaires,
  getSasActionnaires,
  deletePersonnePhysiqueFile,
  extractFilePath,
  PersonnePhysique,
  PersonneMorale,
  SasActionnairesFormData,
  getSignedUrlForPersonnePhysiquePieceIdentite,
  getSignedUrlForPersonnePhysiqueJustificatifDomicile,
  getSignedUrlForPersonneMoraleRegistreCommerce,
  getSignedUrlForPersonneMoraleStatut,
  getSignedUrlForPersonneMoraleRepresentantPieceIdentite
} from '../../../../../services/sasActionnairesService';
import {
  deletePersonneMoraleFile,
  PersonneMorale as PersonneMoraleService,
  SasPersonneMoraleFormData
} from '../../../../../services/sasActionnaireMoraleService';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../../../../components/ui/accordion';
import { Input } from '../../../../../components/ui/input';
import { Label } from '../../../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../components/ui/select';
import { RadioGroup, RadioGroupItem } from '../../../../../components/ui/radio-group';
import { Switch } from '../../../../../components/ui/switch';
import { FileUpload } from '../../../../../components/shared/FileUpload';
import { toast } from 'sonner';

interface PresidentInfo {
  type: 'physique' | 'morale';
  index: number;
}

interface SasStepFiveProps {
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onComplete: () => void;
  onCancel: () => void;
  user: User;
}

const SasStepFive: React.FC<SasStepFiveProps> = ({
  onNext,
  onPrevious,
  onSave,
  onComplete,
  onCancel,
  user
}): JSX.Element => {
  const [loading, setLoading] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<SasActionnairesFormData>({
    capitalSocial: 0,
    nombrePersonnesPhysiques: 0,
    nombrePersonnesMorales: 0,
    personnesPhysiques: [],
    personnesMorales: []
  });
  const [currentPresident, setCurrentPresident] = useState<PresidentInfo | null>(null);
  const [fillCapitalLater, setFillCapitalLater] = useState<boolean>(false);

  // Load existing data
  useEffect(() => {
    const fetchExistingData = async () => {
      if (!user?.id) return;
      
      try {
        setLoading(true);
        
        const { demandes } = await getUserDemandes(user.id);
        const draftDemande = demandes.find(d => d.status === 'draft');
        
        if (draftDemande?.id) {
          const { data, error } = await getSasActionnaires(draftDemande.id);
          
          if (error) {
            console.warn('Error fetching SAS data:', error);
            return;
          }
          
          if (data) {
            setFormData({
              capitalSocial: data.capital_social,
              nombrePersonnesPhysiques: data.personnes_physiques.length,
              nombrePersonnesMorales: data.personnes_morales.length,
              personnesPhysiques: data.personnes_physiques,
              personnesMorales: data.personnes_morales
            });
            
            // Find current president
            const presidentPhysique = data.personnes_physiques.findIndex(p => p.is_president);
            const presidentMorale = data.personnes_morales.findIndex(p => p.is_president);
            
            if (presidentPhysique !== -1) {
              setCurrentPresident({ type: 'physique', index: presidentPhysique });
            } else if (presidentMorale !== -1) {
              setCurrentPresident({ type: 'morale', index: presidentMorale });
            }
          }
        }
      } catch (error) {
        console.error('Error fetching SAS data:', error);
        setError('Une erreur est survenue lors du chargement des données.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchExistingData();
  }, [user]);

  // Update personnes arrays when counts change
  useEffect(() => {
    setFormData(prev => {
      const newPersonnesPhysiques = [...prev.personnesPhysiques];
      const newPersonnesMorales = [...prev.personnesMorales];
      
      // Adjust personnes physiques array
      while (newPersonnesPhysiques.length < prev.nombrePersonnesPhysiques) {
        newPersonnesPhysiques.push({
          nom: '',
          prenom: '',
          pourcentage: 0,
          nationalite: '',
          date_naissance: '',
          lieu_naissance: '',
          type_identite: 'cin',
          numero_identite: '',
          date_validite: '',
          adresse_postale: '',
          role: 'non',
          is_president: false,
          is_directeur_general: false,
          is_autre: false,
          is_not_direction: true
        });
      }
      while (newPersonnesPhysiques.length > prev.nombrePersonnesPhysiques) {
        newPersonnesPhysiques.pop();
      }
      
      // Adjust personnes morales array
      while (newPersonnesMorales.length < prev.nombrePersonnesMorales) {
        newPersonnesMorales.push({
          nom_societe: '',
          pourcentage: 0,
          numero_rc: '',
          activite: '',
          is_president: false,
          representant_nom: '',
          representant_prenom: '',
          representant_nationalite: '',
          representant_date_naissance: '',
          representant_lieu_naissance: '',
          representant_type_identite: 'cin',
          representant_numero_identite: '',
          representant_date_validite: '',
          representant_adresse_postale: ''
        });
      }
      while (newPersonnesMorales.length > prev.nombrePersonnesMorales) {
        newPersonnesMorales.pop();
      }
      
      return {
        ...prev,
        personnesPhysiques: newPersonnesPhysiques,
        personnesMorales: newPersonnesMorales
      };
    });
  }, [formData.nombrePersonnesPhysiques, formData.nombrePersonnesMorales]);

  const handleSave = async (andContinue = false) => {
    if (!user?.id) {
      setError('Utilisateur non identifié. Veuillez vous reconnecter.');
      return;
    }
    
    const validationData = {
      capitalSocial: formData.capitalSocial,
      personnesPhysiques: formData.personnesPhysiques,
      personnesMorales: formData.personnesMorales
    };
    
    const validationResult = validateSasStepFive(validationData);
    if (!validationResult.isValid) {
      const errorMessage = formatValidationErrors(validationResult);
      setError(errorMessage);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const { demandes } = await getUserDemandes(user.id);
      const draftDemande = demandes.find(d => d.status === 'draft');
      
      if (!draftDemande?.id) {
        throw new Error('Aucune demande en cours trouvée');
      }
      
      const { error: saveError } = await saveSasActionnaires(formData, draftDemande.id, user.id);
      
      if (saveError) {
        throw saveError;
      }
      
      setSaved(true);
      toast.success('Données enregistrées avec succès');
      
      if (andContinue) {
        await updateDemandeProgress(draftDemande.id, 6, 8);
        onNext();
      } else {
        onSave();
      }
    } catch (error) {
      console.error('Error saving SAS data:', error);
      setError('Une erreur est survenue lors de l\'enregistrement des données.');
      toast.error('Erreur lors de l\'enregistrement');
    } finally {
      setLoading(false);
    }
  };

  const handleCapitalSocialChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseFloat(e.target.value) || 0;
    setFormData(prev => ({ ...prev, capitalSocial: value }));
  };

  // Handle fill capital later choice
  const handleFillCapitalLaterChoice = (fillLater: boolean) => {
    setFillCapitalLater(fillLater);
    if (fillLater) {
      setFormData(prev => ({ ...prev, capitalSocial: 0 }));
    }
  };

  const handlePersonnePhysiqueChange = (index: number, field: keyof PersonnePhysique, value: any) => {
    setFormData(prev => ({
      ...prev,
      personnesPhysiques: prev.personnesPhysiques.map((p, i) => 
        i === index ? { ...p, [field]: value } : p
      )
    }));
  };

  const handlePersonneMoraleChange = (index: number, field: keyof PersonneMorale, value: any) => {
    setFormData(prev => ({
      ...prev,
      personnesMorales: prev.personnesMorales.map((p, i) => 
        i === index ? { ...p, [field]: value } : p
      )
    }));
  };

  const handleFileSelect = (
    index: number, 
    type: 'physique' | 'morale', 
    fileType: string, 
    fileWithPreview: FileWithPreview
  ) => {
    if (type === 'physique') {
      handlePersonnePhysiqueChange(index, fileType as keyof PersonnePhysique, fileWithPreview);
    } else {
      handlePersonneMoraleChange(index, fileType as keyof PersonneMorale, fileWithPreview);
    }
  };

  const handleDeleteFile = async (
    index: number,
    type: 'physique' | 'morale',
    fileType: string
  ) => {
    try {
      if (type === 'physique') {
        const personne = formData.personnesPhysiques[index];
        if (personne.id) {
          const { success, error } = await deletePersonnePhysiqueFile(
            personne.id, 
            fileType as 'piece_identite' | 'justificatif_domicile'
          );
          
          if (!success && error) {
            console.error('Error deleting file:', error);
            toast.error('Erreur lors de la suppression du fichier');
            return;
          }
        }
        
        // Clear from form state
        handlePersonnePhysiqueChange(index, fileType as keyof PersonnePhysique, undefined);
      } else {
        const personne = formData.personnesMorales[index];
        if (personne.id) {
          const { success, error } = await deletePersonneMoraleFile(
            personne.id, 
            fileType as 'registre_commerce' | 'statut' | 'representant_piece_identite'
          );
          
          if (!success && error) {
            console.error('Error deleting file:', error);
            toast.error('Erreur lors de la suppression du fichier');
            return;
          }
        }
        
        // Clear from form state
        handlePersonneMoraleChange(index, fileType as keyof PersonneMorale, undefined);
      }
      
      toast.success('Fichier supprimé avec succès');
    } catch (error) {
      console.error('Error deleting file:', error);
      toast.error('Erreur lors de la suppression du fichier');
    }
  };

  const handleViewFile = async (fileUrl: string, fileType: 'pieceIdentite' | 'justificatifDomicile' | 'registreCommerce' | 'statut' | 'representantPieceIdentite') => {
    try {
      const filePath = extractFilePath(fileUrl);
      let signedUrlResult;
      
      if (fileType === 'pieceIdentite') {
        signedUrlResult = await getSignedUrlForPersonnePhysiquePieceIdentite(filePath);
      } else if (fileType === 'justificatifDomicile') {
        signedUrlResult = await getSignedUrlForPersonnePhysiqueJustificatifDomicile(filePath);
      } else if (fileType === 'registreCommerce') {
        signedUrlResult = await getSignedUrlForPersonneMoraleRegistreCommerce(filePath);
      } else if (fileType === 'statut') {
        signedUrlResult = await getSignedUrlForPersonneMoraleStatut(filePath);
      } else if (fileType === 'representantPieceIdentite') {
        signedUrlResult = await getSignedUrlForPersonneMoraleRepresentantPieceIdentite(filePath);
      } else if (fileType === 'registreCommerce') {
        signedUrlResult = await getSignedUrlForPersonneMoraleRegistreCommerce(filePath);
      } else if (fileType === 'statut') {
        signedUrlResult = await getSignedUrlForPersonneMoraleStatut(filePath);
      } else if (fileType === 'representantPieceIdentite') {
        signedUrlResult = await getSignedUrlForPersonneMoraleRepresentantPieceIdentite(filePath);
      }
      
      if (signedUrlResult?.error) {
        console.error('Error getting signed URL:', signedUrlResult.error);
        toast.error('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
        return;
      }
      
      if (signedUrlResult?.signedUrl) {
        window.open(signedUrlResult.signedUrl, '_blank');
      } else {
        console.error('No signed URL returned');
        toast.error('Aucune URL signée retournée pour ce fichier.');
      }
    } catch (error) {
      console.error('Error viewing file:', error);
      toast.error('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
    }
  };

  const handlePresidentChange = (type: 'physique' | 'morale', index: number, isPresident: boolean) => {
    // Clear current president
    if (currentPresident) {
      if (currentPresident.type === 'physique') {
        handlePersonnePhysiqueChange(currentPresident.index, 'is_president', false);
        handlePersonnePhysiqueChange(currentPresident.index, 'role', 'non');
      } else {
        handlePersonneMoraleChange(currentPresident.index, 'is_president', false);
      }
    }
    
    // Set new president
    if (isPresident) {
      if (type === 'physique') {
        handlePersonnePhysiqueChange(index, 'is_president', true);
        handlePersonnePhysiqueChange(index, 'role', 'president');
      } else {
        handlePersonneMoraleChange(index, 'is_president', true);
      }
      setCurrentPresident({ type, index });
    } else {
      setCurrentPresident(null);
    }
  };

  const hasFile = (
    index: number,
    type: 'physique' | 'morale',
    fileType: string
  ): boolean => {
    if (type === 'physique') {
      const personne = formData.personnesPhysiques[index];
      if (!personne) return false;
      
      const fileProperty = personne[fileType as keyof PersonnePhysique] as FileWithPreview | undefined;
      return !!fileProperty;
    } else {
      const personne = formData.personnesMorales[index];
      if (!personne) return false;
      
      const fileProperty = personne[fileType as keyof PersonneMorale] as FileWithPreview | undefined;
      return !!fileProperty;
    }
  };

  const getFileNameFromPath = (filePath: string): string => {
    const fileName = extractFilePath(filePath);
    return fileName.replace(/^\d+-\d+\./, '') || 'Document téléchargé';
  };

  const isFormValid = () => {
    const validationData = {
      capitalSocial: formData.capitalSocial,
      personnesPhysiques: formData.personnesPhysiques,
      personnesMorales: formData.personnesMorales
    };
    const validationResult = validateSasStepFive(validationData);
    return validationResult.isValid;
  };

  const formatCapital = (value: number) => {
    return new Intl.NumberFormat('fr-FR').format(value);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Actionnaires et Capital Social
          </h2>
          <p className="text-gray-600">
            Renseignez les informations relatives au capital social et aux actionnaires de votre SAS.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {saved && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-green-700">Données sauvegardées avec succès !</p>
          </div>
        )}

        {/* Capital Social Section */}
        <div className="mb-8">
          <Label htmlFor="capital-social" className="text-base font-medium">
            Capital Social (en Dirhams)
          </Label>
          
          {/* Option to fill capital later */}
          <div className="mt-4 mb-6 bg-gray-50 p-4 rounded-lg border">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="fillCapitalLater"
                  checked={fillCapitalLater}
                  onChange={(e) => handleFillCapitalLaterChoice(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="fillCapitalLater" className="text-sm font-medium text-gray-900">
                  Renseigner plus tard
                </label>
              </div>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                Optionnel
              </span>
            </div>
            <p className="mt-2 text-xs text-gray-500 ml-7">
              Vous pourrez définir le capital social ultérieurement dans le processus
            </p>
          </div>
          
          {!fillCapitalLater && (
            <div>
              <div className="mt-2 relative">
                <Input
                  id="capital-social"
                  type="number"
                  value={formData.capitalSocial}
                  onChange={handleCapitalSocialChange}
                  className="pr-12 text-right"
                  placeholder="0"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">DH</span>
                </div>
              </div>
              <p className="mt-1 text-sm text-gray-500">
                {formData.capitalSocial > 0 && `${formData.capitalSocial.toLocaleString('fr-FR')} dirhams`}
              </p>
            </div>
          )}
        </div>

        {/* Personnes Physiques Section */}
        <div className="mb-8">
          <div className="mb-4">
            <Label htmlFor="nb-personnes-physiques">Nombre de personnes physiques</Label>
            <Input
              id="nb-personnes-physiques"
              type="number"
              min="0"
              value={formData.nombrePersonnesPhysiques}
              onChange={(e) => {
                const value = parseInt(e.target.value) || 0;
                setFormData(prev => ({ ...prev, nombrePersonnesPhysiques: value }));
              }}
              className="mt-1 max-w-xs"
              placeholder="0"
            />
          </div>

          {formData.personnesPhysiques.map((personne, index) => (
            <Accordion type="single" collapsible className="mb-4" key={`physique-${index}`}>
              <AccordionItem value={`personne-physique-${index}`}>
                <AccordionTrigger className="text-left">
                  <span className="font-medium">
                    Personne physique {index + 1}
                    {personne.nom && personne.prenom && ` - ${personne.nom} ${personne.prenom}`}
                    {personne.is_president && ' (Président)'}
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Nom</Label>
                        <Input
                          className="mt-1"
                          placeholder="Nom"
                          value={personne.nom}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'nom', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Prénom</Label>
                        <Input
                          className="mt-1"
                          placeholder="Prénom"
                          value={personne.prenom}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'prenom', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Pourcentage (%)</Label>
                        <Input
                          type="number"
                          className="mt-1"
                          placeholder="Pourcentage"
                          value={personne.pourcentage}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'pourcentage', parseInt(e.target.value))}
                        />
                      </div>
                      <div>
                        <Label>Nationalité</Label>
                        <Input
                          className="mt-1"
                          placeholder="Nationalité"
                          value={personne.nationalite}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'nationalite', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Date de naissance</Label>
                        <Input
                          type="date"
                          className="mt-1"
                          value={personne.date_naissance}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'date_naissance', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Lieu de naissance</Label>
                        <Input
                          className="mt-1"
                          placeholder="Lieu de naissance"
                          value={personne.lieu_naissance}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'lieu_naissance', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Type de pièce d'identité</Label>
                        <Select
                          value={personne.type_identite}
                          onValueChange={(value) => handlePersonnePhysiqueChange(index, 'type_identite', value as 'passeport' | 'cin' | 'carte_sejour')}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Sélectionnez le type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="passeport">Passeport</SelectItem>
                            <SelectItem value="cin">CIN</SelectItem>
                            <SelectItem value="carte_sejour">Carte de séjour</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Numéro de la pièce</Label>
                        <Input
                          className="mt-1"
                          placeholder="Numéro"
                          value={personne.numero_identite}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'numero_identite', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Date de fin de validité</Label>
                        <Input
                          type="date"
                          className="mt-1"
                          value={personne.date_validite}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'date_validite', e.target.value)}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <Label>Adresse postale</Label>
                        <Input
                          className="mt-1"
                          placeholder="Adresse complète"
                          value={personne.adresse_postale}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'adresse_postale', e.target.value)}
                        />
                      </div>
                      
                      {/* File uploads */}
                      <div>
                        <Label>Pièce d'identité (PNG, JPG, PDF - Max 10MB)</Label>
                        {hasFile(index, 'physique', 'piece_identite') ? (
                          <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-8 w-8 text-green-600" />
                                <div>
                                  <p className="text-sm font-medium text-green-800">
                                    {personne.piece_identite?.name || 'Pièce d\'identité'}
                                  </p>
                                  <p className="text-xs text-green-600">Fichier téléchargé</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  type="button"
                                  onClick={() => personne.piece_identite?.preview && handleViewFile(personne.piece_identite.preview, 'pieceIdentite')}
                                  className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                >
                                  <Download className="h-3 w-3 mr-1" />
                                  Voir
                                </button>
                                <label
                                  htmlFor={`pieceIdentite-${index}`}
                                  className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                >
                                  <Upload className="h-3 w-3 mr-1" />
                                  Remplacer
                                </label>
                              </div>
                            </div>
                            <input
                              id={`pieceIdentite-${index}`}
                              name="pieceIdentite"
                              type="file"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const fileWithPreview = file as FileWithPreview;
                                  fileWithPreview.preview = URL.createObjectURL(file);
                                  handleFileSelect(index, 'physique', 'piece_identite', fileWithPreview);
                                }
                              }}
                              accept=".jpg,.jpeg,.png,.pdf"
                            />
                          </div>
                        ) : (
                          <FileUpload
                            onFileSelect={(file) => handleFileSelect(index, 'physique', 'piece_identite', file)}
                            acceptedFileTypes={['image/png', 'image/jpeg', 'application/pdf']}
                            maxFileSize={10}
                          />
                        )}
                      </div>
                      
                      <div>
                        <Label>Justificatif de domicile</Label>
                        {hasFile(index, 'physique', 'justificatif_domicile') ? (
                          <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-8 w-8 text-green-600" />
                                <div>
                                  <p className="text-sm font-medium text-green-800">
                                    {personne.justificatif_domicile?.name || 'Justificatif de domicile'}
                                  </p>
                                  <p className="text-xs text-green-600">Fichier téléchargé</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  type="button"
                                  onClick={() => personne.justificatif_domicile?.preview && handleViewFile(personne.justificatif_domicile.preview, 'justificatifDomicile')}
                                  className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                >
                                  <Download className="h-3 w-3 mr-1" />
                                  Voir
                                </button>
                                <label
                                  htmlFor={`justificatifDomicile-${index}`}
                                  className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                >
                                  <Upload className="h-3 w-3 mr-1" />
                                  Remplacer
                                </label>
                              </div>
                            </div>
                            <input
                              id={`justificatifDomicile-${index}`}
                              name="justificatifDomicile"
                              type="file"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const fileWithPreview = file as FileWithPreview;
                                  fileWithPreview.preview = URL.createObjectURL(file);
                                  handleFileSelect(index, 'physique', 'justificatif_domicile', fileWithPreview);
                                }
                              }}
                              accept=".jpg,.jpeg,.png,.pdf"
                            />
                          </div>
                        ) : (
                          <FileUpload
                            onFileSelect={(file) => handleFileSelect(index, 'physique', 'justificatif_domicile', file)}
                            acceptedFileTypes={['image/png', 'image/jpeg', 'application/pdf']}
                            maxFileSize={10}
                          />
                        )}
                      </div>
                    </div>
                    
                    {/* President selection */}
                    <div className="border-t pt-4">
                      <div className="flex items-center space-x-3">
                        <Switch
                          id={`president-physique-${index}`}
                          checked={personne.is_president || false}
                          onCheckedChange={(checked) => handlePresidentChange('physique', index, checked)}
                        />
                        <Label htmlFor={`president-physique-${index}`} className="text-sm font-medium">
                          Désigner comme président
                        </Label>
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          ))}
        </div>

        {/* Personnes Morales Section */}
        <div className="mb-8">
          <div className="mb-4">
            <Label htmlFor="nb-personnes-morales">Nombre de personnes morales</Label>
            <Input
              id="nb-personnes-morales"
              type="number"
              min="0"
              value={formData.nombrePersonnesMorales}
              onChange={(e) => {
                const value = parseInt(e.target.value) || 0;
                setFormData(prev => ({ ...prev, nombrePersonnesMorales: value }));
              }}
              className="mt-1 max-w-xs"
              placeholder="0"
            />
          </div>

          {formData.personnesMorales.map((personne, index) => (
            <Accordion type="single" collapsible className="mb-4" key={`morale-${index}`}>
              <AccordionItem value={`personne-morale-${index}`}>
                <AccordionTrigger className="text-left">
                  <span className="font-medium">
                    Personne morale {index + 1}
                    {personne.nom_societe && ` - ${personne.nom_societe}`}
                    {personne.is_president && ' (Président)'}
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4 p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Nom de la société</Label>
                        <Input
                          className="mt-1"
                          placeholder="Nom de la société"
                          value={personne.nom_societe}
                          onChange={(e) => handlePersonneMoraleChange(index, 'nom_societe', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Pourcentage (%)</Label>
                        <Input
                          type="number"
                          className="mt-1"
                          placeholder="Pourcentage"
                          value={personne.pourcentage}
                          onChange={(e) => handlePersonneMoraleChange(index, 'pourcentage', parseInt(e.target.value))}
                        />
                      </div>
                      <div>
                        <Label>Numéro RC</Label>
                        <Input
                          className="mt-1"
                          placeholder="Numéro du registre de commerce"
                          value={personne.numero_rc}
                          onChange={(e) => handlePersonneMoraleChange(index, 'numero_rc', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Activité</Label>
                        <Input
                          className="mt-1"
                          placeholder="Activité de la société"
                          value={personne.activite}
                          onChange={(e) => handlePersonneMoraleChange(index, 'activite', e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Representant Section */}
                    <div className="border-t pt-4">
                      <h4 className="text-lg font-medium mb-4">Représentant légal</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Nom</Label>
                          <Input
                            className="mt-1"
                            placeholder="Nom du représentant"
                            value={personne.representant_nom}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_nom', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Prénom</Label>
                          <Input
                            className="mt-1"
                            placeholder="Prénom du représentant"
                            value={personne.representant_prenom}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_prenom', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Nationalité</Label>
                          <Input
                            className="mt-1"
                            placeholder="Nationalité"
                            value={personne.representant_nationalite}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_nationalite', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Date de naissance</Label>
                          <Input
                            type="date"
                            className="mt-1"
                            value={personne.representant_date_naissance}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_date_naissance', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Lieu de naissance</Label>
                          <Input
                            className="mt-1"
                            placeholder="Lieu de naissance"
                            value={personne.representant_lieu_naissance}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_lieu_naissance', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Type de pièce d'identité</Label>
                          <Select
                            value={personne.representant_type_identite}
                            onValueChange={(value) => handlePersonneMoraleChange(index, 'representant_type_identite', value as 'passeport' | 'cin' | 'carte_sejour')}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue placeholder="Sélectionnez le type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="passeport">Passeport</SelectItem>
                              <SelectItem value="cin">CIN</SelectItem>
                              <SelectItem value="carte_sejour">Carte de séjour</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Numéro de la pièce</Label>
                          <Input
                            className="mt-1"
                            placeholder="Numéro"
                            value={personne.representant_numero_identite}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_numero_identite', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label>Date de fin de validité</Label>
                          <Input
                            type="date"
                            className="mt-1"
                            value={personne.representant_date_validite}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_date_validite', e.target.value)}
                          />
                        </div>
                        <div className="md:col-span-2">
                          <Label>Adresse postale</Label>
                          <Input
                            className="mt-1"
                            placeholder="Adresse complète"
                            value={personne.representant_adresse_postale}
                            onChange={(e) => handlePersonneMoraleChange(index, 'representant_adresse_postale', e.target.value)}
                          />
                        </div>

                        {/* File uploads for personne morale */}
                        <div>
                          <Label>Registre de commerce (PNG, JPG, PDF - Max 10MB)</Label>
                          {hasFile(index, 'morale', 'registre_commerce_file') ? (
                            <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <FileText className="h-8 w-8 text-green-600" />
                                  <div>
                                    <p className="text-sm font-medium text-green-800">
                                      {personne.registre_commerce_file?.name || 'Registre de commerce'}
                                    </p>
                                    <p className="text-xs text-green-600">Fichier téléchargé</p>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => personne.registre_commerce_file?.preview && handleViewFile(personne.registre_commerce_file.preview, 'registreCommerce')}
                                    className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                  >
                                    <Download className="h-3 w-3 mr-1" />
                                    Voir
                                  </button>
                                  <label
                                    htmlFor={`registreCommerce-${index}`}
                                    className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                  >
                                    <Upload className="h-3 w-3 mr-1" />
                                    Remplacer
                                  </label>
                                </div>
                              </div>
                              <input
                                id={`registreCommerce-${index}`}
                                name="registreCommerce"
                                type="file"
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const fileWithPreview = file as FileWithPreview;
                                    fileWithPreview.preview = URL.createObjectURL(file);
                                    handleFileSelect(index, 'morale', 'registre_commerce_file', fileWithPreview);
                                  }
                                }}
                                accept=".jpg,.jpeg,.png,.pdf"
                              />
                            </div>
                          ) : (
                            <FileUpload
                              onFileSelect={(file) => handleFileSelect(index, 'morale', 'registre_commerce_file', file)}
                              acceptedFileTypes={['image/png', 'image/jpeg', 'application/pdf']}
                              maxFileSize={10}
                            />
                          )}
                        </div>

                        <div>
                          <Label>Statut de la société (PNG, JPG, PDF - Max 10MB)</Label>
                          {hasFile(index, 'morale', 'statut_file') ? (
                            <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <FileText className="h-8 w-8 text-green-600" />
                                  <div>
                                    <p className="text-sm font-medium text-green-800">
                                      {personne.statut_file?.name || 'Statut de la société'}
                                    </p>
                                    <p className="text-xs text-green-600">Fichier téléchargé</p>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => personne.statut_file?.preview && handleViewFile(personne.statut_file.preview, 'statut')}
                                    className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                  >
                                    <Download className="h-3 w-3 mr-1" />
                                    Voir
                                  </button>
                                  <label
                                    htmlFor={`statut-${index}`}
                                    className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                  >
                                    <Upload className="h-3 w-3 mr-1" />
                                    Remplacer
                                  </label>
                                </div>
                              </div>
                              <input
                                id={`statut-${index}`}
                                name="statut"
                                type="file"
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const fileWithPreview = file as FileWithPreview;
                                    fileWithPreview.preview = URL.createObjectURL(file);
                                    handleFileSelect(index, 'morale', 'statut_file', fileWithPreview);
                                  }
                                }}
                                accept=".jpg,.jpeg,.png,.pdf"
                              />
                            </div>
                          ) : (
                            <FileUpload
                              onFileSelect={(file) => handleFileSelect(index, 'morale', 'statut_file', file)}
                              acceptedFileTypes={['image/png', 'image/jpeg', 'application/pdf']}
                              maxFileSize={10}
                            />
                          )}
                        </div>

                        <div className="md:col-span-2">
                          <Label>Pièce d'identité du représentant (PNG, JPG, PDF - Max 10MB)</Label>
                          {hasFile(index, 'morale', 'representant_piece_identite_file') ? (
                            <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <FileText className="h-8 w-8 text-green-600" />
                                  <div>
                                    <p className="text-sm font-medium text-green-800">
                                      {personne.representant_piece_identite_file?.name || 'Pièce d\'identité du représentant'}
                                    </p>
                                    <p className="text-xs text-green-600">Fichier téléchargé</p>
                                  </div>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <button
                                    type="button"
                                    onClick={() => personne.representant_piece_identite_file?.preview && handleViewFile(personne.representant_piece_identite_file.preview, 'representantPieceIdentite')}
                                    className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                  >
                                    <Download className="h-3 w-3 mr-1" />
                                    Voir
                                  </button>
                                  <label
                                    htmlFor={`representantPieceIdentite-${index}`}
                                    className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                  >
                                    <Upload className="h-3 w-3 mr-1" />
                                    Remplacer
                                  </label>
                                </div>
                              </div>
                              <input
                                id={`representantPieceIdentite-${index}`}
                                name="representantPieceIdentite"
                                type="file"
                                className="sr-only"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const fileWithPreview = file as FileWithPreview;
                                    fileWithPreview.preview = URL.createObjectURL(file);
                                    handleFileSelect(index, 'morale', 'representant_piece_identite_file', fileWithPreview);
                                  }
                                }}
                                accept=".jpg,.jpeg,.png,.pdf"
                              />
                            </div>
                          ) : (
                            <FileUpload
                              onFileSelect={(file) => handleFileSelect(index, 'morale', 'representant_piece_identite_file', file)}
                              acceptedFileTypes={['image/png', 'image/jpeg', 'application/pdf']}
                              maxFileSize={10}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* President selection */}
                    <div className="border-t pt-4">
                      <div className="flex items-center space-x-3">
                        <Switch
                          id={`president-morale-${index}`}
                          checked={personne.is_president || false}
                          onCheckedChange={(checked) => handlePresidentChange('morale', index, checked)}
                        />
                        <Label htmlFor={`president-morale-${index}`} className="text-sm font-medium">
                          Désigner comme président
                        </Label>
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex justify-between pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Précédent
          </button>
          
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              Sauvegarder
            </button>
            
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={loading || !isFormValid()}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <ArrowRight className="mr-2 h-4 w-4" />
              )}
              Continuer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SasStepFive; 