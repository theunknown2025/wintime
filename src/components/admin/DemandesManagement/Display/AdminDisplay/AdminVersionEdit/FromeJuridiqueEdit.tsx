import React, { useState } from 'react';
import { Button } from '../../../../../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../ui/select';
import { Label } from '../../../../../ui/label';
import { Save, X, AlertCircle } from 'lucide-react';
import { supabase } from '../../../../../../utils/supabaseClient';

interface FromeJuridiqueEditProps {
  demandeId: string;
  currentFormeJuridique: string;
  currentStructure: string;
  onSave: () => void;
  onCancel: () => void;
  adminUserId?: string;
  adminUserName?: string;
}

const FromeJuridiqueEdit: React.FC<FromeJuridiqueEditProps> = ({
  demandeId,
  currentFormeJuridique,
  currentStructure,
  onSave,
  onCancel,
  adminUserId,
  adminUserName
}) => {
  const [formeJuridique, setFormeJuridique] = useState(currentFormeJuridique);
  const [structure, setStructure] = useState(currentStructure);
  const [loading, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formeJuridiqueOptions = [
    { value: 'SARL', label: 'SARL - Société à Responsabilité Limitée' },
    { value: 'SAS', label: 'SAS - Société par Actions Simplifiée' }
  ];

  const structureOptions = [
    { value: 'seul', label: 'Seul - Actionnaire/Associé unique' },
    { value: 'multiple', label: 'Plusieurs - Plusieurs actionnaires/associés' }
  ];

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

      // Create a new row with the same data but updated forme_juridique and structure
      const newDemandeData = {
        ...originalDemande,
        id: undefined, // Let the database generate a new UUID
        forme_juridique: formeJuridique,
        structure: structure,
        edited_by: finalAdminUserId,
        updated_at: new Date().toISOString()
      };

      const { error: insertError } = await supabase
        .from('demandes')
        .insert(newDemandeData);

      if (insertError) {
        throw insertError;
      }

      onSave();
    } catch (err) {
      console.error('Error saving forme juridique and structure:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = formeJuridique !== currentFormeJuridique || structure !== currentStructure;

  return (
    <div className="w-full max-w-2xl mx-auto bg-white border border-gray-200 rounded-lg shadow-sm">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="flex items-center text-lg font-semibold">
          <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">✏️</span>
          Modifier la Forme Juridique et Structure
        </h2>
      </div>
      <div className="px-6 py-6 space-y-6">
        {error && (
          <div className="flex items-center p-3 text-red-700 bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="h-4 w-4 mr-2" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Forme Juridique */}
          <div className="space-y-2">
            <Label htmlFor="forme-juridique" className="text-sm font-medium">
              Forme Juridique
            </Label>
            <Select
              value={formeJuridique}
              onValueChange={setFormeJuridique}
              disabled={loading}
            >
              <SelectTrigger id="forme-juridique" className="w-full">
                <SelectValue placeholder="Sélectionner la forme juridique" />
              </SelectTrigger>
              <SelectContent>
                {formeJuridiqueOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Structure */}
          <div className="space-y-2">
            <Label htmlFor="structure" className="text-sm font-medium">
              Structure
            </Label>
            <Select
              value={structure}
              onValueChange={setStructure}
              disabled={loading}
            >
              <SelectTrigger id="structure" className="w-full">
                <SelectValue placeholder="Sélectionner la structure" />
              </SelectTrigger>
              <SelectContent>
                {structureOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>



        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Annuler
          </Button>
          <Button
            onClick={handleSave}
            disabled={loading || !hasChanges}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            {loading ? 'Sauvegarde...' : 'Sauvegarder'}
          </Button>
        </div>

                 {!hasChanges && (
           <div className="text-center text-sm text-gray-500">
             Aucune modification détectée
           </div>
         )}
       </div>
     </div>
   );
};

export default FromeJuridiqueEdit; 