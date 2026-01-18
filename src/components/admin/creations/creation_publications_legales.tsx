import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';
import emailjs from '@emailjs/browser';
import { Upload, FileText, CheckCircle, AlertCircle, Newspaper, Edit2, Trash2, Eye } from 'lucide-react';

interface CreationPublicationsLegalesProps {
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

const CreationPublicationsLegales: React.FC<CreationPublicationsLegalesProps> = ({ 
  demandeId, 
  onSave,
  onBack
}) => {
  // File states
  const [annonceJournalFile, setAnnonceJournalFile] = useState<File | null>(null);
  const [annonceBulletinFile, setAnnonceBulletinFile] = useState<File | null>(null);
  const [annonceJournalFileName, setAnnonceJournalFileName] = useState('');
  const [annonceBulletinFileName, setAnnonceBulletinFileName] = useState('');
  
  // Form data states
  const [numeroJournal, setNumeroJournal] = useState('');
  const [datePublicationJournal, setDatePublicationJournal] = useState('');
  const [numeroBulletin, setNumeroBulletin] = useState('');
  const [datePublicationBulletin, setDatePublicationBulletin] = useState('');
  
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
  
  // File URLs for viewing
  const [annonceJournalFileUrl, setAnnonceJournalFileUrl] = useState('');
  const [annonceBulletinFileUrl, setAnnonceBulletinFileUrl] = useState('');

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
      
      // Fetch existing publications legales data
      const { data: publicationsData, error } = await supabase
        .from('publications_legales')
        .select('*')
        .eq('demande_id', demandeId)
        .maybeSingle();
        
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching publications data:', error);
        // Don't throw here, just log the error and continue
      }
      
