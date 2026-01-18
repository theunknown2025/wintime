import React, { useState, useEffect } from 'react';
import { Button } from '../../../../../ui/button';
import { Label } from '../../../../../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../ui/select';
import { Save, X, AlertCircle, Check, FileText, Building, Home, Upload, Download, Trash2 } from 'lucide-react';
import { supabase } from '../../../../../../utils/supabaseClient';
import { fileUploadService } from '../../../../../../utils/fileUploadService';

interface DocCreaEditProps {
  demandeId: string;
  onSave: () => void;
  onCancel: () => void;
  adminUserId?: string;
  adminUserName?: string;
}

interface DocumentData {
  has_certificate: boolean;
  certificate_file?: string;
  company_names: string[];
  location_type: 'domiciliation' | 'bail';
  domiciliation_trust_us?: boolean;
  domiciliation_file?: string;
  bail_assistance?: boolean;
  bail_file?: string;
}

const DocCreaEdit: React.FC<DocCreaEditProps> = ({
  demandeId,
  onSave,
  onCancel,
  adminUserId,
  adminUserName
}) => {
  const [formData, setFormData] = useState<DocumentData>({
    has_certificate: false,
    company_names: ['', '', ''],
    location_type: 'domiciliation'
  });
  const [certificateFile, setCertificateFile] = useState<File | null>(null);
  const [domiciliationFile, setDomiciliationFile] = useState<File | null>(null);
  const [bailFile, setBailFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [originalData, setOriginalData] = useState<DocumentData | null>(null);

  // Helper function to get file name from path
  const getFileNameFromPath = (filePath: string): string => {
    const parts = filePath.split('/');
    const fileName = parts[parts.length - 1];
    const cleanName = fileName.replace(/^\d+_\d+\./, '');
    return cleanName || 'Document téléchargé';
  };

  // Helper function to handle file viewing
  const handleViewFile = async (filePath: string, fileType: string) => {
    try {
      const signedUrl = await fileUploadService.getFileUrl(filePath);
      if (!signedUrl) {
        setError(`Erreur lors de l'accès au fichier ${fileType}. Le fichier n'existe peut-être plus.`);
        return;
      }
      window.open(signedUrl, '_blank');
    } catch (error) {
      console.error('Error viewing file:', error);
      setError(`Erreur lors de l'accès au fichier ${fileType}. Veuillez réessayer.`);
    }
  };

  // Helper function to find the original demande_id
  const findOriginalDemandeId = async (currentDemandeId: string): Promise<string> => {
    try {
      // First, check if current demande is admin-edited
      const { data: currentDemande, error: demandeError } = await supabase
        .from('demandes')
        .select('user_id, edited_by')
        .eq('id', currentDemandeId)
        .single();
      
      if (demandeError || !currentDemande) {
        return currentDemandeId; // Fallback to current ID
      }
      
      // If it's admin-edited, find the original demande
      if (currentDemande.edited_by) {
        const { data: originalDemande, error: originalError } = await supabase
          .from('demandes')
          .select('id')
          .eq('user_id', currentDemande.user_id)
          .is('edited_by', null)
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        
        if (!originalError && originalDemande) {
          return originalDemande.id;
        }
      }
      
      return currentDemandeId; // Return current ID if no original found
    } catch (error) {
      console.error('Error finding original demande_id:', error);
      return currentDemandeId; // Fallback to current ID
    }
  };

  useEffect(() => {
    const fetchExistingData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Find the original demande_id
        const originalDemandeId = await findOriginalDemandeId(demandeId);
        
        const { data: docData, error: docError } = await supabase
          .from('document_creation')
          .select('*')
          .eq('demande_id', originalDemandeId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
          
        if (docError && docError.code !== 'PGRST116') {
          throw docError;
        }
        
        if (docData) {
          const loadedData = {
            has_certificate: docData.has_certificate || false,
            certificate_file: docData.certificate_file || undefined,
            company_names: docData.company_names || ['', '', ''],
            location_type: docData.location_type || 'domiciliation',
            domiciliation_trust_us: docData.domiciliation_trust_us,
            domiciliation_file: docData.domiciliation_file || undefined,
            bail_assistance: docData.bail_assistance,
            bail_file: docData.bail_file || undefined
          };
          
          setFormData(loadedData);
          setOriginalData(loadedData);
        } else {
          setOriginalData({
            has_certificate: false,
            company_names: ['', '', ''],
            location_type: 'domiciliation'
          });
        }
      } catch (err) {
        console.error('Error fetching document data:', err);
        setError('Une erreur est survenue lors du chargement des données.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchExistingData();
  }, [demandeId]);

  const hasChanges = () => {
    if (!originalData) return false;
    return JSON.stringify(formData) !== JSON.stringify(originalData) ||
           certificateFile !== null ||
           domiciliationFile !== null ||
           bailFile !== null;
  };

  const handleCertificateChoice = (hasCertificate: boolean) => {
    setFormData({ ...formData, has_certificate: hasCertificate });
  };

  const handleCompanyNameChange = (index: number, value: string) => {
    const companyNames = [...formData.company_names];
    companyNames[index] = value;
    setFormData({ ...formData, company_names: companyNames });
  };

  const handleLocationTypeChange = (locationType: 'domiciliation' | 'bail') => {
    setFormData({ 
      ...formData, 
      location_type: locationType,
      // Reset related fields when changing type
      domiciliation_trust_us: undefined,
      bail_assistance: undefined
    });
  };

  const handleDomiciliationTrustChoice = (trustUs: boolean) => {
    setFormData({ ...formData, domiciliation_trust_us: trustUs });
  };

  const handleBailAssistanceChoice = (needAssistance: boolean) => {
    setFormData({ ...formData, bail_assistance: needAssistance });
  };

  const handleCertificateUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setCertificateFile(event.target.files[0]);
    }
  };

  const handleDomiciliationUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setDomiciliationFile(event.target.files[0]);
    }
  };

  const handleBailUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setBailFile(event.target.files[0]);
    }
  };

  const handleSave = async () => {
    // Basic validation
    if (formData.has_certificate === undefined) {
      setError('Veuillez indiquer si l\'entreprise dispose d\'un certificat négatif');
      return;
    }

    if (formData.has_certificate === false && (!formData.company_names || !formData.company_names.some(name => name.trim()))) {
      setError('Veuillez proposer au moins un nom pour la société');
      return;
    }

    if (!formData.location_type) {
      setError('Veuillez choisir entre domiciliation ou bail');
      return;
    }

    if (formData.location_type === 'domiciliation' && formData.domiciliation_trust_us === undefined) {
      setError('Veuillez indiquer si l\'entreprise souhaite confier la domiciliation');
      return;
    }

    if (formData.location_type === 'bail' && formData.bail_assistance === undefined) {
      setError('Veuillez indiquer si l\'entreprise souhaite être accompagnée pour la rédaction du bail');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      let finalAdminUserId: string | null = adminUserId || null;
      
      if (!finalAdminUserId) {
        const { data: adminUser, error: adminError } = await supabase
          .from('users')
          .select('id')
          .eq('role', 'admin')
          .limit(1)
          .single();
        
        if (adminError || !adminUser) {
          console.warn('No admin user found, setting edited_by to null');
          finalAdminUserId = null;
        } else {
          finalAdminUserId = adminUser.id;
        }
      }

      // Handle file uploads
      let certificateFilePath = formData.certificate_file || '';
      let domiciliationFilePath = formData.domiciliation_file || '';
      let bailFilePath = formData.bail_file || '';

      // Upload certificate file if new file selected
      if (formData.has_certificate && certificateFile) {
        const uploadResult = await fileUploadService.uploadFile(
          certificateFile,
          'certificates',
          finalAdminUserId || 'admin'
        );
        
        if (uploadResult.error) {
          setError('Erreur lors de l\'upload du certificat: ' + uploadResult.error.message);
          setSaving(false);
          return;
        }
        
        certificateFilePath = uploadResult.filePath || '';
      } else if (formData.has_certificate === false) {
        certificateFilePath = '';
      }
      
      // Upload domiciliation file if new file selected
      if (formData.location_type === 'domiciliation' && 
          formData.domiciliation_trust_us === false && 
          domiciliationFile) {
        const uploadResult = await fileUploadService.uploadFile(
          domiciliationFile,
          'domiciliations',
          finalAdminUserId || 'admin'
        );
        
        if (uploadResult.error) {
          setError('Erreur lors de l\'upload de la domiciliation: ' + uploadResult.error.message);
          setSaving(false);
          return;
        }
        
        domiciliationFilePath = uploadResult.filePath || '';
      } else if (formData.location_type === 'bail' || formData.domiciliation_trust_us === true) {
        domiciliationFilePath = '';
      }
      
      // Upload bail file if new file selected
      if (formData.location_type === 'bail' && 
          formData.bail_assistance === false && 
          bailFile) {
        const uploadResult = await fileUploadService.uploadFile(
          bailFile,
          'bails',
          finalAdminUserId || 'admin'
        );
        
        if (uploadResult.error) {
          setError('Erreur lors de l\'upload du bail: ' + uploadResult.error.message);
          setSaving(false);
          return;
        }
        
        bailFilePath = uploadResult.filePath || '';
      } else if (formData.location_type === 'domiciliation' || formData.bail_assistance === true) {
        bailFilePath = '';
      }

      // Find the original demande_id first
      const originalDemandeId = await findOriginalDemandeId(demandeId);
      
      // Prepare data for save
      const docData = {
        demande_id: originalDemandeId, // Use original demande_id
        has_certificate: formData.has_certificate,
        certificate_file: certificateFilePath,
        company_names: formData.company_names,
        location_type: formData.location_type,
        domiciliation_trust_us: formData.domiciliation_trust_us,
        domiciliation_file: domiciliationFilePath,
        bail_assistance: formData.bail_assistance,
        bail_file: bailFilePath,
        edited_by: finalAdminUserId,
        updated_at: new Date().toISOString(),
      };
      
      // Check if an admin-edited record already exists
      const { data: existingAdminEdit, error: checkError } = await supabase
        .from('document_creation')
        .select('id')
        .eq('demande_id', originalDemandeId)
        .not('edited_by', 'is', null)
        .maybeSingle();
      
      if (checkError && checkError.code !== 'PGRST116') {
        throw checkError;
      }
      
      if (existingAdminEdit) {
        // Update existing admin-edited record
        const { error: updateError } = await supabase
          .from('document_creation')
          .update(docData)
          .eq('id', existingAdminEdit.id);
        
        if (updateError) throw updateError;
      } else {
        // Check if original record exists (edited_by IS NULL)
        const { data: existingOriginal, error: originalCheckError } = await supabase
          .from('document_creation')
          .select('id')
          .eq('demande_id', originalDemandeId)
          .is('edited_by', null)
          .maybeSingle();
        
        if (originalCheckError && originalCheckError.code !== 'PGRST116') {
          throw originalCheckError;
        }
        
        if (existingOriginal) {
          // Update original record and mark it as admin-edited
          const { error: updateError } = await supabase
            .from('document_creation')
            .update(docData)
            .eq('id', existingOriginal.id);
          
          if (updateError) throw updateError;
        } else {
          // No record exists, insert new one
          const { error: insertError } = await supabase
            .from('document_creation')
            .insert({
              ...docData,
              created_at: new Date().toISOString(),
            });
          
          if (insertError) throw insertError;
        }
      }

      onSave();
    } catch (err) {
      console.error('Error saving document data:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto bg-white border border-gray-200 rounded-lg shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="flex items-center text-lg font-semibold">
            <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">📄</span>
            Modifier les Documents de Création
          </h2>
        </div>
        <div className="px-6 py-6 flex justify-center items-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Chargement...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto bg-white border border-gray-200 rounded-lg shadow-sm">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="flex items-center text-lg font-semibold">
          <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">📄</span>
          Modifier les Documents de Création
        </h2>
      </div>
      
      <div className="px-6 py-6 space-y-6">
        {error && (
          <div className="flex items-center p-3 text-red-700 bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="h-4 w-4 mr-2" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        {/* Question 1: Certificate */}
        <div className="space-y-4">
          <Label className="text-sm font-medium">
            Dispose d'un certificat négatif ?
          </Label>
          
          <div className="grid grid-cols-2 gap-4">
            <div 
              onClick={() => handleCertificateChoice(true)}
              className={`
                cursor-pointer rounded-lg p-4 transition-all duration-200
                ${formData.has_certificate === true 
                  ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                  : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                }
              `}
            >
              <div className="flex flex-col items-center text-center space-y-2">
                <Check className={`h-8 w-8 ${formData.has_certificate === true ? 'text-blue-600' : 'text-gray-400'}`} />
                <div className="font-medium text-gray-900">Oui</div>
              </div>
            </div>
            
            <div 
              onClick={() => handleCertificateChoice(false)}
              className={`
                cursor-pointer rounded-lg p-4 transition-all duration-200
                ${formData.has_certificate === false 
                  ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                  : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                }
              `}
            >
              <div className="flex flex-col items-center text-center space-y-2">
                <X className={`h-8 w-8 ${formData.has_certificate === false ? 'text-blue-600' : 'text-gray-400'}`} />
                <div className="font-medium text-gray-900">Non</div>
              </div>
            </div>
          </div>
          
          {/* Certificate file upload */}
          {formData.has_certificate === true && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <Label className="text-sm font-medium mb-2 block">Certificat négatif</Label>
              {formData.certificate_file && !certificateFile ? (
                <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-8 w-8 text-green-600" />
                      <div>
                        <p className="text-sm font-medium text-green-800">
                          {getFileNameFromPath(formData.certificate_file)}
                        </p>
                        <p className="text-xs text-green-600">Certificat existant</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleViewFile(formData.certificate_file!, 'certificat')}
                        className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                      >
                        <Download className="h-3 w-3 mr-1" />
                        Voir
                      </button>
                    </div>
                  </div>
                </div>
              ) : certificateFile ? (
                <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-8 w-8 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium text-blue-800">
                          {certificateFile.name}
                        </p>
                        <p className="text-xs text-blue-600">
                          {Math.round(certificateFile.size / 1024)} KB - Nouveau fichier
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCertificateFile(null)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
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
          
          {/* Company names */}
          {formData.has_certificate === false && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <Label className="text-sm font-medium mb-4 block">Noms proposés pour la société</Label>
              <div className="space-y-4">
                {formData.company_names.map((name, index) => (
                  <div key={index}>
                    <input
                      type="text"
                      placeholder={`${index === 0 ? 'Première' : index === 1 ? 'Deuxième' : 'Troisième'} proposition`}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      value={name}
                      onChange={(e) => handleCompanyNameChange(index, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* Question 2: Location Type */}
        <div className="space-y-4">
          <Label className="text-sm font-medium">
            Type de localisation
          </Label>
          
          <Select
            value={formData.location_type}
            onValueChange={(value: 'domiciliation' | 'bail') => handleLocationTypeChange(value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Sélectionner le type de localisation" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="domiciliation">
                <div className="flex items-center space-x-2">
                  <Building className="h-4 w-4 text-gray-600" />
                  <span>Domiciliation</span>
                </div>
              </SelectItem>
              <SelectItem value="bail">
                <div className="flex items-center space-x-2">
                  <Home className="h-4 w-4 text-gray-600" />
                  <span>Bail</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
          
          {/* Domiciliation options */}
          {formData.location_type === 'domiciliation' && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <Label className="text-sm font-medium mb-4 block">Confier la domiciliation ?</Label>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div 
                  onClick={() => handleDomiciliationTrustChoice(true)}
                  className={`
                    cursor-pointer rounded-lg p-3 transition-all duration-200
                    ${formData.domiciliation_trust_us === true 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <Check className={`h-5 w-5 mr-2 ${formData.domiciliation_trust_us === true ? 'text-blue-600' : 'text-gray-400'}`} />
                    <div className="font-medium text-gray-900">Oui</div>
                  </div>
                </div>
                
                <div 
                  onClick={() => handleDomiciliationTrustChoice(false)}
                  className={`
                    cursor-pointer rounded-lg p-3 transition-all duration-200
                    ${formData.domiciliation_trust_us === false 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <X className={`h-5 w-5 mr-2 ${formData.domiciliation_trust_us === false ? 'text-blue-600' : 'text-gray-400'}`} />
                    <div className="font-medium text-gray-900">Non</div>
                  </div>
                </div>
              </div>
              
              {formData.domiciliation_trust_us === false && (
                <div>
                  <Label className="text-sm font-medium mb-2 block">Document de domiciliation</Label>
                  {formData.domiciliation_file && !domiciliationFile ? (
                    <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              {getFileNameFromPath(formData.domiciliation_file)}
                            </p>
                            <p className="text-xs text-green-600">Document existant</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleViewFile(formData.domiciliation_file!, 'domiciliation')}
                          className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                        >
                          <Download className="h-3 w-3 mr-1" />
                          Voir
                        </button>
                      </div>
                    </div>
                  ) : domiciliationFile ? (
                    <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">
                              {domiciliationFile.name}
                            </p>
                            <p className="text-xs text-blue-600">
                              {Math.round(domiciliationFile.size / 1024)} KB - Nouveau fichier
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDomiciliationFile(null)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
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
          
          {/* Bail options */}
          {formData.location_type === 'bail' && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <Label className="text-sm font-medium mb-4 block">Accompagnement pour la rédaction du bail ?</Label>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div 
                  onClick={() => handleBailAssistanceChoice(true)}
                  className={`
                    cursor-pointer rounded-lg p-3 transition-all duration-200
                    ${formData.bail_assistance === true 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <Check className={`h-5 w-5 mr-2 ${formData.bail_assistance === true ? 'text-blue-600' : 'text-gray-400'}`} />
                    <div className="font-medium text-gray-900">Oui</div>
                  </div>
                </div>
                
                <div 
                  onClick={() => handleBailAssistanceChoice(false)}
                  className={`
                    cursor-pointer rounded-lg p-3 transition-all duration-200
                    ${formData.bail_assistance === false 
                      ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                      : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                    }
                  `}
                >
                  <div className="flex items-center justify-center">
                    <X className={`h-5 w-5 mr-2 ${formData.bail_assistance === false ? 'text-blue-600' : 'text-gray-400'}`} />
                    <div className="font-medium text-gray-900">Non</div>
                  </div>
                </div>
              </div>
              
              {formData.bail_assistance === false && (
                <div>
                  <Label className="text-sm font-medium mb-2 block">Contrat de bail</Label>
                  {formData.bail_file && !bailFile ? (
                    <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              {getFileNameFromPath(formData.bail_file)}
                            </p>
                            <p className="text-xs text-green-600">Document existant</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleViewFile(formData.bail_file!, 'bail')}
                          className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                        >
                          <Download className="h-3 w-3 mr-1" />
                          Voir
                        </button>
                      </div>
                    </div>
                  ) : bailFile ? (
                    <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <FileText className="h-8 w-8 text-blue-600" />
                          <div>
                            <p className="text-sm font-medium text-blue-800">
                              {bailFile.name}
                            </p>
                            <p className="text-xs text-blue-600">
                              {Math.round(bailFile.size / 1024)} KB - Nouveau fichier
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBailFile(null)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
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

        <div className="flex items-center justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={saving}
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Annuler
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !hasChanges()}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Sauvegarde...' : 'Sauvegarder'}
          </Button>
        </div>

        {!hasChanges() && !saving && (
          <div className="text-center text-sm text-gray-500">
            Aucune modification détectée
          </div>
        )}
      </div>
    </div>
  );
};

export default DocCreaEdit; 