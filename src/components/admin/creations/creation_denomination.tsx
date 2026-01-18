import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';
import emailjs from '@emailjs/browser';

interface CreationDenominationProps {
  demandeId: string;
  onSave: () => void;
  onBack: () => void;
}

// Configure EmailJS constants
// Note: You should replace these with your actual EmailJS template and service IDs
const EMAILJS_SERVICE_ID = 'service_8816ad7';
const EMAILJS_TEMPLATE_ID = 'template_7t0cj9x';
const EMAILJS_PUBLIC_KEY = 'Ox2b6SOQu3y-bvTa7';

// Define types for the database responses
interface DemandeWithUser {
  id: string;
  user_id: string;
  users: {
    email: string;
  };
}

const CreationDenomination: React.FC<CreationDenominationProps> = ({ 
  demandeId, 
  onSave,
  onBack
}) => {
  const [denominationSociale, setDenominationSociale] = useState('');
  const [ice, setIce] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  
  // New states for handling certificate vs suggested names logic
  const [userHasCertificate, setUserHasCertificate] = useState<boolean | null>(null);
  const [suggestedNames, setSuggestedNames] = useState<string[]>([]);
  const [selectedName, setSelectedName] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [existingCertificateUrl, setExistingCertificateUrl] = useState('');
  const [dataLoading, setDataLoading] = useState(true);
  const [dataSource, setDataSource] = useState<string>('');

  // Fetch existing denomination data and user's document creation data
  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('Fetching data for demandeId:', demandeId);
        
        // First fetch the user email from the demandes table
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
        
        // Fetch user's document creation data to check certificate status
        // First check if there's admin-edited data (edited_by is not null)
        const { data: editedData, error: editedError } = await supabase
          .from('document_creation')
          .select('*')
          .eq('demande_id', demandeId)
          .not('edited_by', 'is', null)
          .order('updated_at', { ascending: false })
          .limit(1)
          .single();
          
        let docCreationData = null;
        let docError = null;
        
        if (editedData && !editedError) {
          // Use the latest admin-edited data
          console.log('Using admin-edited data (edited_by is not null)');
          docCreationData = editedData;
          setDataSource(`Admin-edited data (edited_by: ${editedData.edited_by})`);
        } else {
          // No admin edits found, use original user data (edited_by is null)
          console.log('No admin-edited data found, fetching original user data (edited_by is null)');
          const { data: originalData, error: originalError } = await supabase
            .from('document_creation')
            .select('*')
            .eq('demande_id', demandeId)
            .is('edited_by', null)
            .single();
            
          docCreationData = originalData;
          docError = originalError;
          setDataSource(originalData ? 'Original user data (edited_by: null)' : 'No data found');
        }
          
        console.log('Document creation data:', docCreationData);
        console.log('Document creation error:', docError);
        
        if (docError && docError.code !== 'PGRST116') {
          throw docError;
        }
        
        if (docCreationData) {
          console.log('Setting userHasCertificate to:', docCreationData.has_certificate);
          setUserHasCertificate(docCreationData.has_certificate);
          
          // Handle both certificate_file and certificate_file_path fields
          const certificateFile = docCreationData.certificate_file || docCreationData.certificate_file_path;
          if (docCreationData.has_certificate && certificateFile) {
            setExistingCertificateUrl(certificateFile);
          }
          
          if (!docCreationData.has_certificate) {
            // Handle both array format (company_names) and individual fields (company_name_1, etc.)
            let names: string[] = [];
            
            if (docCreationData.company_names && Array.isArray(docCreationData.company_names)) {
              names = docCreationData.company_names.filter((name: string) => name && name.trim() !== '');
            } else {
              // Handle individual company_name fields
              const individualNames = [
                docCreationData.company_name_1,
                docCreationData.company_name_2,
                docCreationData.company_name_3
              ].filter(name => name && name.trim() !== '');
              names = individualNames;
            }
            
            console.log('Setting suggested names:', names);
            setSuggestedNames(names);
          }
        } else {
          console.log('No document creation data found, setting userHasCertificate to false');
          // If no document creation data exists, default to false (no certificate)
          setUserHasCertificate(false);
        }
        
        // Then fetch existing denomination data if any
        const { data: denominationData, error } = await supabase
          .from('denomination')
          .select('*')
          .eq('demande_id', demandeId)
          .single();
          
        if (error && error.code !== 'PGRST116') { // PGRST116 is the "not found" error code
          throw error;
        }
        
        if (denominationData) {
          setDenominationSociale(denominationData.denomination_sociale || '');
          setIce(denominationData.ice || '');
          
          // If there's a certificate file, show the filename
          if (denominationData.certificat_negatif_path) {
            const pathParts = denominationData.certificat_negatif_path.split('/');
            setFileName(pathParts[pathParts.length - 1]);
          }
        }
        
        // Set selected name after both data are fetched
        if (docCreationData && denominationData && !docCreationData.has_certificate) {
          // Get names from either format
          let names: string[] = [];
          
          if (docCreationData.company_names && Array.isArray(docCreationData.company_names)) {
            names = docCreationData.company_names.filter((name: string) => name && name.trim() !== '');
          } else {
            const individualNames = [
              docCreationData.company_name_1,
              docCreationData.company_name_2,
              docCreationData.company_name_3
            ].filter(name => name && name.trim() !== '');
            names = individualNames;
          }
          
          if (names.length > 0 && denominationData.denomination_sociale) {
            if (names.includes(denominationData.denomination_sociale)) {
              setSelectedName(denominationData.denomination_sociale);
            } else {
              setSelectedName('autre');
              setShowCustomInput(true);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        // Set default state on error
        setUserHasCertificate(false);
      } finally {
        setDataLoading(false);
      }
    };
    
    fetchData();
  }, [demandeId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
      
      setFile(selectedFile);
      setFileName(selectedFile.name);
      setError('');
    }
  };

  const handleNameSelection = (value: string) => {
    setSelectedName(value);
    if (value === 'autre') {
      setShowCustomInput(true);
      setDenominationSociale('');
    } else {
      setShowCustomInput(false);
      setDenominationSociale(value);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      setUploading(true);
      
      // Validation based on user certificate status
      if (userHasCertificate === true) {
        // User has certificate - denomination should be auto-filled, just need ICE
        if (!ice) {
          setError('Veuillez remplir le champ ICE');
          setUploading(false);
          return;
        }
      } else if (userHasCertificate === false) {
        // User has no certificate - admin must select name, provide ICE and upload certificate
        if (!selectedName) {
          setError('Veuillez sélectionner un nom de société');
          setUploading(false);
          return;
        }
        if (selectedName === 'autre' && !denominationSociale) {
          setError('Veuillez saisir le nom de la société');
          setUploading(false);
          return;
        }
        if (!ice) {
          setError('Veuillez remplir le champ ICE');
          setUploading(false);
          return;
        }
        // Certificate upload is always required when user has no certificate
        if (!file && !fileName) {
          setError('Veuillez télécharger le certificat négatif - requis car l\'utilisateur n\'en possède pas');
          setUploading(false);
          return;
        }
      } else {
        // Fallback to original validation
        if (!denominationSociale || !ice) {
          setError('Veuillez remplir tous les champs obligatoires');
          setUploading(false);
          return;
        }
      }

      let certificatPath = '';
      let certificatUrl = '';
      
      // Upload file if it exists
      if (file) {
        const fileExt = fileName.split('.').pop();
        certificatPath = `${demandeId}/certificat_negatif.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('certificat-negatif')
          .upload(certificatPath, file, { upsert: true });
        
        if (uploadError) throw uploadError;
        
        // Get public URL for the file
        const { data: publicUrlData } = supabase.storage
          .from('certificat-negatif')
          .getPublicUrl(certificatPath);
          
        certificatUrl = publicUrlData.publicUrl;
      }

      // Update the denomination details in the new table
      const { error: updateError } = await supabase
        .from('denomination')
        .upsert({
          demande_id: demandeId,
          denomination_sociale: denominationSociale,
          ice: ice,
          ...(certificatPath && { certificat_negatif_path: certificatPath }),
          ...(certificatUrl && { certificat_negatif_url: certificatUrl })
        });
      
      if (updateError) throw updateError;
      
      setSuccess(true);
      onSave();
    } catch (error: any) {
      setError(error.message || 'Une erreur est survenue');
    } finally {
      setUploading(false);
    }
  };

  const sendEmail = async () => {
    if (!userEmail || !denominationSociale || !ice) {
      setError('Impossible d\'envoyer l\'email : informations manquantes');
      return;
    }

    try {
      setSendingEmail(true);
      setError('');

      // Prepare certificate information based on user's situation
      let certificateInfo = "Aucun certificat négatif n'a été téléchargé.";
      
      if (userHasCertificate === true && existingCertificateUrl) {
        certificateInfo = "Certificat négatif fourni par l'utilisateur et validé.";
      } else if (userHasCertificate === false) {
        if (selectedName === 'autre') {
          certificateInfo = "Nom personnalisé choisi - certificat négatif requis.";
        } else {
          certificateInfo = `Nom sélectionné parmi les propositions: ${selectedName}`;
        }
      } else {
        // Check if there's a certificate path in the database (fallback)
        const { data, error } = await supabase
          .from('denomination')
          .select('certificat_negatif_url')
          .eq('demande_id', demandeId)
          .single();
          
        if (!error && data && data.certificat_negatif_url) {
          certificateInfo = `Votre certificat négatif est disponible à l'adresse suivante: ${data.certificat_negatif_url}`;
        }
      }

      // Prepare template parameters
      const templateParams = {
        to_email: userEmail,
        denomination_sociale: denominationSociale,
        ice: ice,
        certificate_info: certificateInfo,
        // Add explicit message content to ensure it appears in the email
        subject: "Informations de Dénomination - Wintime",
        message: `
Bonjour,

Voici les détails de votre dénomination sociale:

- Dénomination Sociale: ${denominationSociale}
- ICE: ${ice}
- Certificat Négatif: ${certificateInfo}

Cordialement,
L'équipe Wintime
        `,
        from_name: "Wintime",
        reply_to: "no-reply@wintime.ma"
      };

      console.log("Sending email with params:", templateParams);

      // Send email using EmailJS
      const result = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams,
        EMAILJS_PUBLIC_KEY
      );

      if (result.text === 'OK') {
        setEmailSent(true);
        setTimeout(() => setEmailSent(false), 3000); // Reset after 3 seconds
      } else {
        throw new Error('Échec de l\'envoi de l\'email');
      }
    } catch (error: any) {
      console.error('Email sending error:', error);
      setError(`Erreur lors de l'envoi de l'email: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm">
      <h2 className="text-xl font-semibold text-gray-800 mb-6">Étape 1: Dénomination</h2>
      
      {/* Debug Info */}
      <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-md mb-4">
        <h3 className="font-medium text-yellow-800 mb-2">Debug Info (Admin Only)</h3>
        <div className="text-sm text-yellow-700">
          <p>Data Loading: {dataLoading ? 'Yes' : 'No'}</p>
          <p>Data Source: {dataSource || 'Loading...'}</p>
          <p>User Has Certificate: {userHasCertificate === null ? 'Unknown' : userHasCertificate ? 'Yes' : 'No'}</p>
          <p>Suggested Names: {suggestedNames.length > 0 ? suggestedNames.join(', ') : 'None'}</p>
          <p>Selected Name: {selectedName || 'None'}</p>
          <p>Show Custom Input: {showCustomInput ? 'Yes' : 'No'}</p>
          <p>Existing Certificate URL: {existingCertificateUrl || 'None'}</p>
        </div>
      </div>
      
      {error && (
        <div className="bg-red-50 text-red-700 p-3 rounded-md mb-4">
          {error}
        </div>
      )}
      
      {success && (
        <div className="bg-green-50 text-green-700 p-3 rounded-md mb-4">
          Les informations ont été enregistrées avec succès.
        </div>
      )}
      
      {emailSent && (
        <div className="bg-green-50 text-green-700 p-3 rounded-md mb-4">
          Email envoyé avec succès à {userEmail}
        </div>
      )}
      
      {dataLoading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-700"></div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left column - Main form */}
          <div className="space-y-6">
            {/* Denomination Section */}
            {userHasCertificate === true ? (
              // User has certificate - show denomination as editable field
              <div>
                <label htmlFor="denomination" className="block text-sm font-medium text-gray-700 mb-1">
                  Dénomination Sociale *
                </label>
                <input
                  id="denomination"
                  type="text"
                  value={denominationSociale}
                  onChange={e => setDenominationSociale(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom de l'entreprise (selon certificat négatif)"
                  required
                />
                <p className="text-xs text-green-600 mt-1">
                  ✓ L'utilisateur dispose d'un certificat négatif
                </p>
              </div>
            ) : userHasCertificate === false ? (
              // User suggested names - show dropdown selection
              <div>
                <label htmlFor="denomination-select" className="block text-sm font-medium text-gray-700 mb-2">
                  Dénomination Sociale *
                </label>
                <select
                  id="denomination-select"
                  value={selectedName}
                  onChange={(e) => handleNameSelection(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  required
                >
                  <option value="">Sélectionner un nom de société</option>
                  {suggestedNames.map((name, index) => (
                    <option key={index} value={name}>
                      {name}
                    </option>
                  ))}
                  <option value="autre">mettre à disposition du client.</option>
                </select>
                
                {showCustomInput && (
                  <div className="mt-4">
                    <label htmlFor="custom-denomination" className="block text-sm font-medium text-gray-700 mb-1">
                      Nom personnalisé *
                    </label>
                    <input
                      id="custom-denomination"
                      type="text"
                      value={denominationSociale}
                      onChange={e => setDenominationSociale(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Saisir le nom de la société"
                      required
                    />
                  </div>
                )}
                
                <p className="text-xs text-blue-600 mt-2">
                  ℹ L'utilisateur a proposé {suggestedNames.length} nom(s)
                </p>
              </div>
            ) : (
              // Fallback - original input
              <div>
                <label htmlFor="denomination" className="block text-sm font-medium text-gray-700 mb-1">
                  Dénomination Sociale *
                </label>
                <input
                  id="denomination"
                  type="text"
                  value={denominationSociale}
                  onChange={e => setDenominationSociale(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom de l'entreprise"
                  required
                />
              </div>
            )}
            
            {/* ICE Field */}
            <div>
              <label htmlFor="ice" className="block text-sm font-medium text-gray-700 mb-1">
                ICE (Identifiant Commun de l'Entreprise) *
              </label>
              <input
                id="ice"
                type="text"
                value={ice}
                onChange={e => setIce(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="000000000000000"
                maxLength={15}
                required
              />
              <p className="text-xs text-gray-500 mt-1">Format: 15 chiffres sans espaces</p>
            </div>
            
            {/* Email Field */}
            <div>
              <label htmlFor="userEmail" className="block text-sm font-medium text-gray-700 mb-1">
                Email (pour envoi de notification)
              </label>
              <div className="flex items-center">
                <input
                  id="userEmail"
                  type="text"
                  value={userEmail}
                  onChange={e => setUserEmail(e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="email@exemple.com"
                />
                <Button
                  type="button"
                  onClick={sendEmail}
                  disabled={sendingEmail || !userEmail}
                  className="rounded-l-none"
                >
                  {sendingEmail ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Envoi...
                    </>
                  ) : 'Envoyer email'}
                </Button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Un email sera envoyé à cette adresse avec les détails de la dénomination
              </p>
            </div>
          </div>
          
          {/* Right column - Certificate section */}
          <div className="bg-gray-50 p-6 rounded-lg border border-dashed border-gray-300">
            <h3 className="font-medium text-gray-700 mb-3">Certificat Négatif</h3>
            
            {userHasCertificate === true && existingCertificateUrl ? (
              // User has certificate - show existing certificate
              <div className="text-center">
                <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-green-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-medium text-green-800">Certificat négatif disponible</p>
                  <p className="text-xs text-green-600 mt-1">L'utilisateur a fourni son certificat négatif</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => window.open(existingCertificateUrl, '_blank')}
                  className="w-full"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  Voir le certificat négatif
                </Button>
              </div>
            ) : userHasCertificate === false || userHasCertificate === null ? (
              // Show upload section when user has no certificate or data is unknown
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-2">
                  {userHasCertificate === false 
                    ? "L'utilisateur n'a pas de certificat négatif - Veuillez télécharger le certificat négatif (format PDF uniquement)"
                    : "Veuillez télécharger une copie du certificat négatif (format PDF uniquement)"
                  }
                </p>
                
                <div className="relative border rounded-md bg-white">
                  <input
                    type="file"
                    id="certificat"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    accept="application/pdf"
                  />
                  
                  <div className="p-4 text-center">
                    {fileName ? (
                      <div className="text-sm text-gray-900 break-all">{fileName}</div>
                    ) : (
                      <>
                        <div className="text-blue-600 mb-1">Cliquez pour sélectionner un fichier</div>
                        <div className="text-xs text-gray-500">ou glissez-déposez un fichier ici</div>
                      </>
                    )}
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 mt-2">Taille maximale: 5 MB</p>
                
                {fileName && (
                  <div className="flex items-center p-2 bg-blue-50 text-blue-700 rounded-md mt-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm">Fichier prêt à être téléchargé</span>
                  </div>
                )}
              </div>
            ) : (
              // This case should not occur with the new logic
              <div className="text-center">
                <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-medium text-gray-800">État indéterminé</p>
                  <p className="text-xs text-gray-600 mt-1">Veuillez vérifier les données de l'utilisateur</p>
                </div>
              </div>
            )}
          </div>
        </div>
        
        <div className="mt-8 flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
          >
            Retour
          </Button>
          
          <Button
            type="submit"
            disabled={uploading}
          >
            {uploading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Enregistrement...
              </>
            ) : 'Enregistrer et continuer'}
          </Button>
        </div>
        </form>
      )}
    </div>
  );
};

export default CreationDenomination; 