import React, { useState } from 'react';
import { Save, X } from 'lucide-react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';

interface InformationGeneralesEditProps {
  demande: {
    id: string;
    users?: {
      id?: string;
      first_name: string;
      last_name: string;
      email: string;
      phone: string;
    };
  };
  onSave: () => void;
  onCancel: () => void;
}

const InformationGeneralesEdit: React.FC<InformationGeneralesEditProps> = ({
  demande,
  onSave,
  onCancel
}) => {
  const [formData, setFormData] = useState({
    first_name: demande.users?.first_name || '',
    last_name: demande.users?.last_name || '',
    email: demande.users?.email || '',
    phone: demande.users?.phone || ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      // Get the user_id from the demande
      const { data: demandeData, error: demandeError } = await supabase
        .from('demandes')
        .select('user_id')
        .eq('id', demande.id)
        .single();

      if (demandeError) {
        throw demandeError;
      }

      // Update the user information
      const { error: updateError } = await supabase
        .from('users')
        .update({
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          phone: formData.phone,
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeData.user_id);

      if (updateError) {
        throw updateError;
      }

      onSave();
    } catch (err) {
      console.error('Error updating user information:', err);
      setError('Erreur lors de la sauvegarde des informations');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border-b pb-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold flex items-center">
          <span className="bg-gray-100 text-gray-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">👤</span>
          Informations Client (Édition)
        </h2>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={saving}
            className="flex items-center gap-1"
          >
            <X className="h-4 w-4" />
            Annuler
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Enregistrement...' : 'Enregistrer'}
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Prénom
          </label>
          <input
            type="text"
            value={formData.first_name}
            onChange={(e) => handleInputChange('first_name', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Prénom"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Nom
          </label>
          <input
            type="text"
            value={formData.last_name}
            onChange={(e) => handleInputChange('last_name', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Nom"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange('email', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Email"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Téléphone
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => handleInputChange('phone', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Téléphone"
          />
        </div>
      </div>
    </div>
  );
};

export default InformationGeneralesEdit; 