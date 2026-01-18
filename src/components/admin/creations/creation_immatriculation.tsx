import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';
import emailjs from '@emailjs/browser';
import { CheckCircle, AlertCircle, Calendar, Edit2, Trash2, Save, X } from 'lucide-react';

interface CreationImmatriculationProps {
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

const CreationImmatriculation: React.FC<CreationImmatriculationProps> = ({ 
  demandeId, 
  onSave,
  onBack
}) => {
  // Form states
  const [dateDepot, setDateDepot] = useState('');
  const [numeroImmatriculation, setNumeroImmatriculation] = useState('');
  
  // UI states
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  
  // Edit states
  const [isEditing, setIsEditing] = useState(false);
  const [hasSavedData, setHasSavedData] = useState(false);

  // Fetch existing data if available
  useEffect(() => {
    fetchData();
  }, [demandeId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      setSaving(true);
      
      let updateData: any = {};
      
      // Set date and numero if provided
      if (dateDepot) {
        updateData.date_depot = dateDepot;
      }
      if (numeroImmatriculation) {
        updateData.numero_immatriculation = numeroImmatriculation;
      }

      if (isEditing) {
        // Update existing record
        const { error: updateError } = await supabase
          .from('immatriculation')
          .update(updateData)
          .eq('demande_id', demandeId);
        
        if (updateError) throw updateError;
      } else {
        // Insert new record
        const { error: insertError } = await supabase
          .from('immatriculation')
          .insert({
            demande_id: demandeId,
            ...updateData
          });
        
        if (insertError) throw insertError;
      }
      
      setSuccess(true);
      setIsEditing(false);
      setHasSavedData(true);
      onSave();
    } catch (error: any) {
      setError(error.message || 'Une erreur est survenue');
    } finally {
      setSaving(false);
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
        .from('immatriculation')
        .select('*')
        .eq('demande_id', demandeId)
        .single();
        
      let infoDetails = "Informations d'immatriculation non disponibles.";
      
      if (!error && data) {
        const details = [];
        if (data.date_depot) {
          details.push(`- Date de dépôt: ${new Date(data.date_depot).toLocaleDateString('fr-FR')}`);
        }
        if (data.numero_immatriculation) {
          details.push(`- Numéro d'immatriculation: ${data.numero_immatriculation}`);
        }
        
        if (details.length > 0) {
          infoDetails = `Informations d'immatriculation:\n${details.join('\n')}`;
        }
      }

      const emailParams = {
        to_email: userEmail,
        subject: 'Étape 4: Immatriculation - Informations disponibles',
        message: `Bonjour,

L'étape d'immatriculation de votre demande de création d'entreprise est maintenant complète.

${infoDetails}

Ces informations sont nécessaires pour poursuivre le processus de création de votre entreprise.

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

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    // Reset to original values from database
    fetchData();
  };

  const handleDelete = async () => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('immatriculation')
        .delete()
        .eq('demande_id', demandeId);
      
      if (error) throw error;
      
      setDateDepot('');
      setNumeroImmatriculation('');
      setIsEditing(false);
      setHasSavedData(false);
      setSuccess(true);
    } catch (error: any) {
      setError(error.message || 'Erreur lors de la suppression');
    } finally {
      setSaving(false);
    }
  };

  // Function to refetch data (move fetchData outside useEffect)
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
      
      // Fetch existing immatriculation data
      const { data: immatriculationData, error } = await supabase
        .from('immatriculation')
        .select('*')
        .eq('demande_id', demandeId)
        .single();
        
      if (error && error.code !== 'PGRST116') {
        throw error;
      }
      
      if (immatriculationData) {
        // Set existing data
        if (immatriculationData.date_depot) {
          setDateDepot(immatriculationData.date_depot);
        }
        if (immatriculationData.numero_immatriculation) {
          setNumeroImmatriculation(immatriculationData.numero_immatriculation);
        }
        setHasSavedData(true);
      } else {
        setHasSavedData(false);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Étape 4: Immatriculation
        </h2>
        <p className="text-gray-600">
          Enregistrez les informations d'immatriculation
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
          <span className="text-green-700">Informations sauvegardées avec succès!</span>
        </div>
      )}

      {hasSavedData && !isEditing && (
        <div className="mb-6 bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
          <div className="bg-gray-100 px-6 py-3 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800">
              Informations d'immatriculation enregistrées
            </h3>
          </div>
          <div className="p-6 space-y-4">
            {/* Date de dépôt */}
            {dateDepot && (
              <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
                <div className="flex-1">
                  <span className="block text-sm font-medium text-gray-600 mb-1">
                    Date de dépôt du dossier
                  </span>
                  <span className="text-lg font-medium text-gray-900">
                    {new Date(dateDepot).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              </div>
            )}

            {/* Numéro d'immatriculation */}
            {numeroImmatriculation && (
              <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg">
                <div className="flex-1">
                  <span className="block text-sm font-medium text-gray-600 mb-1">
                    Numéro d'immatriculation
                  </span>
                  <span className="text-lg font-medium text-gray-900">
                    {numeroImmatriculation}
                  </span>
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
                disabled={saving}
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
          {/* Date de dépôt et Numéro d'immatriculation Section */}
          <div className="border border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Informations d'immatriculation
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date de dépôt du dossier
                </label>
                <input
                  type="date"
                  value={dateDepot}
                  onChange={(e) => setDateDepot(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Numéro d'immatriculation
                </label>
                <input
                  type="text"
                  value={numeroImmatriculation}
                  onChange={(e) => setNumeroImmatriculation(e.target.value)}
                  placeholder="Ex: RC 123456"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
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
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {saving ? 'Sauvegarde...' : isEditing ? 'Mettre à jour' : 'Sauvegarder'}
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
    </div>
  );
};

export default CreationImmatriculation; 