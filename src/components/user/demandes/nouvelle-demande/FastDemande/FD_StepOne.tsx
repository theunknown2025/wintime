import React, { useState } from 'react';
import { Save, ArrowLeft, ArrowRight, X, Building2, Users, Building, Landmark, BookOpen, AlertCircle, CheckCircle } from 'lucide-react';
import MeetingScheduler from '../steps/MeetingScheduler';
import { saveStep1 } from '../../../../../services/demandeService';
import { User } from '../../../../../utils/userService';

interface FormData {
  formeJuridique: string;
  structure: string;
  meetingDate?: Date;
}

interface FD_StepOneProps {
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onCancel: () => void;
  user: User;
  demandeId: string | null;
}

const FD_StepOne: React.FC<FD_StepOneProps> = ({
  formData,
  setFormData,
  onNext,
  onPrevious,
  onSave,
  onCancel,
  user,
  demandeId
}) => {
  const [showContactMessage, setShowContactMessage] = useState(false);
  const [showMeetingScheduler, setShowMeetingScheduler] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');

  const standardOptions = [
    { id: 'sas', name: 'SAS', icon: <Building2 className="h-8 w-8" /> },
    { id: 'sarl', name: 'SARL', icon: <Users className="h-8 w-8" /> },
  ];

  const specialOptions = [
    { id: 'sa', name: 'SA', icon: <Building className="h-8 w-8" /> },
    { id: 'sci', name: 'SCI', icon: <Landmark className="h-8 w-8" /> },
    { id: 'succursale', name: 'Succursale', icon: <BookOpen className="h-8 w-8" /> },
  ];

  const handleFormeJuridiqueSelect = (forme: string) => {
    const isSpecialOption = specialOptions.some(opt => opt.id === forme);
    setShowContactMessage(isSpecialOption);
    setFormData(prev => ({ ...prev, formeJuridique: forme, structure: '' }));
  };

  const handleStructureSelect = (structure: string) => {
    setFormData(prev => ({ ...prev, structure }));
  };

  const handleScheduleMeeting = (date: Date) => {
    setFormData(prev => ({ ...prev, meetingDate: date }));
    setShowMeetingScheduler(false);
  };

  const saveToDatabase = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError('');

    try {
      if (!user.id) {
        setSaveError('ID utilisateur non défini.');
        setIsSaving(false);
        return;
      }
      
      // Strict validation: demandeId must be a non-empty string
      if (!demandeId || typeof demandeId !== 'string' || demandeId.trim() === '') {
        setSaveError('ID de demande manquant. Veuillez attendre le chargement de la demande ou actualiser la page.');
        console.error('❌ [FD_StepOne] Cannot save: demandeId is missing or invalid:', demandeId);
        setIsSaving(false);
        return;
      }
      
      console.log('🟡 [FD_StepOne] Saving step 1 for demande:', demandeId);
      const response = await saveStep1({
        user_id: user.id,
        forme_juridique: formData.formeJuridique,
        structure: formData.structure,
        meeting_date: formData.meetingDate
      }, demandeId);

      if (response.error) {
        setSaveError(response.error.message || 'Une erreur est survenue lors de l\'enregistrement');
      } else {
        setSaveSuccess(true);
        onSave();
      }
    } catch (error) {
      setSaveError('Une erreur est survenue lors de l\'enregistrement');
      console.error('Error saving form data:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSave = () => {
    saveToDatabase();
  };

  const handleNext = () => {
    saveToDatabase().then(() => {
      onNext();
    });
  };

  const isSpecialOptionSelected = specialOptions.some(opt => opt.id === formData.formeJuridique);

  return (
    <div className="space-y-6">
      {saveSuccess && (
        <div className="bg-green-50 p-4 rounded-lg flex items-start">
          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
          <p className="text-green-700">Les données ont été enregistrées avec succès.</p>
        </div>
      )}

      {saveError && (
        <div className="bg-red-50 p-4 rounded-lg flex items-start">
          <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
          <p className="text-red-700">{saveError}</p>
        </div>
      )}

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="space-y-8">
          {/* Main Question */}
          <div>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Optez-vous pour quelle forme juridique?
            </h2>

            {/* Standard Options (SAS, SARL) */}
            <div className="mb-8">
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Options standards
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {standardOptions.map((option) => (
                  <div key={option.id} className="space-y-3">
                    {/* Main Option */}
                    <button
                      onClick={() => handleFormeJuridiqueSelect(option.id)}
                      className={`w-full p-6 border-2 rounded-lg transition-all hover:shadow-md ${
                        formData.formeJuridique === option.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-200'
                      }`}
                    >
                      <div className="flex flex-col items-center space-y-3">
                        <div className={`${
                          formData.formeJuridique === option.id ? 'text-blue-600' : 'text-gray-500'
                        }`}>
                          {option.icon}
                        </div>
                        <span className="font-medium text-gray-900">{option.name}</span>
                      </div>
                    </button>

                    {/* Sub Options - Only show when this option is selected */}
                    {formData.formeJuridique === option.id && (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => handleStructureSelect('seul')}
                          className={`p-3 border-2 rounded-lg transition-all ${
                            formData.structure === 'seul'
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-blue-200'
                          }`}
                        >
                          <span className="font-medium text-sm">Associé Unique</span>
                        </button>
                        <button
                          onClick={() => handleStructureSelect('plusieurs')}
                          className={`p-3 border-2 rounded-lg transition-all ${
                            formData.structure === 'plusieurs'
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-blue-200'
                          }`}
                        >
                          <span className="font-medium text-sm">Plusieurs Associés</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Special Options (SA, SCI, Succursale) */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-3">
                Options spéciales (nécessitant un accompagnement)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {specialOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => handleFormeJuridiqueSelect(option.id)}
                    className={`relative p-6 border-2 rounded-lg transition-all hover:shadow-md ${
                      formData.formeJuridique === option.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-200'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-3">
                      <div className={`${
                        formData.formeJuridique === option.id ? 'text-blue-600' : 'text-gray-500'
                      }`}>
                        {option.icon}
                      </div>
                      <span className="font-medium text-gray-900">{option.name}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Contact Message for SA, SCI, Succursale */}
            {showContactMessage && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-blue-700 mb-4">
                  Pour cette forme juridique, nous vous recommandons de prendre contact avec nos experts 
                  qui vous accompagneront dans la création de votre société.
                </p>
                {formData.meetingDate ? (
                  <div className="space-y-2">
                    <p className="text-sm text-blue-600">
                      Rendez-vous programmé pour le {formData.meetingDate.toLocaleDateString('fr-FR')} à{' '}
                      {formData.meetingDate.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <button
                      onClick={() => setShowMeetingScheduler(true)}
                      className="text-sm text-blue-700 underline hover:text-blue-800"
                    >
                      Modifier le rendez-vous
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowMeetingScheduler(true)}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Prendre RDV
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Meeting Scheduler Modal */}
        <MeetingScheduler
          isOpen={showMeetingScheduler}
          onClose={() => setShowMeetingScheduler(false)}
          onSchedule={handleScheduleMeeting}
        />
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
          {onPrevious && (
            <button
              type="button"
              onClick={onPrevious}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Précédent
            </button>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !formData.formeJuridique}
            className={`inline-flex items-center px-4 py-2 border shadow-sm text-sm font-medium rounded-md 
              ${isSaving ? 'opacity-70 cursor-not-allowed' : ''} 
              text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border-blue-300`}
          >
            {isSaving ? (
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
                Enregistrer Étape 1
              </>
            )}
          </button>
        </div>

        <div className="flex space-x-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <X className="h-4 w-4 mr-2" />
              Annuler Demande
            </button>
          )}
          {!isSpecialOptionSelected && (
            <button
              type="button"
              onClick={handleNext}
              disabled={isSaving || !formData.formeJuridique || (
                (formData.formeJuridique === 'sas' || formData.formeJuridique === 'sarl') && !formData.structure
              )}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Suivant
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FD_StepOne;