      if (publicationsData) {
        // Set existing data
        if (publicationsData.numero_journal) {
          setNumeroJournal(publicationsData.numero_journal);
        }
        if (publicationsData.date_publication_journal) {
          setDatePublicationJournal(publicationsData.date_publication_journal);
        }
        if (publicationsData.numero_bulletin) {
          setNumeroBulletin(publicationsData.numero_bulletin);
        }
        if (publicationsData.date_publication_bulletin) {
          setDatePublicationBulletin(publicationsData.date_publication_bulletin);
        }
        
        // Set file names and URLs if files exist
        if (publicationsData.annonce_journal_file_path && publicationsData.annonce_journal_file_url) {
          const pathParts = publicationsData.annonce_journal_file_path.split('/');
          setAnnonceJournalFileName(pathParts[pathParts.length - 1]);
          setAnnonceJournalFileUrl(publicationsData.annonce_journal_file_url);
        }
        if (publicationsData.annonce_bulletin_file_path && publicationsData.annonce_bulletin_file_url) {
          const pathParts = publicationsData.annonce_bulletin_file_path.split('/');
          setAnnonceBulletinFileName(pathParts[pathParts.length - 1]);
          setAnnonceBulletinFileUrl(publicationsData.annonce_bulletin_file_url);
        }
        setHasSavedData(true);
      } else {
        // Reset states if no data found
        setNumeroJournal('');
        setDatePublicationJournal('');
        setNumeroBulletin('');
        setDatePublicationBulletin('');
        setAnnonceJournalFileName('');
        setAnnonceBulletinFileName('');
        setAnnonceJournalFileUrl('');
        setAnnonceBulletinFileUrl('');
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'journal' | 'bulletin') => {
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
      
      if (fileType === 'journal') {
        setAnnonceJournalFile(selectedFile);
        setAnnonceJournalFileName(selectedFile.name);
      } else {
        setAnnonceBulletinFile(selectedFile);
        setAnnonceBulletinFileName(selectedFile.name);
      }
      
      setError('');
    }
  };

  const uploadFile = async (file: File, fileType: 'journal' | 'bulletin'): Promise<{path: string, url: string}> => {
    const fileExt = file.name.split('.').pop();
    const fileName = fileType === 'journal' ? 'annonce_journal' : 'annonce_bulletin';
    const filePath = `${demandeId}/publications_legales/${fileName}.${fileExt}`;
    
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

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleViewFile = (fileUrl: string) => {
    if (fileUrl) {
      window.open(fileUrl, '_blank');
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset to original values from database
    fetchData();
  };

  const handleDelete = async () => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer toutes les données de publications légales ?')) {
      return;
    }

    try {
      setUploading(true);
      setError('');

      // First, get the current record to find file paths
      const { data: publicationsData, error: fetchError } = await supabase
        .from('publications_legales')
        .select('*')
        .eq('demande_id', demandeId)
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('Error fetching data for deletion:', fetchError);
        throw fetchError;
      }

      // Delete files from storage if they exist
      if (publicationsData) {
        const filesToDelete = [];
        
        if (publicationsData.annonce_journal_file_path) {
          filesToDelete.push(publicationsData.annonce_journal_file_path);
        }
        if (publicationsData.annonce_bulletin_file_path) {
          filesToDelete.push(publicationsData.annonce_bulletin_file_path);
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
        .from('publications_legales')
        .delete()
        .eq('demande_id', demandeId);

      if (deleteError) {
        console.error('Error deleting from database:', deleteError);
        throw deleteError;
      }

      // Reset all states
      setNumeroJournal('');
      setDatePublicationJournal('');
      setNumeroBulletin('');
      setDatePublicationBulletin('');
      setAnnonceJournalFileName('');
      setAnnonceBulletinFileName('');
      setAnnonceJournalFileUrl('');
      setAnnonceBulletinFileUrl('');
      setAnnonceJournalFile(null);
      setAnnonceBulletinFile(null);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      setUploading(true);
      
      let updateData: any = {
        demande_id: demandeId,
      };
      
      // Set form data
      if (numeroJournal) updateData.numero_journal = numeroJournal;
      if (datePublicationJournal) updateData.date_publication_journal = datePublicationJournal;
      if (numeroBulletin) updateData.numero_bulletin = numeroBulletin;
      if (datePublicationBulletin) updateData.date_publication_bulletin = datePublicationBulletin;
      
      // Upload journal file if it exists
      if (annonceJournalFile) {
        const { path, url } = await uploadFile(annonceJournalFile, 'journal');
        updateData.annonce_journal_file_path = path;
        updateData.annonce_journal_file_url = url;
        setAnnonceJournalFileUrl(url);
      }
      
      // Upload bulletin file if it exists
      if (annonceBulletinFile) {
        const { path, url } = await uploadFile(annonceBulletinFile, 'bulletin');
        updateData.annonce_bulletin_file_path = path;
        updateData.annonce_bulletin_file_url = url;
        setAnnonceBulletinFileUrl(url);
      }

      // Only proceed if we have data to save
      if (Object.keys(updateData).length <= 1) {
        setError('Veuillez remplir au moins un champ ou sélectionner un fichier');
        return;
      }

      // Use upsert to handle both insert and update cases
      const { data, error: upsertError } = await supabase
        .from('publications_legales')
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
      setAnnonceJournalFile(null);
      setAnnonceBulletinFile(null);
      
      setSuccess(true);
      setIsEditing(false);
      setHasSavedData(true);
      
      // Refresh data to ensure we have the latest information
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
        .from('publications_legales')
        .select('*')
        .eq('demande_id', demandeId)
        .single();
        
      let publicationsInfo = "Aucune information de publication légale n'est disponible.";
      
      if (!error && data) {
        const details = [];
        
        // Journal info
        if (data.numero_journal || data.date_publication_journal || data.annonce_journal_file_url) {
          details.push("Journal d'annonces légales:");
          if (data.numero_journal) details.push(`  - Numéro: ${data.numero_journal}`);
          if (data.date_publication_journal) details.push(`  - Date: ${new Date(data.date_publication_journal).toLocaleDateString('fr-FR')}`);
          if (data.annonce_journal_file_url) details.push(`  - Fichier: ${data.annonce_journal_file_url}`);
        }
        
        // Bulletin info
        if (data.numero_bulletin || data.date_publication_bulletin || data.annonce_bulletin_file_url) {
          details.push("Bulletin officiel:");
          if (data.numero_bulletin) details.push(`  - Numéro: ${data.numero_bulletin}`);
          if (data.date_publication_bulletin) details.push(`  - Date: ${new Date(data.date_publication_bulletin).toLocaleDateString('fr-FR')}`);
          if (data.annonce_bulletin_file_url) details.push(`  - Fichier: ${data.annonce_bulletin_file_url}`);
        }
        
        if (details.length > 0) {
          publicationsInfo = `Informations de publications légales:\n${details.join('\n')}`;
        }
      }

      const emailParams = {
        to_email: userEmail,
        subject: 'Étape 5: Publications Légales - Informations disponibles',
        message: `Bonjour,

L'étape de publications légales de votre demande de création d'entreprise est maintenant complète.

${publicationsInfo}

Ces informations et documents sont nécessaires pour poursuivre le processus de création de votre entreprise.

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
          Étape 5: Publications Légales
        </h2>
        <p className="text-gray-600">
          Gérez les annonces au journal d'annonces légales et au bulletin officiel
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
          <span className="text-green-700">Publications légales sauvegardées avec succès!</span>
        </div>
      )}

      {!loading && (
        <>
          {hasSavedData && !isEditing && (
            <div className="mb-6 bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
              <div className="bg-gray-100 px-6 py-3 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-800">
                  Publications légales enregistrées
                </h3>
              </div>
              <div className="p-6 space-y-4">
                {/* Journal d'annonces légales */}
                {(numeroJournal || datePublicationJournal || annonceJournalFileName) && (
                  <div className="p-4 bg-white border border-gray-200 rounded-lg">
                    <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center">
                      <Newspaper className="h-4 w-4 mr-2" />
                      Journal d'annonces légales
                    </h4>
                    <div className="space-y-2">
                      {numeroJournal && (
                        <div>
                          <span className="text-sm font-medium text-gray-600">Numéro: </span>
                          <span className="text-gray-900">{numeroJournal}</span>
                        </div>
                      )}
                      {datePublicationJournal && (
                        <div>
                          <span className="text-sm font-medium text-gray-600">Date de publication: </span>
                          <span className="text-gray-900">{new Date(datePublicationJournal).toLocaleDateString('fr-FR')}</span>
                        </div>
                      )}
                      {annonceJournalFileName && (
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-gray-600">Fichier: </span>
                            <span className="text-gray-900">{annonceJournalFileName}</span>
                          </div>
                          {annonceJournalFileUrl && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewFile(annonceJournalFileUrl)}
                              className="text-blue-600 hover:text-blue-700 ml-2"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Voir
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Bulletin officiel */}
                {(numeroBulletin || datePublicationBulletin || annonceBulletinFileName) && (
                  <div className="p-4 bg-white border border-gray-200 rounded-lg">
                    <h4 className="text-md font-semibold text-gray-800 mb-3 flex items-center">
                      <FileText className="h-4 w-4 mr-2" />
                      Bulletin officiel
                    </h4>
                    <div className="space-y-2">
                      {numeroBulletin && (
                        <div>
                          <span className="text-sm font-medium text-gray-600">Numéro: </span>
                          <span className="text-gray-900">{numeroBulletin}</span>
                        </div>
                      )}
                      {datePublicationBulletin && (
                        <div>
                          <span className="text-sm font-medium text-gray-600">Date de publication: </span>
                          <span className="text-gray-900">{new Date(datePublicationBulletin).toLocaleDateString('fr-FR')}</span>
                        </div>
                      )}
                      {annonceBulletinFileName && (
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-sm font-medium text-gray-600">Fichier: </span>
                            <span className="text-gray-900">{annonceBulletinFileName}</span>
                          </div>
                          {annonceBulletinFileUrl && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewFile(annonceBulletinFileUrl)}
                              className="text-blue-600 hover:text-blue-700 ml-2"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Voir
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex justify-center space-x-3 pt-4 border-t border-gray-200">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleEdit}
                    className="text-blue-600 hover:text-blue-700"
                  >
                    <Edit2 className="h-4 w-4 mr-2" />
                    Modifier
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDelete}
                    className="text-red-600 hover:text-red-700"
                    disabled={uploading}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Supprimer
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Show form only when no saved data exists OR when editing */}
          {!hasSavedData || isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-6">
            {/* Journal d'annonces légales Section */}
            <div className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <Newspaper className="h-5 w-5 mr-2" />
                Annonce du journal d'annonces légales
              </h3>
              
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Numéro du journal
                  </label>
                  <input
                    type="text"
                    value={numeroJournal}
                    onChange={(e) => setNumeroJournal(e.target.value)}
                    placeholder="Ex: JAL-2024-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de publication
                  </label>
                  <input
                    type="date"
                    value={datePublicationJournal}
                    onChange={(e) => setDatePublicationJournal(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fichier de l'annonce (PDF)
                </label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                    <Upload className="h-4 w-4 mr-2" />
                    Sélectionner un fichier
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => handleFileChange(e, 'journal')}
                      className="hidden"
                    />
                  </label>
                  {annonceJournalFileName && (
                    <span className="text-sm text-gray-600">
                      {annonceJournalFileName}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Bulletin officiel Section */}
            <div className="border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <FileText className="h-5 w-5 mr-2" />
                Annonce au bulletin officiel
              </h3>
              
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Numéro du bulletin
                  </label>
                  <input
                    type="text"
                    value={numeroBulletin}
                    onChange={(e) => setNumeroBulletin(e.target.value)}
                    placeholder="Ex: BO-2024-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de publication
                  </label>
                  <input
                    type="date"
                    value={datePublicationBulletin}
                    onChange={(e) => setDatePublicationBulletin(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Fichier de l'annonce (PDF)
                </label>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center px-4 py-2 bg-blue-50 text-blue-700 rounded-md cursor-pointer hover:bg-blue-100 transition-colors">
                    <Upload className="h-4 w-4 mr-2" />
                    Sélectionner un fichier
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => handleFileChange(e, 'bulletin')}
                      className="hidden"
                    />
                  </label>
                  {annonceBulletinFileName && (
                    <span className="text-sm text-gray-600">
                      {annonceBulletinFileName}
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
                onClick={onBack}
              >
                Retour
              </Button>
              
              <div className="space-x-4">
                {isEditing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelEdit}
                  >
                    Annuler
                  </Button>
                )}
                <Button
                  type="submit"
                  disabled={uploading}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {uploading ? 'Sauvegarde...' : isEditing ? 'Mettre à jour' : 'Sauvegarder'}
                </Button>
                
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
          </form>
          ) : (
            /* Show simple navigation when data exists and not editing */
            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
              >
                Retour
              </Button>
              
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
          )}
        </>
      )}
    </div>
  );
};

export default CreationPublicationsLegales; 