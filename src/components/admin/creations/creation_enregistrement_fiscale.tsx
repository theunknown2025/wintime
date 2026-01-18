import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';
import emailjs from '@emailjs/browser';
import { Upload, FileText, CheckCircle, AlertCircle, Download, ExternalLink, Eye, Edit2, Trash2 } from 'lucide-react';

interface CreationEnregistrementFiscaleProps {
  demandeId: string;
  onSave: () => void;
  onBack: () => void;
}

// Configure EmailJS constants
const EMAILJS_SERVICE_ID = 'service_8816ad7';
const EMAILJS_TEMPLATE_ID = 'template_7t0cj9x';
const EMAILJS_PUBLIC_KEY = 'Ox2b6SOQu3y-bvTa7';

interface DemandeWithUser {
  id: string;
  user_id: string;
  users: {
    email: string;
  };
}

const CreationEnregistrementFiscale: React.FC<CreationEnregistrementFiscaleProps> = ({ 
  demandeId, 
  onSave,
  onBack
}) => {
  // File states
  const [quittanceFile, setQuittanceFile] = useState<File | null>(null);
  const [contratFile, setContratFile] = useState<File | null>(null);
  const [quittanceFileName, setQuittanceFileName] = useState('');
  const [contratFileName, setContratFileName] = useState('');
  const [savedQuittanceUrl, setSavedQuittanceUrl] = useState('');
  const [savedContratUrl, setSavedContratUrl] = useState('');
  
  // UI states
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  
  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [hasSavedData, setHasSavedData] = useState(false);

  // Function to fetch data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch user email
      const { data, error: demandeError } = await supabase
        .from('demandes')
        .select(`
          id,
          user_id,
          users!demandes_user_id_fkey (
            email
          )
        `)
        .eq('id', demandeId)
        .single();
        
      if (demandeError) throw demandeError;
      
      if (data) {
        const demandeData = data as unknown as DemandeWithUser;
        if (demandeData.users && demandeData.users.email) {
          setUserEmail(demandeData.users.email);
        }
      }
      
      // Fetch existing enregistrement fiscale data
      const { data: fiscaleData, error } = await supabase
        .from('enregistrement_fiscale')
        .select('*')
        .eq('demande_id', demandeId)
        .maybeSingle(); // Use maybeSingle instead of single to handle no records gracefully
        
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching fiscale data:', error);
        // Don't throw here, just log the error and continue
      }
      
      if (fiscaleData) {
        // Set existing file names and URLs if files exist
        if (fiscaleData.quittance_file_path && fiscaleData.quittance_file_url) {
          const pathParts = fiscaleData.quittance_file_path.split('/');
          setQuittanceFileName(pathParts[pathParts.length - 1]);
          setSavedQuittanceUrl(fiscaleData.quittance_file_url);
        }
        if (fiscaleData.contrat_domiciliation_file_path && fiscaleData.contrat_domiciliation_file_url) {
          const pathParts = fiscaleData.contrat_domiciliation_file_path.split('/');
          setContratFileName(pathParts[pathParts.length - 1]);
          setSavedContratUrl(fiscaleData.contrat_domiciliation_file_url);
        }
        setHasSavedData(true);
      } else {
        // Reset states if no data found
        setQuittanceFileName('');
        setContratFileName('');
        setSavedQuittanceUrl('');
        setSavedContratUrl('');
        setHasSavedData(false);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  // Fetch existing data if available
  useEffect(() => {
    if (demandeId) {
      fetchData();
    }
  }, [demandeId]);

  const handleViewFile = (fileUrl: string) => {
    if (fileUrl) {
      window.open(fileUrl, '_blank');
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset file states to original values
    setQuittanceFile(null);
    setContratFile(null);
  };

  const handleDeleteAll = async () => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer toutes les données d\'enregistrement fiscale ?')) {
      return;
    }

    try {
      setUploading(true);
      setError('');

      // First, get the current record to find file paths
      const { data: fiscaleData, error: fetchError } = await supabase
        .from('enregistrement_fiscale')
        .select('*')
        .eq('demande_id', demandeId)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('Error fetching data for deletion:', fetchError);
        throw fetchError;
      }

      // Delete files from storage if they exist
      if (fiscaleData) {
        const filesToDelete = [];
        
        if (fiscaleData.quittance_file_path) {
          filesToDelete.push(fiscaleData.quittance_file_path);
        }
        if (fiscaleData.contrat_domiciliation_file_path) {
          filesToDelete.push(fiscaleData.contrat_domiciliation_file_path);
        }

        // Delete files from storage
        if (filesToDelete.length > 0) {
          const { error: storageError } = await supabase.storage
            .from('creation-documents')
            .remove(filesToDelete);
            
          if (storageError) {
            console.error('Error deleting files from storage:', storageError);
            // Don't throw here, continue with database deletion
          }
        }
      }

      // Delete from database
      const { error: deleteError } = await supabase
        .from('enregistrement_fiscale')
        .delete()
        .eq('demande_id', demandeId);

      if (deleteError) {
        console.error('Error deleting from database:', deleteError);
        throw deleteError;
      }

      // Reset all states
      setQuittanceFileName('');
      setContratFileName('');
      setSavedQuittanceUrl('');
      setSavedContratUrl('');
      setQuittanceFile(null);
      setContratFile(null);
      setIsEditing(false);
      setHasSavedData(false);
      setSuccess(true);
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (error: any) {
      console.error('Error deleting data:', error);
      setError(error.message || 'Erreur lors de la suppression');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'quittance' | 'contrat') => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      
      // Check if file is a PDF
      if (selectedFile.type !== 'application/pdf') {
        setError('Veuillez sélectionner un fichier PDF');
        return;
      }
      
      // Check file size (max 5MB)
      if (selectedFile.size > 5 * 1024 * 1024) {
        setError('La taille du fichier ne doit pas dépasser 5 MB');
        return;
      }
      
      if (fileType === 'quittance') {
        setQuittanceFile(selectedFile);
        setQuittanceFileName(selectedFile.name);
      } else {
        setContratFile(selectedFile);
        setContratFileName(selectedFile.name);
      }
      
      setError('');
    }
  };

  const uploadFile = async (file: File, fileType: 'quittance' | 'contrat'): Promise<{path: string, url: string}> => {
    const fileExt = file.name.split('.').pop();
    const fileName = fileType === 'quittance' ? 'quittance' : 'contrat_domiciliation';
    const filePath = `${demandeId}/enregistrement_fiscale/${fileName}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('creation-documents')
      .upload(filePath, file, { upsert: true });
    
    if (uploadError) throw uploadError;
    
    // Get public URL for the file
    const { data: publicUrlData } = supabase.storage
      .from('creation-documents')
      .getPublicUrl(filePath);
      
    return {
      path: filePath,
      url: publicUrlData.publicUrl
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      setUploading(true);
      
      let updateData: any = {
        demande_id: demandeId,
      };
      
      // Upload quittance file if it exists
      if (quittanceFile) {
        const { path, url } = await uploadFile(quittanceFile, 'quittance');
        updateData.quittance_file_path = path;
        updateData.quittance_file_url = url;
        setSavedQuittanceUrl(url);
      }
      
      // Upload contrat file if it exists
      if (contratFile) {
        const { path, url } = await uploadFile(contratFile, 'contrat');
        updateData.contrat_domiciliation_file_path = path;
        updateData.contrat_domiciliation_file_url = url;
        setSavedContratUrl(url);
      }

      // Only proceed if we have files to upload
      if (Object.keys(updateData).length <= 1) {
        setError('Veuillez sélectionner au moins un fichier à télécharger');
        return;
      }

      // Use upsert to handle both insert and update cases
      const { data, error: upsertError } = await supabase
        .from('enregistrement_fiscale')
        .upsert(updateData, {
          onConflict: 'demande_id',
          ignoreDuplicates: false
        })
        .select()
        .single();
      
      if (upsertError) {
        console.error('Upsert error:', upsertError);
        throw upsertError;
      }
      
      // Reset file objects
      setQuittanceFile(null);
      setContratFile(null);
      
      setSuccess(true);
      setIsEditing(false);
      setHasSavedData(true);
      
      // Refresh data to ensure we have the latest file URLs
      await fetchData();
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
      
      onSave();
    } catch (error: any) {
      console.error('Submit error:', error);
      setError(error.message || 'Une erreur est survenue lors de la sauvegarde');
    } finally {
      setUploading(false);
    }
  };

  const sendEmail = async () => {
    if (!userEmail) {
      setError('Impossible d\'envoyer l\'email : adresse email manquante');
      return;
    }

    try {
      setSendingEmail(true);
      setError('');

      // Get the current data to include in email
      const { data, error } = await supabase
        .from('enregistrement_fiscale')
        .select('*')
        .eq('demande_id', demandeId)
        .single();
        
      let filesInfo = "Aucun document n'a été téléchargé pour l'enregistrement fiscale.";
      
      if (!error && data) {
        const files = [];
        if (data.quittance_file_url) {
          files.push(`- Quittance: ${data.quittance_file_url}`);
        }
        if (data.contrat_domiciliation_file_url) {
          files.push(`- Contrat de domiciliation: ${data.contrat_domiciliation_file_url}`);
        }
        
        if (files.length > 0) {
          filesInfo = `Documents d'enregistrement fiscale disponibles:\n${files.join('\n')}`;
        }
      }

      const emailParams = {
        to_email: userEmail,
        subject: 'Étape 3: Enregistrement Fiscale - Documents disponibles',
        message: `Bonjour,

L'étape d'enregistrement fiscale de votre demande de création d'entreprise est maintenant complète.

${filesInfo}

Ces documents sont nécessaires pour poursuivre le processus de création de votre entreprise.

Cordialement,
L'équipe Wintime`
      };

      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        emailParams,
        EMAILJS_PUBLIC_KEY
      );

      setEmailSent(true);
    } catch (error: any) {
      setError('Erreur lors de l\'envoi de l\'email: ' + error.message);
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Étape 3: Enregistrement Fiscale
        </h2>
        <p className="text-gray-600">
          Téléchargez les documents nécessaires pour l'enregistrement fiscale
        </p>
      </div>

      {loading && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md flex items-center">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
          <span className="text-blue-700">Chargement des données...</span>
        </div>
      )}

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md flex items-center">
          <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
          <span className="text-green-700">Documents sauvegardés avec succès!</span>
        </div>
      )}

      {!loading && (
        <>
          {/* Display saved data when it exists and not editing */}
          {hasSavedData && !isEditing && (
            <div className="mb-6">
              <div className="bg-gray-50 px-4 py-3 border border-gray-200 rounded-t-lg">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-800">Documents d'enregistrement fiscale sauvegardés</h3>
                  <div className="space-x-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleEdit}
                      className="text-blue-600 hover:text-blue-700"
                    >
                      <Edit2 className="h-3 w-3 mr-1" />
                      Modifier
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleDeleteAll}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3 w-3 mr-1" />
                      Supprimer
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-4 p-4 border border-gray-200 border-t-0 rounded-b-lg bg-white">
                {/* Quittance */}
                {quittanceFileName && (
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                      <FileText className="h-4 w-4 mr-2" />
                      Quittance
                    </h4>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-medium text-gray-600">Fichier: </span>
                        <span className="text-gray-900">{quittanceFileName}</span>
                      </div>
                      {savedQuittanceUrl && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewFile(savedQuittanceUrl)}
                          className="text-blue-600 hover:text-blue-700 ml-2"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          Voir
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Contrat de domiciliation */}
                {contratFileName && (
                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                    <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                      <FileText className="h-4 w-4 mr-2" />
                      Contrat de domiciliation/bail enregistré
                    </h4>
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-sm font-medium text-gray-600">Fichier: </span>
                        <span className="text-gray-900">{contratFileName}</span>
                      </div>
                      {savedContratUrl && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewFile(savedContratUrl)}
                          className="text-blue-600 hover:text-blue-700 ml-2"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          Voir
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Form - show when no saved data or when editing */}
          {(!hasSavedData || isEditing) && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Quittance Section */}
              <div className="border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Quittance
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fichier de quittance (PDF)
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                        <Upload className="h-4 w-4 mr-2" />
                        Sélectionner un fichier
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={(e) => handleFileChange(e, 'quittance')}
                          className="hidden"
                        />
                      </label>
                      {quittanceFileName && (
                        <span className="text-sm text-gray-600">
                          {quittanceFileName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Contrat de domiciliation Section */}
              <div className="border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Contrat de domiciliation/bail enregistré
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fichier du contrat (PDF)
                    </label>
                    <div className="flex items-center space-x-4">
                      <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                        <Upload className="h-4 w-4 mr-2" />
                        Sélectionner un fichier
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={(e) => handleFileChange(e, 'contrat')}
                          className="hidden"
                        />
                      </label>
                      {contratFileName && (
                        <span className="text-sm text-gray-600">
                          {contratFileName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={isEditing ? handleCancelEdit : onBack}
                >
                  {isEditing ? 'Annuler' : 'Retour'}
                </Button>
                
                <div className="space-x-4">
                  <Button
                    type="submit"
                    disabled={uploading}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {uploading ? 'Sauvegarde...' : isEditing ? 'Mettre à jour' : 'Sauvegarder'}
                  </Button>
                  
                  {success && !isEditing && (
                    <Button
                      type="button"
                      onClick={sendEmail}
                      disabled={sendingEmail || emailSent}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {sendingEmail ? 'Envoi...' : emailSent ? 'Email envoyé' : 'Envoyer par email'}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          )}

          {/* Action Buttons when not editing and has saved data */}
          {hasSavedData && !isEditing && (
            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
              >
                Retour
              </Button>
              
              <div className="space-x-4">
                {success && (
                  <Button
                    type="button"
                    onClick={sendEmail}
                    disabled={sendingEmail || emailSent}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {sendingEmail ? 'Envoi...' : emailSent ? 'Email envoyé' : 'Envoyer par email'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CreationEnregistrementFiscale; 