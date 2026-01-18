import React, { useState, useEffect } from 'react';
import { User } from '../../../../../utils/userService';
import { saveStep3, getDemandeById } from '../../../../../services/demandeService';
import { fileUploadService } from '../../../../../utils/fileUploadService';
import { ArrowLeft, ArrowRight, Save, X, Check, FileText, Building, Home, Upload, Download } from 'lucide-react';
import { supabase } from '../../../../../utils/supabaseClient';

interface StepThreeProp {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onCancel: () => void;
  user: User;
  demandeId: string;
}

const StepThree: React.FC<StepThreeProp> = ({
  formData,
  setFormData,
  onNext,
  onPrevious,
  onCancel,
  onSave,
  user,
  demandeId
}) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  // Add state for existing files
  const [existingFiles, setExistingFiles] = useState<{
    certificateFile?: { name: string; path: string };
    domiciliationFile?: { name: string; path: string };
    bailFile?: { name: string; path: string };
  }>({});

  // Helper function to get file name from path
  const getFileNameFromPath = (filePath: string): string => {
    const parts = filePath.split('/');
    const fileName = parts[parts.length - 1];
    // Remove user ID and timestamp prefix if present
    const cleanName = fileName.replace(/^\d+_\d+\./, '');
    return cleanName || 'Document téléchargé';
  };

  // Helper function to handle file viewing
  const handleViewFile = async (filePath: string, fileType: 'certificate' | 'domiciliation' | 'bail') => {
    try {
      console.log('=== VIEW FILE DEBUG ===');
      console.log('File path:', filePath);
      console.log('File type:', fileType);
      
      const signedUrl = await fileUploadService.getFileUrl(filePath);
      
      console.log('Signed URL result:', signedUrl);
      
      if (!signedUrl) {
        const errorMessage = `Erreur lors de l'accès au fichier ${fileType}. Le fichier n'existe peut-être plus.`;
        console.error(errorMessage);
        setError(errorMessage);
        return;
      }
      
      window.open(signedUrl, '_blank');
    } catch (error) {
      console.error('Error viewing file:', error);
      setError(`Erreur lors de l'accès au fichier ${fileType}. Veuillez réessayer.`);
    }
  };

  // Helper function to remove existing file and show upload area
  const handleReplaceFile = (fileType: 'certificateFile' | 'domiciliationFile' | 'bailFile') => {
    setExistingFiles(prev => ({ ...prev, [fileType]: undefined }));
    setFormData({ ...formData, [fileType]: undefined });
    setSaveSuccess(false);
  };

  // Load existing data when component mounts
  useEffect(() => {
    const loadExistingData = async () => {
      try {
        setLoading(true);
        setError(null);

        if (!demandeId || demandeId.trim() === '') {
          setError('ID de demande manquant. Veuillez actualiser la page ou retourner à la liste des demandes.');
          return;
        }

        // Load document creation data directly for the specific demande
        const { data: docData, error: docError } = await supabase
          .from('document_creation')
          .select('*')
          .eq('demande_id', demandeId)
          .single();

        if (docError && docError.code !== 'PGRST116') { // PGRST116 = no rows returned
          console.error('Error loading document data:', docError);
          setError('Erreur lors du chargement des données de la demande.');
          return;
        }

        if (docData) {
          // Set basic form data
          const updatedFormData = {
            ...formData,
            hasCertificate: docData.has_certificate,
            companyNames: docData.company_names || ['', '', ''],
            fillNamesLater: docData.fill_names_later || false,
            locationType: docData.location_type,
            domiciliationTrustUs: docData.domiciliation_trust_us,
            bailAssistance: docData.bail_assistance
          };

          // Set existing files info
          const existingFilesData: any = {};
          
          if (docData.certificate_file) {
            existingFilesData.certificateFile = {
              name: getFileNameFromPath(docData.certificate_file),
              path: docData.certificate_file
            };
          }

          if (docData.domiciliation_file) {
            existingFilesData.domiciliationFile = {
              name: getFileNameFromPath(docData.domiciliation_file),
              path: docData.domiciliation_file
            };
          }

          if (docData.bail_file) {
            existingFilesData.bailFile = {
              name: getFileNameFromPath(docData.bail_file),
              path: docData.bail_file
            };
          }

          setExistingFiles(existingFilesData);
          setFormData(updatedFormData);
          console.log('Loaded existing document data for demande:', demandeId);
        } else {
          // No existing data found
          console.log('No existing document data found for demande:', demandeId);
        }
      } catch (err) {
        console.error('Error loading existing data:', err);
        setError('Une erreur est survenue lors du chargement des données existantes');
      } finally {
        setLoading(false);
      }
    };

    loadExistingData();
  }, [demandeId, setFormData]);

  // Handle certificate negative choice
  const handleCertificateChoice = (hasCertificate: boolean) => {
    setFormData({ ...formData, hasCertificate });
    setSaveSuccess(false);
  };

  // Handle company name input
  const handleCompanyNameChange = (index: number, value: string) => {
    const companyNames = [...(formData.companyNames || ['', '', ''])];
    companyNames[index] = value;
    setFormData({ ...formData, companyNames });
    setSaveSuccess(false);
  };

  // Handle fill names later choice
  const handleFillNamesLaterChoice = (fillLater: boolean) => {
    setFormData({ 
      ...formData, 
      fillNamesLater: fillLater,
      // Clear company names if choosing to fill later
      companyNames: fillLater ? ['', '', ''] : formData.companyNames || ['', '', '']
    });
    setSaveSuccess(false);
  };

  // Handle domiciliation/bail choice
  const handleDomiciliationBailChoice = (choice: 'domiciliation' | 'bail') => {
    setFormData({ ...formData, locationType: choice });
    setSaveSuccess(false);
  };

  // Handle sub-option for domiciliation
  const handleDomiciliationTrustChoice = (trustUs: boolean) => {
    setFormData({ ...formData, domiciliationTrustUs: trustUs });
    setSaveSuccess(false);
  };

  // Handle sub-option for bail
  const handleBailAssistanceChoice = (needAssistance: boolean) => {
    setFormData({ ...formData, bailAssistance: needAssistance });
    setSaveSuccess(false);
  };

  // Handle file upload for certificate
  const handleCertificateUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setFormData({ ...formData, certificateFile: event.target.files[0] });
      setExistingFiles(prev => ({ ...prev, certificateFile: undefined }));
      setSaveSuccess(false);
    }
  };

  // Handle file upload for domiciliation
  const handleDomiciliationUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setFormData({ ...formData, domiciliationFile: event.target.files[0] });
      setExistingFiles(prev => ({ ...prev, domiciliationFile: undefined }));
      setSaveSuccess(false);
    }
  };

  // Handle file upload for bail
  const handleBailUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setFormData({ ...formData, bailFile: event.target.files[0] });
      setExistingFiles(prev => ({ ...prev, bailFile: undefined }));
      setSaveSuccess(false);
    }
  };

  const saveToDatabase = async () => {
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      // Basic validation
      if (formData.hasCertificate === undefined) {
        setError('Veuillez indiquer si vous disposez d\'un certificat négatif');
        setSaving(false);
        return;
      }

      if (formData.hasCertificate === false && formData.fillNamesLater !== true && (!formData.companyNames || !formData.companyNames.some((name: string) => name.trim()))) {
        setError('Veuillez proposer au moins un nom pour votre société ou choisir de renseigner plus tard');
        setSaving(false);
        return;
      }

      if (!formData.locationType) {
        setError('Veuillez choisir entre domiciliation ou bail');
        setSaving(false);
        return;
      }

      if (formData.locationType === 'domiciliation' && formData.domiciliationTrustUs === undefined) {
        setError('Veuillez indiquer si vous souhaitez nous confier la domiciliation');
        setSaving(false);
        return;
      }

      if (formData.locationType === 'bail' && formData.bailAssistance === undefined) {
        setError('Veuillez indiquer si vous souhaitez être accompagné pour la rédaction du bail');
        setSaving(false);
        return;
      }

      // Check if user ID exists
      if (!user.id) {
        setError('ID utilisateur non défini');
        setSaving(false);
        return;
      }

      // Validate demande ID
      if (!demandeId || demandeId.trim() === '') {
        setError('ID de demande manquant. Veuillez actualiser la page ou retourner à la liste des demandes.');
        setSaving(false);
        return;
      }

      // Get existing document data to preserve unchanged files
      const { data: existingDocData } = await supabase
        .from('document_creation')
        .select('certificate_file, domiciliation_file, bail_file')
        .eq('demande_id', demandeId)
        .single();

      // Initialize file paths with existing values to preserve them
      let certificateFilePath = existingDocData?.certificate_file || '';
      let domiciliationFilePath = existingDocData?.domiciliation_file || '';
      let bailFilePath = existingDocData?.bail_file || '';
      
      // Upload certificate file if exists
      if (formData.hasCertificate && formData.certificateFile) {
        if (formData.certificateFile instanceof File) {
          // New file to upload
          const uploadResult = await fileUploadService.uploadFile(
            formData.certificateFile,
            'certificates',
            user.id
          );
          
          if (uploadResult.error) {
            setError('Erreur lors de l\'upload du certificat: ' + uploadResult.error.message);
            setSaving(false);
            return;
          }
          
          certificateFilePath = uploadResult.filePath || '';
        } else if (formData.certificateFile.path) {
          // Existing file, use the stored path
          certificateFilePath = formData.certificateFile.path;
        }
      } else if (formData.hasCertificate === false) {
        // User chose "No" for certificate, clear the certificate file
        certificateFilePath = '';
      }
      
      // Upload domiciliation file if exists
      if (formData.locationType === 'domiciliation' && 
          formData.domiciliationTrustUs === false && 
          formData.domiciliationFile) {
        if (formData.domiciliationFile instanceof File) {
          // New file to upload
          const uploadResult = await fileUploadService.uploadFile(
            formData.domiciliationFile,
            'domiciliations',
            user.id
          );
          
          if (uploadResult.error) {
            setError('Erreur lors de l\'upload de la domiciliation: ' + uploadResult.error.message);
            setSaving(false);
            return;
          }
          
          domiciliationFilePath = uploadResult.filePath || '';
        } else if (formData.domiciliationFile.path) {
          // Existing file, use the stored path
          domiciliationFilePath = formData.domiciliationFile.path;
        }
      } else if (formData.locationType === 'bail' || formData.domiciliationTrustUs === true) {
        // User chose bail or trust us with domiciliation, clear the domiciliation file
        domiciliationFilePath = '';
      }
      
      // Upload bail file if exists
      if (formData.locationType === 'bail' && 
          formData.bailAssistance === false && 
          formData.bailFile) {
        if (formData.bailFile instanceof File) {
          // New file to upload
          const uploadResult = await fileUploadService.uploadFile(
            formData.bailFile,
            'bails',
            user.id
          );
          
          if (uploadResult.error) {
            setError('Erreur lors de l\'upload du bail: ' + uploadResult.error.message);
            setSaving(false);
            return;
          }
          
          bailFilePath = uploadResult.filePath || '';
        } else if (formData.bailFile.path) {
          // Existing file, use the stored path
          bailFilePath = formData.bailFile.path;
        }
      } else if (formData.locationType === 'domiciliation' || formData.bailAssistance === true) {
        // User chose domiciliation or needs assistance with bail, clear the bail file
        bailFilePath = '';
      }
      
      // Prepare data for saving
      const saveData = {
        has_certificate: formData.hasCertificate,
        certificate_file: certificateFilePath,
        company_names: formData.companyNames || [],
        fill_names_later: formData.fillNamesLater || false,
        location_type: formData.locationType,
        domiciliation_trust_us: formData.domiciliationTrustUs,
        domiciliation_file: domiciliationFilePath,
        bail_assistance: formData.bailAssistance,
        bail_file: bailFilePath
      };
      
      // Log data that will be saved (for debugging)
      console.log('Step 3 data to save:', saveData);
      
      // Call the actual service function
      const response = await saveStep3(demandeId, saveData);
      
      if (response.error) {
        console.error('Error from service:', response.error);
        setError(response.error.message || 'Une erreur est survenue lors de l\'enregistrement');
        setSaving(false);
        return;
      }
      
      setSaveSuccess(true);
    } catch (err) {
      console.error('Error saving step 3:', err);
      setError('Une erreur est survenue lors de l\'enregistrement de vos informations');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    saveToDatabase();
    onSave();
  };

  const handleNextClick = async () => {
    await saveToDatabase();
    if (!error) {
      onNext();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        <span className="ml-4 text-gray-600">Chargement des données...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold text-gray-900">Documents Création</h2>
      
      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-md">
          {error}
        </div>
      )}

      {saveSuccess && (
        <div className="p-4 bg-green-50 text-green-700 rounded-md">
          Vos informations ont été enregistrées avec succès.
        </div>
      )}
      
      <div className="space-y-8">
        {/* Question 1: Certificate */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Disposez-vous d'un certificat négatif ?
          </h3>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div 
              onClick={() => handleCertificateChoice(true)}
              className={`
                cursor-pointer rounded-lg p-4 transition-all duration-200
                ${formData.hasCertificate === true 
                  ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                  : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                }
              `}
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div className={`
                  p-3 rounded-full
                  ${formData.hasCertificate === true ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                `}>
                  <Check className="h-10 w-10" />
                </div>
                <div className="font-medium text-gray-900">Oui</div>
              </div>
            </div>
            
            <div 
              onClick={() => handleCertificateChoice(false)}
              className={`
                cursor-pointer rounded-lg p-4 transition-all duration-200
                ${formData.hasCertificate === false 
                  ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                  : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                }
              `}
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div className={`
                  p-3 rounded-full
                  ${formData.hasCertificate === false ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                `}>
                  <X className="h-10 w-10" />
                </div>
                <div className="font-medium text-gray-900">Non</div>
              </div>
            </div>
          </div>
          
          {/* Conditional fields based on certificate choice */}
          {formData.hasCertificate === true && (
            <div className="mt-6 bg-gray-50 p-4 rounded-lg">
              <div className="mb-2 font-medium">Insérer le certificat négatif</div>
              {existingFiles.certificateFile && !formData.certificateFile ? (
                // Show existing file
                <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-8 w-8 text-green-600" />
                      <div>
                        <p className="text-sm font-medium text-green-800">
                          {existingFiles.certificateFile.name}
                        </p>
                        <p className="text-xs text-green-600">Certificat déjà téléchargé</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleViewFile(existingFiles.certificateFile!.path, 'certificate')}
                        className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Voir
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReplaceFile('certificateFile')}
                        className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50"
                      >
                        <Upload className="h-3 w-3 mr-1" />
                        Remplacer
                      </button>
                    </div>
                  </div>
                </div>
              ) : formData.certificateFile && formData.certificateFile instanceof File ? (
                // Show newly selected file
                <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-8 w-8 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium text-blue-800">
                          {formData.certificateFile.name}
                        </p>
                        <p className="text-xs text-blue-600">
                          {Math.round(formData.certificateFile.size / 1024)} KB - Prêt à être téléchargé
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, certificateFile: undefined })}
                      className="text-red-600 hover:text-red-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                // Show upload area
              <label className="block w-full cursor-pointer bg-white border border-gray-300 rounded-lg p-4 hover:bg-gray-50 transition-colors text-center">
                <Upload className="h-6 w-6 mx-auto mb-2 text-gray-500" />
                <span className="text-sm text-gray-600 block mb-1">Cliquez ou glissez votre fichier ici</span>
                <span className="text-xs text-gray-500 block">PDF, JPG, PNG (max 5MB)</span>
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleCertificateUpload}
                />
              </label>
              )}
            </div>
          )}
          
          {formData.hasCertificate === false && (
            <div className="mt-6 bg-gray-50 p-4 rounded-lg">
              <div className="mb-4 font-medium">Quel nom souhaitez-vous donner à votre société ?</div>
              
              {/* Option to fill names later */}
              <div className="mb-6 bg-white p-4 rounded-lg border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      id="fillNamesLater"
                      checked={formData.fillNamesLater === true}
                      onChange={(e) => handleFillNamesLaterChoice(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="fillNamesLater" className="text-sm font-medium text-gray-900">
                      Renseigner plus tard
                    </label>
                  </div>
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                    Optionnel
                  </span>
                </div>
                <p className="mt-2 text-xs text-gray-500 ml-7">
                  Vous pourrez proposer des noms de société ultérieurement dans le processus
                </p>
              </div>
              
              {!formData.fillNamesLater && (
              <div className="space-y-4">
                <div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Première Proposition"
                      className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:border-blue-300"
                      value={formData.companyNames ? formData.companyNames[0] : ''}
                      onChange={(e) => handleCompanyNameChange(0, e.target.value)}
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Building className="h-5 w-5 text-blue-500" />
                    </div>
                    {formData.companyNames && formData.companyNames[0] && (
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <Check className="h-5 w-5 text-green-500" />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Cette proposition sera vérifiée en priorité</p>
                </div>
                <div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Deuxième proposition"
                      className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:border-blue-300"
                      value={formData.companyNames ? formData.companyNames[1] : ''}
                      onChange={(e) => handleCompanyNameChange(1, e.target.value)}
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Building className="h-5 w-5 text-blue-400" />
                    </div>
                    {formData.companyNames && formData.companyNames[1] && (
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <Check className="h-5 w-5 text-green-500" />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Alternative si la première n'est pas disponible</p>
                </div>
                <div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Troisième proposition"
                      className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white hover:border-blue-300"
                      value={formData.companyNames ? formData.companyNames[2] : ''}
                      onChange={(e) => handleCompanyNameChange(2, e.target.value)}
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Building className="h-5 w-5 text-blue-300" />
                    </div>
                    {formData.companyNames && formData.companyNames[2] && (
                      <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                        <Check className="h-5 w-5 text-green-500" />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">Option supplémentaire en cas de besoin</p>
                </div>
              </div>
              )}
            </div>
          )}
        </div>
        
        {/* Question 2: Domiciliation or Bail */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Optiez-vous pour une domiciliation ou un contrat de bail ?
          </h3>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div 
              onClick={() => handleDomiciliationBailChoice('domiciliation')}
              className={`
                cursor-pointer rounded-lg p-4 transition-all duration-200
                ${formData.locationType === 'domiciliation' 
                  ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                  : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                }
              `}
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div className={`
                  p-3 rounded-full
                  ${formData.locationType === 'domiciliation' ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                `}>
                  <Building className="h-10 w-10" />
                </div>
                <div className="font-medium text-gray-900">Domiciliation</div>
              </div>
            </div>
            
            <div 
              onClick={() => handleDomiciliationBailChoice('bail')}
              className={`
                cursor-pointer rounded-lg p-4 transition-all duration-200
                ${formData.locationType === 'bail' 
                  ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                  : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                }
              `}
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div className={`
                  p-3 rounded-full
                  ${formData.locationType === 'bail' ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                `}>
                  <Home className="h-10 w-10" />
                </div>
                <div className="font-medium text-gray-900">Bail</div>
              </div>
            </div>
          </div>
          
          {/* Conditional fields based on domiciliation/bail choice */}
          {formData.locationType === 'domiciliation' && (
            <div className="mt-6 bg-gray-50 p-4 rounded-lg">
              <div className="mb-4 font-medium">Souhaitez-vous nous confiez la domiciliation ?</div>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div 
                  onClick={() => handleDomiciliationTrustChoice(true)}
                  className={`
                    cursor-pointer rounded-lg p-4 transition-all duration-200
                    ${formData.domiciliationTrustUs === true 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <div className={`
                      p-2 rounded-full mr-3
                      ${formData.domiciliationTrustUs === true ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                    `}>
                      <Check className="h-5 w-5" />
                    </div>
                    <div className="font-medium text-gray-900">Oui</div>
                  </div>
                </div>
                
                <div 
                  onClick={() => handleDomiciliationTrustChoice(false)}
                  className={`
                    cursor-pointer rounded-lg p-4 transition-all duration-200
                    ${formData.domiciliationTrustUs === false 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <div className={`
                      p-2 rounded-full mr-3
                      ${formData.domiciliationTrustUs === false ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                    `}>
                      <X className="h-5 w-5" />
                    </div>
                    <div className="font-medium text-gray-900">Non</div>
                  </div>
                </div>
              </div>
              
              {formData.domiciliationTrustUs === false && (
                <div className="mt-4">
                  <div className="mb-2 font-medium">Charger la Domiciliation</div>
                  {existingFiles.domiciliationFile && !formData.domiciliationFile ? (
                    // Show existing file
                    <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              {existingFiles.domiciliationFile.name}
                            </p>
                            <p className="text-xs text-green-600">Domiciliation déjà téléchargée</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => handleViewFile(existingFiles.domiciliationFile!.path, 'domiciliation')}
                            className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Voir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReplaceFile('domiciliationFile')}
                            className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50"
                          >
                            <Upload className="h-3 w-3 mr-1" />
                            Remplacer
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : formData.domiciliationFile && formData.domiciliationFile instanceof File ? (
                    // Show newly selected file
                    <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">
                              {formData.domiciliationFile.name}
                            </p>
                            <p className="text-xs text-blue-600">
                              {Math.round(formData.domiciliationFile.size / 1024)} KB - Prêt à être téléchargé
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, domiciliationFile: undefined })}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Show upload area
                  <label className="block w-full cursor-pointer bg-white border border-gray-300 rounded-lg p-4 hover:bg-gray-50 transition-colors text-center">
                    <Upload className="h-6 w-6 mx-auto mb-2 text-gray-500" />
                    <span className="text-sm text-gray-600 block mb-1">Cliquez ou glissez votre fichier ici</span>
                    <span className="text-xs text-gray-500 block">PDF, JPG, PNG (max 5MB)</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleDomiciliationUpload}
                    />
                  </label>
                  )}
                </div>
              )}
            </div>
          )}
          
          {formData.locationType === 'bail' && (
            <div className="mt-6 bg-gray-50 p-4 rounded-lg">
              <div className="mb-4 font-medium">Souhaitez-vous être accompagné pour la rédaction du bail ?</div>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div 
                  onClick={() => handleBailAssistanceChoice(true)}
                  className={`
                    cursor-pointer rounded-lg p-4 transition-all duration-200
                    ${formData.bailAssistance === true 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <div className={`
                      p-2 rounded-full mr-3
                      ${formData.bailAssistance === true ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                    `}>
                      <Check className="h-5 w-5" />
                    </div>
                    <div className="font-medium text-gray-900">Oui</div>
                  </div>
                </div>
                
                <div 
                  onClick={() => handleBailAssistanceChoice(false)}
                  className={`
                    cursor-pointer rounded-lg p-4 transition-all duration-200
                    ${formData.bailAssistance === false 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <div className={`
                      p-2 rounded-full mr-3
                      ${formData.bailAssistance === false ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                    `}>
                      <X className="h-5 w-5" />
                    </div>
                    <div className="font-medium text-gray-900">Non</div>
                  </div>
                </div>
              </div>
              
              {formData.bailAssistance === false && (
                <div className="mt-4">
                  <div className="mb-2 font-medium">Upload Contrat de bail</div>
                  {existingFiles.bailFile && !formData.bailFile ? (
                    // Show existing file
                    <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              {existingFiles.bailFile.name}
                            </p>
                            <p className="text-xs text-green-600">Contrat de bail déjà téléchargé</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => handleViewFile(existingFiles.bailFile!.path, 'bail')}
                            className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                          >
                            <Download className="h-3 w-3 mr-1" />
                            Voir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReplaceFile('bailFile')}
                            className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50"
                          >
                            <Upload className="h-3 w-3 mr-1" />
                            Remplacer
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : formData.bailFile && formData.bailFile instanceof File ? (
                    // Show newly selected file
                    <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">
                              {formData.bailFile.name}
                            </p>
                            <p className="text-xs text-blue-600">
                              {Math.round(formData.bailFile.size / 1024)} KB - Prêt à être téléchargé
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, bailFile: undefined })}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    // Show upload area
                  <label className="block w-full cursor-pointer bg-white border border-gray-300 rounded-lg p-4 hover:bg-gray-50 transition-colors text-center">
                    <Upload className="h-6 w-6 mx-auto mb-2 text-gray-500" />
                    <span className="text-sm text-gray-600 block mb-1">Cliquez ou glissez votre fichier ici</span>
                    <span className="text-xs text-gray-500 block">PDF, JPG, PNG (max 5MB)</span>
                    <input
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleBailUpload}
                    />
                  </label>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom action buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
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
            onClick={handleSave}
            disabled={saving}
            className={`inline-flex items-center px-4 py-2 border shadow-sm text-sm font-medium rounded-md 
              ${saving ? 'opacity-70 cursor-not-allowed' : ''} 
              text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border-blue-300`}
          >
            {saving ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Enregistrement...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Enregistrer Étape 3
              </>
            )}
          </button>
        </div>

        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            <X className="h-4 w-4 mr-2" />
            Annuler Demande
          </button>
          <button
            type="button"
            onClick={handleNextClick}
            disabled={saving}
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Suivant
            <ArrowRight className="h-4 w-4 ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default StepThree; 