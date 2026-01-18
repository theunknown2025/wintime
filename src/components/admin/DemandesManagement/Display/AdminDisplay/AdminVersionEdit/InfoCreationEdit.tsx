import React, { useState } from 'react';
import { Button } from '../../../../../ui/button';
import { supabase } from '../../../../../../utils/supabaseClient';

interface InfoCreationEditProps {
  demandeId: string;
  currentCity: string;
  currentTimeframe: string;
  onSave: () => void;
  onCancel: () => void;
  adminUserId?: string;
  adminUserName?: string;
}

const InfoCreationEdit: React.FC<InfoCreationEditProps> = ({
  demandeId,
  currentCity,
  currentTimeframe,
  onSave,
  onCancel,
  adminUserId,
  adminUserName
}) => {
  const [city, setCity] = useState(currentCity);
  const [timeframe, setTimeframe] = useState(currentTimeframe);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasChanges = () => {
    return city !== currentCity ||
           timeframe !== currentTimeframe;
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      // Get the current admin user or use a default admin UUID
      let finalAdminUserId: string | null = adminUserId || null;
      
      if (!finalAdminUserId) {
        // Get the first admin user from the database
        const { data: adminUser, error: adminError } = await supabase
          .from('users')
          .select('id')
          .eq('role', 'admin')
          .limit(1)
          .single();
        
        if (adminError || !adminUser) {
          console.warn('No admin user found, setting edited_by to null');
          finalAdminUserId = null;
        } else {
          finalAdminUserId = adminUser.id;
        }
      }

      // First, get the original demande row
      const { data: originalDemande, error: fetchError } = await supabase
        .from('demandes')
        .select('*')
        .eq('id', demandeId)
        .single();

      if (fetchError) {
        throw fetchError;
      }

      if (!originalDemande) {
        throw new Error('Demande originale introuvable');
      }

      // Create a new row with the same data but updated information création fields
      const { error: insertError } = await supabase
        .from('demandes')
        .insert({
          ...originalDemande,
          id: undefined, // Let the database generate a new UUID
          city: city,
          timeframe: timeframe,
          edited_by: finalAdminUserId,
          updated_at: new Date().toISOString()
        });

      if (insertError) {
        throw insertError;
      }

      console.log('Information création updated successfully');
      onSave();
    } catch (error: any) {
      console.error('Error saving information création:', error);
      setError(error.message || 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  if (!hasChanges()) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ville
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Casablanca">Casablanca</option>
              <option value="Rabat">Rabat</option>
              <option value="Marrakesh">Marrakesh</option>
              <option value="Tanger">Tanger</option>
              <option value="Fès">Fès</option>
              <option value="Dakhla">Dakhla</option>
              <option value="Agadir">Agadir</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Délai
            </label>
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Dès que possible">Dès que possible</option>
              <option value="Dans le mois">Dans le mois</option>
              <option value="Dans l'année">Dans l'année</option>
            </select>
          </div>
        </div>

        <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
          <p className="text-sm text-yellow-800">
            ⚠️ Aucune modification détectée. Modifiez au moins un champ pour pouvoir sauvegarder.
          </p>
        </div>

        <div className="flex justify-end space-x-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="px-4 py-2"
          >
            Annuler
          </Button>
          <Button
            type="button"
            disabled
            className="px-4 py-2 bg-gray-300 text-gray-500 cursor-not-allowed"
          >
            Sauvegarder
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 p-3 rounded-lg border border-red-200">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Ville
          </label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Casablanca">Casablanca</option>
            <option value="Rabat">Rabat</option>
            <option value="Marrakesh">Marrakesh</option>
            <option value="Tanger">Tanger</option>
            <option value="Fès">Fès</option>
            <option value="Dakhla">Dakhla</option>
            <option value="Agadir">Agadir</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Délai
          </label>
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Dès que possible">Dès que possible</option>
            <option value="Dans le mois">Dans le mois</option>
            <option value="Dans l'année">Dans l'année</option>
          </select>
        </div>
      </div>

      <div className="flex justify-end space-x-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2"
        >
          Annuler
        </Button>
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700"
        >
          {saving ? 'Sauvegarde...' : 'Sauvegarder'}
        </Button>
      </div>
    </div>
  );
};

export default InfoCreationEdit; 