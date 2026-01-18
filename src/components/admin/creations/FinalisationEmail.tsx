import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';
import emailjs from '@emailjs/browser';
import { Send, CheckCircle, AlertCircle } from 'lucide-react';

// Configure EmailJS constants
const EMAILJS_SERVICE_ID = 'service_8816ad7';
const EMAILJS_TEMPLATE_ID = 'template_7t0cj9x';
const EMAILJS_PUBLIC_KEY = 'Ox2b6SOQu3y-bvTa7';

interface FinalisationEmailProps {
  demandeId: string;
  userEmail: string;
  documentUrls: {
    modeleJ?: string;
    attestationTp?: string;
    bulletinNotification?: string;
    affiliationCnss?: string;
  };
}

const FinalisationEmail: React.FC<FinalisationEmailProps> = ({
  demandeId,
  userEmail,
  documentUrls
}) => {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const editorRef = useRef<any>(null);

  // Initialize TinyMCE when component mounts and showEditor is true
  useEffect(() => {
    if (!showEditor) return;

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      const loadTinyMCE = async () => {
        // Check if TinyMCE is already loaded
        if (window.tinymce) {
          initializeEditor();
          return;
        }

        // Load TinyMCE script
        const script = document.createElement('script');
        script.src = 'https://cdn.tiny.cloud/1/8zqtjlumo8xzy2pnjvfrjfi9w3bxr22h3kvgt2cqgxg8ianm/tinymce/6/tinymce.min.js';
        script.referrerPolicy = 'origin';
        document.head.appendChild(script);

        script.onload = () => {
          if (window.tinymce) {
            initializeEditor();
          }
        };
      };

      const initializeEditor = () => {
        if (window.tinymce) {
          console.log('Initializing TinyMCE editor...');
          // Remove any existing editor first
          window.tinymce.remove('#email-editor');
          
          window.tinymce.init({
            selector: '#email-editor',
            height: 400,
            menubar: false,
            plugins: [
              'advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview',
              'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
              'insertdatetime', 'media', 'table', 'code', 'help', 'wordcount'
            ],
            toolbar: 'undo redo | blocks | ' +
              'bold italic forecolor | alignleft aligncenter ' +
              'alignright alignjustify | bullist numlist outdent indent | ' +
              'removeformat | help',
            content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px }',
            setup: (editor) => {
              console.log('TinyMCE editor setup complete');
              editorRef.current = editor;
              
              // Set initial content with document links
              const initialContent = generateInitialContent();
              console.log('Setting initial content:', initialContent);
              editor.setContent(initialContent);
              setContent(initialContent);
              
              editor.on('Change', () => {
                setContent(editor.getContent());
              });
            },
            init_instance_callback: (editor) => {
              console.log('TinyMCE editor initialized successfully');
            }
          });
        } else {
          console.log('TinyMCE not available');
        }
      };

      loadTinyMCE();
    }, 100);

    return () => {
      clearTimeout(timer);
      if (window.tinymce && editorRef.current) {
        window.tinymce.remove('#email-editor');
      }
    };
  }, [showEditor, documentUrls]);

  const generateInitialContent = () => {
    const documentLinks = [];
    
    if (documentUrls.modeleJ) {
      documentLinks.push(`<li><a href="${documentUrls.modeleJ}" target="_blank">Modèle J</a></li>`);
    }
    if (documentUrls.attestationTp) {
      documentLinks.push(`<li><a href="${documentUrls.attestationTp}" target="_blank">Attestation d'inscription à la TP</a></li>`);
    }
    if (documentUrls.bulletinNotification) {
      documentLinks.push(`<li><a href="${documentUrls.bulletinNotification}" target="_blank">Bulletin de notification de l'identifiant fiscal</a></li>`);
    }
    if (documentUrls.affiliationCnss) {
      documentLinks.push(`<li><a href="${documentUrls.affiliationCnss}" target="_blank">Affiliation à la CNSS</a></li>`);
    }

    const linksHtml = documentLinks.length > 0 
      ? `<ul>${documentLinks.join('')}</ul>`
      : '<p>Aucun document disponible pour le moment.</p>';

    return `
      <h2>Félicitations! Votre création d'entreprise est terminée</h2>
      
      <p>Bonjour,</p>
      
      <p>Nous avons le plaisir de vous informer que la procédure de création de votre entreprise est maintenant <strong>complète</strong>.</p>
      
      <p>Votre entreprise est officiellement créée et tous les documents administratifs sont prêts.</p>
      
      <h3>Documents disponibles :</h3>
      ${linksHtml}
      
      <p>Ces documents sont importants pour votre entreprise. Nous vous recommandons de les conserver précieusement.</p>
      
      <p>Si vous avez des questions ou besoin d'assistance supplémentaire, n'hésitez pas à nous contacter.</p>
      
      <p>Cordialement,<br>
      L'équipe Wintime</p>
    `;
  };

  const handleSendEmail = async () => {
    if (!content.trim()) {
      setError('Le contenu de l\'email ne peut pas être vide');
      return;
    }

    try {
      setSending(true);
      setError('');

      // Convert HTML content to plain text for better email formatting
      const plainTextContent = content
        .replace(/<h2>/g, '\n\n')
        .replace(/<\/h2>/g, '\n')
        .replace(/<h3>/g, '\n\n')
        .replace(/<\/h3>/g, '\n')
        .replace(/<p>/g, '\n')
        .replace(/<\/p>/g, '\n')
        .replace(/<br>/g, '\n')
        .replace(/<strong>/g, '**')
        .replace(/<\/strong>/g, '**')
        .replace(/<ul>/g, '\n')
        .replace(/<\/ul>/g, '\n')
        .replace(/<li>/g, '• ')
        .replace(/<\/li>/g, '\n')
        .replace(/<a href="([^"]*)" target="_blank">([^<]*)<\/a>/g, '$2: $1')
        .replace(/\n\s*\n/g, '\n\n')
        .trim();

      // Get user name for email
      const { data: userData, error: userError } = await supabase
        .from('demandes')
        .select(`
          users!demandes_user_id_fkey (
            first_name,
            last_name
          )
        `)
        .eq('id', demandeId)
        .single();

      const user = userData?.users as any;
      const userName = user ? `${user.first_name} ${user.last_name}` : 'Client';

      const emailParams = {
        to_email: userEmail,
        to_name: userName,
        subject: 'Étape 6: Finalisation - Création d\'entreprise terminée!',
        message: plainTextContent,
        html_message: content, // HTML version for EmailJS templates that support it
        from_name: "Wintime",
        reply_to: "contact@wintime.ma"
      };

      console.log('Sending finalisation email with params:', emailParams);
      console.log('To email:', userEmail);
      console.log('To name:', userName);

      const result = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        emailParams,
        EMAILJS_PUBLIC_KEY
      );

      console.log('EmailJS result:', result);

      setSuccess(true);
    } catch (error: any) {
      setError('Erreur lors de l\'envoi de l\'email: ' + error.message);
    } finally {
      setSending(false);
    }
  };

  if (!showEditor) {
    return (
      <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="font-medium text-blue-900 mb-1">Tous les documents sont prêts</h4>
            <p className="text-sm text-blue-700">Vous pouvez maintenant envoyer l'email de finalisation au client</p>
          </div>
          <Button
            type="button"
            onClick={() => setShowEditor(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Send className="h-4 w-4 mr-2" />
            Envoyer Email
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-7xl mx-4 h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-1 flex items-center">
                <Send className="h-5 w-5 mr-2" />
                Email de finalisation
              </h3>
              <p className="text-sm text-gray-600">
                Destinataire: {userEmail}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowEditor(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              Fermer
            </Button>
          </div>
        </div>

        <div className="flex-1 flex">
          {/* Left side - Email content */}
          <div className="w-1/2 p-6 border-r border-gray-200">
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md flex items-center">
                <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
                <span className="text-red-700">{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                <span className="text-green-700">Email envoyé avec succès!</span>
              </div>
            )}

                         <div className="mb-4">
               <label className="block text-sm font-medium text-gray-700 mb-2">
                 Contenu de l'email
               </label>
               <textarea
                 id="email-editor"
                 className="w-full border border-gray-300 rounded-md"
                 style={{ height: '400px', minHeight: '400px' }}
                 placeholder="Chargement de l'éditeur..."
                 defaultValue={generateInitialContent()}
               />
             </div>

            <div className="flex justify-end space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEditor(false)}
                disabled={sending}
              >
                Annuler
              </Button>
              <Button
                type="button"
                onClick={handleSendEmail}
                disabled={sending || success}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {sending ? 'Envoi...' : success ? 'Email envoyé' : 'Envoyer l\'email'}
              </Button>
            </div>
          </div>

          {/* Right side - Document preview */}
          <div className="w-1/2 p-6 bg-gray-50">
            <h4 className="text-lg font-semibold text-gray-800 mb-4">Aperçu des documents</h4>
            <div className="space-y-4">
              {documentUrls.modeleJ && (
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <h5 className="font-medium text-gray-900 mb-2">Modèle J</h5>
                  <a 
                    href={documentUrls.modeleJ} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Voir le document →
                  </a>
                </div>
              )}
              {documentUrls.attestationTp && (
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <h5 className="font-medium text-gray-900 mb-2">Attestation d'inscription à la TP</h5>
                  <a 
                    href={documentUrls.attestationTp} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Voir le document →
                  </a>
                </div>
              )}
              {documentUrls.bulletinNotification && (
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <h5 className="font-medium text-gray-900 mb-2">Bulletin de notification de l'identifiant fiscal</h5>
                  <a 
                    href={documentUrls.bulletinNotification} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Voir le document →
                  </a>
                </div>
              )}
              {documentUrls.affiliationCnss && (
                <div className="bg-white p-4 rounded-lg border border-gray-200">
                  <h5 className="font-medium text-gray-900 mb-2">Affiliation à la CNSS</h5>
                  <a 
                    href={documentUrls.affiliationCnss} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Voir le document →
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinalisationEmail; 