import React, { useState, useEffect } from 'react';
import { Button } from '../../../../../ui/button';
import { Label } from '../../../../../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../ui/select';
import { Save, X, AlertCircle, ShoppingCart, Globe, Utensils, Briefcase, Laptop, Truck, Store, Building2, HelpCircle } from 'lucide-react';
import { supabase } from '../../../../../../utils/supabaseClient';

interface SecteurActiviteEditProps {
  demandeId: string;
  onSave: () => void;
  onCancel: () => void;
  adminUserId?: string;
  adminUserName?: string;
}

const sectors = [
  { id: 'e-commerce', name: 'E-commerce', icon: ShoppingCart },
  { id: 'import-export', name: 'Import & Export', icon: Globe },
  { id: 'alimentation-restauration', name: 'Alimentation & Restauration', icon: Utensils },
  { id: 'consultants', name: 'Consultants', icon: Briefcase },
  { id: 'information-web', name: 'Information & web', icon: Laptop },
  { id: 'automobile-transport', name: 'Automobile & Transport', icon: Truck },
  { id: 'commerce', name: 'Commerce', icon: Store },
  { id: 'services-entreprises', name: 'Services aux entreprises', icon: Building2 },
  { id: 'autres', name: 'Autres', icon: HelpCircle },
];

const SecteurActiviteEdit: React.FC<SecteurActiviteEditProps> = ({
  demandeId,
  onSave,
  onCancel,
  adminUserId,
  adminUserName
}) => {
  const [selectedSector, setSelectedSector] = useState<string>('');
  const [autreSector, setAutreSector] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [originalData, setOriginalData] = useState<{
    secteur: string;
    autre_secteur: string;
    description: string;
  } | null>(null);

  useEffect(() => {
    const fetchExistingData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const { data: sectorData, error: sectorError } = await supabase
          .from('secteur_activite')
          .select('*')
          .eq('demande_id', demandeId)
          .single();
          
        if (sectorError && sectorError.code !== 'PGRST116') {
          throw sectorError;
        }
        
        if (sectorData) {
          setSelectedSector(sectorData.secteur || '');
          setAutreSector(sectorData.autre_secteur || '');
          setDescription(sectorData.description || '');
          setOriginalData({
            secteur: sectorData.secteur || '',
            autre_secteur: sectorData.autre_secteur || '',
            description: sectorData.description || ''
          });
        } else {
          setOriginalData({
            secteur: '',
            autre_secteur: '',
            description: ''
          });
        }
      } catch (err) {
        console.error('Error fetching sector data:', err);
        setError('Une erreur est survenue lors du chargement des données.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchExistingData();
  }, [demandeId]);

  const hasChanges = () => {
    if (!originalData) return false;
    return selectedSector !== originalData.secteur ||
           autreSector !== originalData.autre_secteur ||
           description !== originalData.description;
  };

  const handleSave = async () => {
    if (!selectedSector) {
      setError('Veuillez sélectionner un secteur d\'activité.');
      return;
    }
    
    if (selectedSector === 'autres' && !autreSector) {
      setError('Veuillez préciser votre secteur d\'activité.');
      return;
    }
    
    if (!description) {
      setError('Veuillez décrire l\'activité.');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      let finalAdminUserId: string | null = adminUserId || null;
      
      if (!finalAdminUserId) {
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

      // Always create a new row when admin makes changes to preserve edit history
      const sectorData = {
        demande_id: demandeId,
        secteur: selectedSector,
        autre_secteur: selectedSector === 'autres' ? autreSector : null,
        description: description,
        edited_by: finalAdminUserId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      
      // Insert new row to track admin changes
      const { error: insertError } = await supabase
        .from('secteur_activite')
        .insert(sectorData);
        
      if (insertError) throw insertError;

      onSave();
    } catch (err) {
      console.error('Error saving sector data:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-4xl mx-auto bg-white border border-gray-200 rounded-lg shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="flex items-center text-lg font-semibold">
            <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">🏢</span>
            Modifier le Secteur d'Activité
          </h2>
        </div>
        <div className="px-6 py-6 flex justify-center items-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-600">Chargement...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto bg-white border border-gray-200 rounded-lg shadow-sm">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="flex items-center text-lg font-semibold">
          <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">🏢</span>
          Modifier le Secteur d'Activité
        </h2>
      </div>
      
      <div className="px-6 py-6 space-y-6">
        {error && (
          <div className="flex items-center p-3 text-red-700 bg-red-50 border border-red-200 rounded-md">
            <AlertCircle className="h-4 w-4 mr-2" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="secteur" className="text-sm font-medium">
            Secteur d'activité
          </Label>
          <Select
            value={selectedSector}
            onValueChange={setSelectedSector}
            disabled={saving}
          >
            <SelectTrigger id="secteur" className="w-full">
              <SelectValue placeholder="Sélectionner le secteur d'activité" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              {sectors.map((sector) => {
                const IconComponent = sector.icon;
                return (
                  <SelectItem key={sector.id} value={sector.id}>
                    <div className="flex items-center space-x-2">
                      <IconComponent className="h-4 w-4 text-gray-600" />
                      <span>{sector.name}</span>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {selectedSector === 'autres' && (
          <div className="space-y-2">
            <Label htmlFor="autre-secteur" className="text-sm font-medium">
              Précisez le secteur d'activité
            </Label>
            <input
              type="text"
              id="autre-secteur"
              value={autreSector}
              onChange={(e) => setAutreSector(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ex: Agriculture, Éducation, etc."
              disabled={saving}
            />
          </div>
        )}

        {selectedSector && (
          <div className="space-y-2">
            <Label htmlFor="description" className="text-sm font-medium">
              Description de l'activité
            </Label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Décrivez l'activité en quelques phrases..."
              disabled={saving}
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={saving}
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Annuler
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !hasChanges() || !selectedSector || (selectedSector === 'autres' && !autreSector) || !description}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Sauvegarde...' : 'Sauvegarder'}
          </Button>
        </div>

        {!hasChanges() && !saving && (
          <div className="text-center text-sm text-gray-500">
            Aucune modification détectée
          </div>
        )}
      </div>
    </div>
  );
};

export default SecteurActiviteEdit; 