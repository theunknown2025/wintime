import React, { useState, useEffect } from 'react';
// @ts-ignore - Missing type declarations for headlessui
import { RadioGroup } from '@headlessui/react';
import { User } from '../../../../../utils/userService';
import { saveStep2, getDemandeById } from '../../../../../services/demandeService';
import { ArrowLeft, ArrowRight, Save, X } from 'lucide-react';

interface FD_StepTwoProp {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onCancel: () => void;
  user: User;
  demandeId: string;
}

// Updated city options with all requested cities
const cities = [
  { id: 'casablanca', name: 'Casablanca', description: 'Centre économique' },
  { id: 'rabat', name: 'Rabat', description: 'Capitale administrative' },
  { id: 'marrakech', name: 'Marrakech', description: 'Ville touristique' },
  { id: 'tanger', name: 'Tanger', description: 'Ville portuaire' },
  { id: 'fes', name: 'Fès', description: 'Ville impériale' },
  { id: 'dakhla', name: 'Dakhla', description: 'Ville côtière sud' },
  { id: 'agadir', name: 'Agadir', description: 'Station balnéaire' }
];

const FD_StepTwo: React.FC<FD_StepTwoProp> = ({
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
  const [loading, setLoading] = useState(false);

  // Fetch existing data for the specific demande
  useEffect(() => {
    const fetchExistingData = async () => {
      if (!demandeId || demandeId.trim() === '') {
        setError('ID de demande manquant. Veuillez actualiser la page ou retourner à la liste des demandes.');
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const { demande, error: fetchError } = await getDemandeById(demandeId);
        
        if (fetchError) {
          console.error('Error fetching demande:', fetchError);
          setError('Erreur lors du chargement des données de la demande.');
          return;
        }

        if (demande) {
          // Update form data with existing values if they exist
          setFormData((prev: any) => ({
            ...prev,
            city: demande.city || prev.city || ''
          }));
          console.log('Loaded existing data for demande:', demandeId);
        }
      } catch (error) {
        console.error('Error fetching demande data:', error);
        setError('Une erreur est survenue lors du chargement des données.');
      } finally {
        setLoading(false);
      }
    };

    fetchExistingData();
  }, [demandeId, setFormData]);

  const handleCityChange = (city: string) => {
    setFormData({ ...formData, city });
    setSaveSuccess(false);
  };

  const saveToDatabase = async () => {
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      // Validate required fields
      if (!formData.city) {
        setError('Veuillez remplir tous les champs obligatoires');
        return;
      }

      // Strict validation: demandeId must be a non-empty string
      if (!demandeId || typeof demandeId !== 'string' || demandeId.trim() === '') {
        setError('ID de demande manquant. Veuillez attendre le chargement de la demande ou actualiser la page.');
        console.error('❌ [FD_StepTwo] Cannot save: demandeId is missing or invalid:', demandeId);
        setSaving(false);
        return;
      }

      console.log('🟡 [FD_StepTwo] Saving step 2 for demande:', demandeId);
      // Update the specific demande with step 2 data
      const response = await saveStep2(demandeId, {
        city: formData.city
      });

      if (response.error) {
        setError(response.error.message || 'Une erreur est survenue lors de l\'enregistrement');
        return;
      }
      
      setSaveSuccess(true);
      console.log('Saved step 2 data for demande:', demandeId);
    } catch (err) {
      console.error('Error saving step 2:', err);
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

  return (
    <div className="space-y-8">
      {loading && (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
          <span className="ml-2 text-gray-600">Chargement des données...</span>
        </div>
      )}
      
      <h2 className="text-2xl font-semibold text-gray-900">Informations de Création</h2>
      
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
      
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Dans quelle ville souhaitez-vous créer votre entreprise ?
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {cities.map((city) => (
              <div 
                key={city.id}
                onClick={() => handleCityChange(city.id)}
                className={`
                  cursor-pointer rounded-lg p-4 transition-all duration-200
                  ${formData.city === city.id 
                    ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                    : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                  }
                `}
              >
                <div className="flex flex-col items-center text-center">
                  <div>
                    <div className="font-medium text-gray-900">{city.name}</div>
                    <div className="text-xs text-gray-500 mt-1">{city.description}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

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
                Enregistrer Étape 2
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
            disabled={saving || !formData.city}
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

export default FD_StepTwo;
