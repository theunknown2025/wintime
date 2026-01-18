import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Save, X, Upload, Building, Check, User as UserIcon, Flag, Calendar, MapPin, CreditCard, Clock, FileText, Download } from 'lucide-react';
import { User } from '../../../../../utils/userService';
import { getUserDemandes } from '../../../../../services/demandeService';
import { saveSarlauAssocie, getSarlauAssocieByDemandeId, getSignedUrlForPieceIdentite, getSignedUrlForJustificatifDomicile, extractFilePath } from '../../../../../services/sarlauService';
import { validateSarlauStepFive, formatValidationErrors } from '../validation/formValidation';
import { SarlauAssocieFormData } from '../../../../../types/sarlau';
import { Switch } from '../../../../../components/ui/switch';

interface SarlauStepFiveProps {
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onComplete: () => void;
  onCancel: () => void;
  user: User;
  isGerant?: boolean;
  onGerantChange?: (isGerant: boolean) => void;
  demandeId?: string;
}

const SarlauStepFive: React.FC<SarlauStepFiveProps> = ({ onNext, onPrevious, onSave, onComplete, onCancel, user, isGerant, onGerantChange, demandeId }) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [existingFiles, setExistingFiles] = useState<{
    pieceIdentiteUrl?: string;
    justificatifDomicileUrl?: string;
  }>({});
  const [formData, setFormData] = useState<SarlauAssocieFormData>({
    capitalSocial: '',
    nom: '',
    prenom: '',
    nationalite: '',
    dateNaissance: '',
    lieuNaissance: '',
    typeIdentite: 'passeport',
    numeroIdentite: '',
    dateValidite: '',
    adressePostale: '',
    isGerant: isGerant !== undefined ? isGerant : true, // Use provided value or default to true
  });
  const [fillCapitalLater, setFillCapitalLater] = useState<boolean>(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSwitchChange = (checked: boolean) => {
    setFormData(prev => ({ ...prev, isGerant: checked }));
    if (onGerantChange) {
      onGerantChange(checked);
    }
  };

  // Handle fill capital later choice
  const handleFillCapitalLaterChoice = (fillLater: boolean) => {
    setFillCapitalLater(fillLater);
    if (fillLater) {
      setFormData(prev => ({ ...prev, capitalSocial: '' }));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'pieceIdentite' | 'justificatifDomicile') => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, [fieldName]: file }));
      if (fieldName === 'pieceIdentite') {
        setExistingFiles(prev => ({ ...prev, pieceIdentiteUrl: undefined }));
      } else if (fieldName === 'justificatifDomicile') {
        setExistingFiles(prev => ({ ...prev, justificatifDomicileUrl: undefined }));
      }
    }
  };

  const getFileNameFromUrl = (url: string): string => {
    const filePath = extractFilePath(url);
    const cleanName = filePath.replace(/^\d+-\d+\./, '');
    return cleanName || 'Document téléchargé';
  };

  const handleViewFile = async (fileUrl: string, fileType: 'pieceIdentite' | 'justificatifDomicile') => {
    try {
      const filePath = extractFilePath(fileUrl);
      let signedUrlResult;
      
      if (fileType === 'pieceIdentite') {
        signedUrlResult = await getSignedUrlForPieceIdentite(filePath);
      } else {
        signedUrlResult = await getSignedUrlForJustificatifDomicile(filePath);
      }
      
      if (signedUrlResult.error) {
        console.error('Error getting signed URL:', signedUrlResult.error);
        setError('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
        return;
      }
      
      if (signedUrlResult.signedUrl) {
        window.open(signedUrlResult.signedUrl, '_blank');
      }
    } catch (error) {
      console.error('Error viewing file:', error);
      setError('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
    }
  };

  const hasFile = (fileType: 'pieceIdentite' | 'justificatifDomicile'): boolean => {
    if (fileType === 'pieceIdentite') {
      return !!(formData.pieceIdentite || existingFiles.pieceIdentiteUrl);
    } else {
      return !!(formData.justificatifDomicile || existingFiles.justificatifDomicileUrl);
    }
  };

  useEffect(() => {
    const fetchExistingData = async () => {
      // Use demandeId prop if provided, otherwise find draft demande
      const targetDemandeId = demandeId;
      
      if (!targetDemandeId && !user?.id) return;
      
      try {
        setLoading(true);
        
        let finalDemandeId = targetDemandeId;
        
        // If no demandeId prop provided, find draft demande (backward compatibility)
        if (!finalDemandeId && user?.id) {
          const { demandes } = await getUserDemandes(user.id);
          const draftDemande = demandes.find(d => d.status === 'draft');
          finalDemandeId = draftDemande?.id;
        }
        
        if (finalDemandeId) {
          const { data, error } = await getSarlauAssocieByDemandeId(finalDemandeId);
          
          if (error && (error as any)?.code !== 'PGRST116') {
            console.warn('Error fetching SARLAU data:', error);
          }
          
          if (data) {
            setFormData({
              capitalSocial: data.capital_social.toString(),
              nom: data.nom,
              prenom: data.prenom,
              nationalite: data.nationalite,
              dateNaissance: data.date_naissance,
              lieuNaissance: data.lieu_naissance,
              typeIdentite: data.type_identite,
              numeroIdentite: data.numero_identite,
              dateValidite: data.date_validite,
              adressePostale: data.adresse_postale,
              isGerant: data.is_gerant
            });
            
            setExistingFiles({
              pieceIdentiteUrl: data.piece_identite_url,
              justificatifDomicileUrl: data.justificatif_domicile_url
            });
          }
        }
      } catch (error) {
        console.error('Error fetching SARLAU data:', error);
        if (error && typeof error === 'object' && (error as any)?.code !== 'PGRST116') {
          setError('Une erreur est survenue lors du chargement des données.');
        }
      } finally {
        setLoading(false);
      }
    };
    
    fetchExistingData();
  }, [user, demandeId]);

  const handleSave = async (andContinue = false) => {
    if (!user?.id) {
      setError('Utilisateur non identifié. Veuillez vous reconnecter.');
      return;
    }
    
    const validationResult = validateSarlauStepFive(formData);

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
      
      const { error: saveError } = await saveSarlauAssocie(formData, draftDemande.id, user.id);
      
      if (saveError) {
        throw saveError;
      }
      
      setSaved(true);
      
      if (andContinue) {
        onNext();
      } else {
        onSave();
      }
    } catch (error) {
      console.error('Error saving SARLAU data:', error);
      setError('Une erreur est survenue lors de l\'enregistrement des données.');
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = () => {
    const validationResult = validateSarlauStepFive(formData);
    return validationResult.isValid;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900">
            Associé Unique de votre SARLAU
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Renseignez les informations vous concernant en tant qu'associé unique de votre Entreprise Unipersonnelle à Responsabilité Limitée (EURL) ou SARL Unipersonnelle.
          </p>
        </div>
        
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-4">
            {error}
          </div>
        )}
        
        {saved && !error && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md mb-4">
            Vos informations ont été enregistrées avec succès !
          </div>
        )}

        <div className="bg-gray-50 rounded-lg p-6 mb-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Capital Social
          </h3>
          
          {/* Option to fill capital later */}
          <div className="mb-6 bg-white p-4 rounded-lg border">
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
            <div className="max-w-xs">
              <label htmlFor="capitalSocial" className="block text-sm font-medium text-gray-700 mb-2">
                Quel est votre capital social ?
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <CreditCard className="h-5 w-5 text-blue-500" />
                </div>
                <input
                  type="number"
                  name="capitalSocial"
                  id="capitalSocial"
                  value={formData.capitalSocial}
                  onChange={handleInputChange}
                  className="pl-10 pr-12 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                  placeholder="Montant"
                  min="1"
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">MAD</span>
                </div>
                {formData.capitalSocial && (
                  <div className="absolute inset-y-0 right-0 pr-8 flex items-center">
                    <Check className="h-5 w-5 text-green-500" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-6">
            Informations de l'Associé Unique
          </h3>
          
          <div className="space-y-8">
            <div className="bg-white rounded-lg p-6 shadow-sm">
              <div className="flex flex-col space-y-4 mb-6">
                <h4 className="text-md font-medium text-gray-900">Gérance</h4>
                <div className="flex items-center justify-center space-x-8 py-2 bg-gray-50 rounded-lg p-4">
                  <span className={`text-sm font-medium ${!formData.isGerant ? 'text-gray-900' : 'text-gray-500'}`}>
                    Non
                  </span>
                  <Switch
                    id="gerant-switch"
                    checked={formData.isGerant || false}
                    onCheckedChange={handleSwitchChange}
                    className="mx-4"
                  />
                  <span className={`text-sm font-medium ${formData.isGerant ? 'text-gray-900' : 'text-gray-500'}`}>
                    Oui
                  </span>
                </div>
                <p className="text-sm text-gray-500 italic">
                  Indiquez si vous souhaitez être le gérant de votre SARLU.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h4 className="text-md font-medium text-gray-900 mb-4">Identité</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="nom" className="block text-sm font-medium text-gray-700 mb-2">
                    Nom
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <UserIcon className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="text"
                      name="nom"
                      id="nom"
                      value={formData.nom}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                      placeholder="Votre nom"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="prenom" className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <UserIcon className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="text"
                      name="prenom"
                      id="prenom"
                      value={formData.prenom}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                      placeholder="Votre prénom"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="nationalite" className="block text-sm font-medium text-gray-700 mb-2">
                    Nationalité
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Flag className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="text"
                      name="nationalite"
                      id="nationalite"
                      value={formData.nationalite}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                      placeholder="Votre nationalité"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dateNaissance" className="block text-sm font-medium text-gray-700 mb-2">
                    Date de naissance
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="date"
                      name="dateNaissance"
                      id="dateNaissance"
                      value={formData.dateNaissance}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="lieuNaissance" className="block text-sm font-medium text-gray-700 mb-2">
                    Lieu de naissance
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <MapPin className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="text"
                      name="lieuNaissance"
                      id="lieuNaissance"
                      value={formData.lieuNaissance}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                      placeholder="Votre lieu de naissance"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h4 className="text-md font-medium text-gray-900 mb-4">Pièce d'identité</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="typeIdentite" className="block text-sm font-medium text-gray-700 mb-2">
                    Type de pièce d'identité
                  </label>
                  <select
                    name="typeIdentite"
                    id="typeIdentite"
                    value={formData.typeIdentite}
                    onChange={handleInputChange}
                    className="py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                  >
                    <option value="passeport">Passeport</option>
                    <option value="cin">CIN</option>
                    <option value="cartesejour">Carte de séjour</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="numeroIdentite" className="block text-sm font-medium text-gray-700 mb-2">
                    Numéro de pièce d'identité
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <CreditCard className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="text"
                      name="numeroIdentite"
                      id="numeroIdentite"
                      value={formData.numeroIdentite}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                      placeholder="Numéro de votre pièce d'identité"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dateValidite" className="block text-sm font-medium text-gray-700 mb-2">
                    Date de validité
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Clock className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="date"
                      name="dateValidite"
                      id="dateValidite"
                      value={formData.dateValidite}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Copie de la pièce d'identité
                  </label>
                  {existingFiles.pieceIdentiteUrl && !formData.pieceIdentite ? (
                    <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              {getFileNameFromUrl(existingFiles.pieceIdentiteUrl)}
                            </p>
                            <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => handleViewFile(existingFiles.pieceIdentiteUrl!, 'pieceIdentite')}
                            className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Voir
                          </button>
                          <label
                            htmlFor="pieceIdentite"
                            className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                          >
                            <Upload className="h-3 w-3 mr-1" />
                            Remplacer
                          </label>
                        </div>
                      </div>
                      <input
                        id="pieceIdentite"
                        name="pieceIdentite"
                        type="file"
                        className="sr-only"
                        onChange={(e) => handleFileChange(e, 'pieceIdentite')}
                        accept=".jpg,.jpeg,.png,.pdf"
                      />
                    </div>
                  ) : formData.pieceIdentite ? (
                    <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">
                              {formData.pieceIdentite.name}
                            </p>
                            <p className="text-xs text-blue-600">
                              {Math.round(formData.pieceIdentite.size / 1024)} KB - Prêt à être téléchargé
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, pieceIdentite: undefined }))}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
                      <div className="space-y-1 text-center">
                        <Upload className="mx-auto h-12 w-12 text-gray-400" />
                        <div className="flex text-sm text-gray-600">
                          <label htmlFor="pieceIdentite" className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                            <span>Télécharger un fichier</span>
                            <input
                              id="pieceIdentite"
                              name="pieceIdentite"
                              type="file"
                              className="sr-only"
                              onChange={(e) => handleFileChange(e, 'pieceIdentite')}
                              accept=".jpg,.jpeg,.png,.pdf"
                            />
                          </label>
                        </div>
                        <p className="text-xs text-gray-500">PNG, JPG, PDF jusqu'à 10MB</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-6 shadow-sm">
              <h4 className="text-md font-medium text-gray-900 mb-4">Adresse</h4>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label htmlFor="adressePostale" className="block text-sm font-medium text-gray-700 mb-2">
                    Adresse postale
                  </label>
                  <div className="mt-1 relative rounded-md shadow-sm">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <MapPin className="h-5 w-5 text-blue-500" />
                    </div>
                    <input
                      type="text"
                      name="adressePostale"
                      id="adressePostale"
                      value={formData.adressePostale}
                      onChange={handleInputChange}
                      className="pl-10 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 block w-full transition-all duration-200 bg-white hover:border-blue-300"
                      placeholder="Votre adresse postale"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Justificatif de domicile
                  </label>
                  {existingFiles.justificatifDomicileUrl && !formData.justificatifDomicile ? (
                    <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              {getFileNameFromUrl(existingFiles.justificatifDomicileUrl)}
                            </p>
                            <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => handleViewFile(existingFiles.justificatifDomicileUrl!, 'justificatifDomicile')}
                            className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Voir
                          </button>
                          <label
                            htmlFor="justificatifDomicile"
                            className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                          >
                            <Upload className="h-3 w-3 mr-1" />
                            Remplacer
                          </label>
                        </div>
                      </div>
                      <input
                        id="justificatifDomicile"
                        name="justificatifDomicile"
                        type="file"
                        className="sr-only"
                        onChange={(e) => handleFileChange(e, 'justificatifDomicile')}
                        accept=".jpg,.jpeg,.png,.pdf"
                      />
                    </div>
                  ) : formData.justificatifDomicile ? (
                    <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">
                              {formData.justificatifDomicile.name}
                            </p>
                            <p className="text-xs text-blue-600">
                              {Math.round(formData.justificatifDomicile.size / 1024)} KB - Prêt à être téléchargé
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, justificatifDomicile: undefined }))}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
                      <div className="space-y-1 text-center">
                        <Upload className="mx-auto h-12 w-12 text-gray-400" />
                        <div className="flex text-sm text-gray-600">
                          <label htmlFor="justificatifDomicile" className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                            <span>Télécharger un fichier</span>
                            <input
                              id="justificatifDomicile"
                              name="justificatifDomicile"
                              type="file"
                              className="sr-only"
                              onChange={(e) => handleFileChange(e, 'justificatifDomicile')}
                              accept=".jpg,.jpeg,.png,.pdf"
                            />
                          </label>
                        </div>
                        <p className="text-xs text-gray-500">PNG, JPG, PDF jusqu'à 10MB</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-between">
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onPrevious}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              disabled={loading}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Précédent
            </button>

            <button
              type="button"
              onClick={() => handleSave(false)}
              className="inline-flex items-center px-4 py-2 border border-blue-300 shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || !isFormValid()}
            >
              <Save className="h-4 w-4 mr-2" />
              Enregistrer
            </button>
          </div>

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              disabled={loading}
            >
              <X className="h-4 w-4 mr-2" />
              Annuler Demande
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={loading || !isFormValid()}
            >
              Suivant
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SarlauStepFive; 