import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';
import emailjs from '@emailjs/browser';
import { Upload, FileText, CheckCircle, AlertCircle, Eye, Edit2, Trash2, Send } from 'lucide-react';
import FinalisationEmail from './FinalisationEmail';

interface CreationFinalisationProps {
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

const CreationFinalisation: React.FC<CreationFinalisationProps> = ({ 
  demandeId, 
  onSave,
  onBack
}) => {
  // File states
  const [modeleJFile, setModeleJFile] = useState<File | null>(null);
  const [attestationTpFile, setAttestationTpFile] = useState<File | null>(null);
  const [bulletinNotificationFile, setBulletinNotificationFile] = useState<File | null>(null);
  const [affiliationCnssFile, setAffiliationCnssFile] = useState<File | null>(null);
  
  const [modeleJFileName, setModeleJFileName] = useState('');
  const [attestationTpFileName, setAttestationTpFileName] = useState('');
  const [bulletinNotificationFileName, setBulletinNotificationFileName] = useState('');
  const [affiliationCnssFileName, setAffiliationCnssFileName] = useState('');
  
  // File URLs for viewing
  const [modeleJFileUrl, setModeleJFileUrl] = useState('');
  const [attestationTpFileUrl, setAttestationTpFileUrl] = useState('');
  const [bulletinNotificationFileUrl, setBulletinNotificationFileUrl] = useState('');
  const [affiliationCnssFileUrl, setAffiliationCnssFileUrl] = useState('');
  
  // Form data states (removed administrative info fields)
  
  // UI states
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  
  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [hasSavedData, setHasSavedData] = useState(false);
  


  // Function to fetch data
  const fetchData = async () => {
      try {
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
        
        // Fetch existing finalisation data
        const { data: finalisationData, error } = await supabase
          .from('finalisation')
          .select('*')
          .eq('demande_id', demandeId)
          .single();
          
        if (error && error.code !== 'PGRST116') {
          throw error;
        }
        
        if (finalisationData) {
          // Set file names and URLs if files exist
          if (finalisationData.modele_j_file_path) {
            const pathParts = finalisationData.modele_j_file_path.split('/');
            setModeleJFileName(pathParts[pathParts.length - 1]);
            setModeleJFileUrl(finalisationData.modele_j_file_url || '');
          }
          if (finalisationData.attestation_tp_file_path) {
            const pathParts = finalisationData.attestation_tp_file_path.split('/');
            setAttestationTpFileName(pathParts[pathParts.length - 1]);
            setAttestationTpFileUrl(finalisationData.attestation_tp_file_url || '');
          }
          if (finalisationData.bulletin_notification_file_path) {
            const pathParts = finalisationData.bulletin_notification_file_path.split('/');
            setBulletinNotificationFileName(pathParts[pathParts.length - 1]);
            setBulletinNotificationFileUrl(finalisationData.bulletin_notification_file_url || '');
          }
          if (finalisationData.affiliation_cnss_file_path) {
            const pathParts = finalisationData.affiliation_cnss_file_path.split('/');
            setAffiliationCnssFileName(pathParts[pathParts.length - 1]);
            setAffiliationCnssFileUrl(finalisationData.affiliation_cnss_file_url || '');
          }
          setHasSavedData(true);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

  // Fetch existing data if available
  useEffect(() => {
    fetchData();
  }, [demandeId]);

  const handleViewFile = (fileUrl: string) => {
    if (fileUrl) {
      window.open(fileUrl, '_blank');
    }
  };

  // Check if all files are uploaded
  const areAllFilesUploaded = () => {
    return modeleJFileUrl && attestationTpFileUrl && bulletinNotificationFileUrl && affiliationCnssFileUrl;
  };

  // Get document URLs for email
  const getDocumentUrls = () => {
    return {
      modeleJ: modeleJFileUrl,
      attestationTp: attestationTpFileUrl,
      bulletinNotification: bulletinNotificationFileUrl,
      affiliationCnss: affiliationCnssFileUrl
    };
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset file states to original values
    setModeleJFile(null);
    setAttestationTpFile(null);
    setBulletinNotificationFile(null);
    setAffiliationCnssFile(null);
  };

  const handleDeleteAll = async () => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer toutes les données de finalisation ?')) {
      return;
    }

    try {
      setUploading(true);
      setError('');

      // First, get the current record to find file paths
      const { data: finalisationData } = await supabase
        .from('finalisation')
        .select('*')
        .eq('demande_id', demandeId)
        .single();

      // Delete files from storage if they exist
      if (finalisationData) {
        const filesToDelete = [];
        
        if (finalisationData.modele_j_file_path) {
          filesToDelete.push(finalisationData.modele_j_file_path);
        }
        if (finalisationData.attestation_tp_file_path) {
          filesToDelete.push(finalisationData.attestation_tp_file_path);
        }
        if (finalisationData.bulletin_notification_file_path) {
          filesToDelete.push(finalisationData.bulletin_notification_file_path);
        }
        if (finalisationData.affiliation_cnss_file_path) {
          filesToDelete.push(finalisationData.affiliation_cnss_file_path);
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
        .from('finalisation')
        .delete()
        .eq('demande_id', demandeId);

      if (deleteError) throw deleteError;

      // Reset all states
      setModeleJFileName('');
      setAttestationTpFileName('');
      setBulletinNotificationFileName('');
      setAffiliationCnssFileName('');
      setModeleJFileUrl('');
      setAttestationTpFileUrl('');
      setBulletinNotificationFileUrl('');
      setAffiliationCnssFileUrl('');
      setModeleJFile(null);
      setAttestationTpFile(null);
      setBulletinNotificationFile(null);
      setAffiliationCnssFile(null);
      setIsEditing(false);
      setHasSavedData(false);
      setSuccess(true);
    } catch (error: any) {
      setError(error.message || 'Erreur lors de la suppression');
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'modele_j' | 'attestation_tp' | 'bulletin_notification' | 'affiliation_cnss') => {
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
      
      switch (fileType) {
        case 'modele_j':
          setModeleJFile(selectedFile);
          setModeleJFileName(selectedFile.name);
          break;
        case 'attestation_tp':
          setAttestationTpFile(selectedFile);
          setAttestationTpFileName(selectedFile.name);
          break;
        case 'bulletin_notification':
          setBulletinNotificationFile(selectedFile);
          setBulletinNotificationFileName(selectedFile.name);
          break;
        case 'affiliation_cnss':
          setAffiliationCnssFile(selectedFile);
          setAffiliationCnssFileName(selectedFile.name);
          break;
      }
      
      setError('');
    }
  };

  const uploadFile = async (file: File, fileType: string): Promise<{path: string, url: string}> => {
    const fileExt = file.name.split('.').pop();
    const filePath = `${demandeId}/finalisation/${fileType}.${fileExt}`;
    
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
      
      let updateData: any = {};
      
      // Check if record exists first and get existing file paths
      const { data: existingRecord } = await supabase
        .from('finalisation')
        .select('*')
        .eq('demande_id', demandeId)
        .single();

      // Delete old files and upload new ones if they exist
      if (modeleJFile) {
        // Delete old file if it exists
        if (existingRecord?.modele_j_file_path) {
          await supabase.storage
            .from('creation-documents')
            .remove([existingRecord.modele_j_file_path]);
        }
        const { path, url } = await uploadFile(modeleJFile, 'modele_j');
        updateData.modele_j_file_path = path;
        updateData.modele_j_file_url = url;
      }
      
      if (attestationTpFile) {
        // Delete old file if it exists
        if (existingRecord?.attestation_tp_file_path) {
          await supabase.storage
            .from('creation-documents')
            .remove([existingRecord.attestation_tp_file_path]);
        }
        const { path, url } = await uploadFile(attestationTpFile, 'attestation_tp');
        updateData.attestation_tp_file_path = path;
        updateData.attestation_tp_file_url = url;
      }
      
      if (bulletinNotificationFile) {
        // Delete old file if it exists
        if (existingRecord?.bulletin_notification_file_path) {
          await supabase.storage
            .from('creation-documents')
            .remove([existingRecord.bulletin_notification_file_path]);
        }
        const { path, url } = await uploadFile(bulletinNotificationFile, 'bulletin_notification');
        updateData.bulletin_notification_file_path = path;
        updateData.bulletin_notification_file_url = url;
      }
      
      if (affiliationCnssFile) {
        // Delete old file if it exists
        if (existingRecord?.affiliation_cnss_file_path) {
          await supabase.storage
            .from('creation-documents')
            .remove([existingRecord.affiliation_cnss_file_path]);
        }
        const { path, url } = await uploadFile(affiliationCnssFile, 'affiliation_cnss');
        updateData.affiliation_cnss_file_path = path;
        updateData.affiliation_cnss_file_url = url;
      }

      let updateError;
      
      if (existingRecord) {
        // Update existing record
        const { error } = await supabase
          .from('finalisation')
          .update(updateData)
          .eq('demande_id', demandeId);
        updateError = error;
      } else {
        // Insert new record
        const { error } = await supabase
          .from('finalisation')
          .insert({
            demande_id: demandeId,
            ...updateData
          });
        updateError = error;
      }
      
      if (updateError) throw updateError;
      
      // Refresh the data to get updated file URLs
      const { data: updatedData } = await supabase
        .from('finalisation')
        .select('*')
        .eq('demande_id', demandeId)
        .single();
        
      if (updatedData) {
        // Update file names and URLs with the new data
        if (updatedData.modele_j_file_path) {
          const pathParts = updatedData.modele_j_file_path.split('/');
          setModeleJFileName(pathParts[pathParts.length - 1]);
          setModeleJFileUrl(updatedData.modele_j_file_url || '');
        }
        if (updatedData.attestation_tp_file_path) {
          const pathParts = updatedData.attestation_tp_file_path.split('/');
          setAttestationTpFileName(pathParts[pathParts.length - 1]);
          setAttestationTpFileUrl(updatedData.attestation_tp_file_url || '');
        }
        if (updatedData.bulletin_notification_file_path) {
          const pathParts = updatedData.bulletin_notification_file_path.split('/');
          setBulletinNotificationFileName(pathParts[pathParts.length - 1]);
          setBulletinNotificationFileUrl(updatedData.bulletin_notification_file_url || '');
        }
        if (updatedData.affiliation_cnss_file_path) {
          const pathParts = updatedData.affiliation_cnss_file_path.split('/');
          setAffiliationCnssFileName(pathParts[pathParts.length - 1]);
          setAffiliationCnssFileUrl(updatedData.affiliation_cnss_file_url || '');
        }
      }
      
      // Reset file objects
      setModeleJFile(null);
      setAttestationTpFile(null);
      setBulletinNotificationFile(null);
      setAffiliationCnssFile(null);
      
      setSuccess(true);
      setIsEditing(false);
      setHasSavedData(true);
      
      // Refresh data to ensure we have the latest file URLs
      await fetchData();
      
      onSave();
    } catch (error: any) {
      setError(error.message || 'Une erreur est survenue');
    } finally {
      setUploading(false);
    }
  };



  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Étape 6: Finalisation
        </h2>
        <p className="text-gray-600">
          Finalisez la création d'entreprise avec tous les documents administratifs
        </p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md flex items-center">
          <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
          <span className="text-green-700">Finalisation sauvegardée avec succès!</span>
        </div>
      )}

      {/* Display saved data when it exists and not editing */}
      {hasSavedData && !isEditing && (
        <div className="mb-6">
          <div className="bg-gray-50 px-4 py-3 border border-gray-200 rounded-t-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Données de finalisation enregistrées</h3>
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
            {/* Email Component */}
            {areAllFilesUploaded() && (
              <FinalisationEmail
                demandeId={demandeId}
                userEmail={userEmail}
                documentUrls={getDocumentUrls()}
              />
            )}

            {/* Modèle J */}
            {modeleJFileName && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Modèle J
                </h4>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Fichier: </span>
                    <span className="text-gray-900">{modeleJFileName}</span>
                  </div>
                  {modeleJFileUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewFile(modeleJFileUrl)}
                      className="text-blue-600 hover:text-blue-700 ml-2"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Voir
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Attestation TP */}
            {attestationTpFileName && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Attestation d'inscription à la TP
                </h4>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Fichier: </span>
                    <span className="text-gray-900">{attestationTpFileName}</span>
                  </div>
                  {attestationTpFileUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewFile(attestationTpFileUrl)}
                      className="text-blue-600 hover:text-blue-700 ml-2"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Voir
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Bulletin Notification */}
            {bulletinNotificationFileName && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Bulletin de notification de l'identifiant fiscal
                </h4>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Fichier: </span>
                    <span className="text-gray-900">{bulletinNotificationFileName}</span>
                  </div>
                  {bulletinNotificationFileUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewFile(bulletinNotificationFileUrl)}
                      className="text-blue-600 hover:text-blue-700 ml-2"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Voir
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Affiliation CNSS */}
            {affiliationCnssFileName && (
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Affiliation à la CNSS
                </h4>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Fichier: </span>
                    <span className="text-gray-900">{affiliationCnssFileName}</span>
                  </div>
                  {affiliationCnssFileUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewFile(affiliationCnssFileUrl)}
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
        {/* Modèle J Section */}
        <div className="border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2" />
            Modèle J
          </h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fichier Modèle J (PDF)
            </label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                <Upload className="h-4 w-4 mr-2" />
                Sélectionner un fichier
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleFileChange(e, 'modele_j')}
                  className="hidden"
                />
              </label>
              {modeleJFileName && (
                <span className="text-sm text-gray-600">
                  {modeleJFileName}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Attestation TP Section */}
        <div className="border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2" />
            Attestation d'inscription à la TP
          </h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fichier attestation TP (PDF)
            </label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                <Upload className="h-4 w-4 mr-2" />
                Sélectionner un fichier
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleFileChange(e, 'attestation_tp')}
                  className="hidden"
                />
              </label>
              {attestationTpFileName && (
                <span className="text-sm text-gray-600">
                  {attestationTpFileName}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bulletin Notification Section */}
        <div className="border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2" />
            Bulletin de notification de l'identifiant fiscal
          </h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fichier bulletin de notification (PDF)
            </label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                <Upload className="h-4 w-4 mr-2" />
                Sélectionner un fichier
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleFileChange(e, 'bulletin_notification')}
                  className="hidden"
                />
              </label>
              {bulletinNotificationFileName && (
                <span className="text-sm text-gray-600">
                  {bulletinNotificationFileName}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Affiliation CNSS Section */}
        <div className="border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2" />
            Affiliation à la CNSS
          </h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fichier affiliation CNSS (PDF)
            </label>
            <div className="flex items-center space-x-4">
              <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                <Upload className="h-4 w-4 mr-2" />
                Sélectionner un fichier
                <input
                  type="file"
                  accept=".pdf"
                  onChange={(e) => handleFileChange(e, 'affiliation_cnss')}
                  className="hidden"
                />
              </label>
              {affiliationCnssFileName && (
                <span className="text-sm text-gray-600">
                  {affiliationCnssFileName}
                </span>
              )}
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
            
          </div>
        </div>
      )}


    </div>
  );
};

export default CreationFinalisation; 