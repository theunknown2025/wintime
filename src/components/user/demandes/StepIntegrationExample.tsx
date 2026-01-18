import React, { useState } from 'react';
import useProgressUpdate from './useProgressUpdate';

// Example of how to integrate progress tracking into an existing step component
interface ExampleStepProps {
  demandeId: string;
  onSave: () => void;
  onNext: () => void;
}

const ExampleStep: React.FC<ExampleStepProps> = ({ demandeId, onSave, onNext }) => {
  const [formData, setFormData] = useState({
    companyName: '',
    businessType: ''
  });
  const [isSaving, setIsSaving] = useState(false);

  // Use the progress update hook
  const { updateProgress } = useProgressUpdate({
    demandeId,
    currentStep: 'information_creation' // Replace with your actual step name
  });

  const handleSave = async () => {
    setIsSaving(true);
    
    try {
      // 1. Save your form data to the database
      // await saveFormDataToDatabase(formData);
      
      // 2. Update progress tracking
      const success = await updateProgress();
      
      if (success) {
        console.log('Progress updated successfully');
        onSave();
      } else {
        console.error('Failed to update progress');
      }
    } catch (error) {
      console.error('Error saving:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleNext = async () => {
    // You can also update progress when moving to next step
    await updateProgress();
    onNext();
  };

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-4">Example Step</h2>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Company Name
          </label>
          <input
            type="text"
            value={formData.companyName}
            onChange={(e) => setFormData(prev => ({ ...prev, companyName: e.target.value }))}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Business Type
          </label>
          <select
            value={formData.businessType}
            onChange={(e) => setFormData(prev => ({ ...prev, businessType: e.target.value }))}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="">Select business type</option>
            <option value="retail">Retail</option>
            <option value="services">Services</option>
            <option value="manufacturing">Manufacturing</option>
          </select>
        </div>
      </div>
      
      <div className="mt-6 flex space-x-3">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {isSaving ? 'Enregistrement...' : 'Enregistrer'}
        </button>
        
        <button
          onClick={handleNext}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Suivant
        </button>
      </div>
    </div>
  );
};

export default ExampleStep; 