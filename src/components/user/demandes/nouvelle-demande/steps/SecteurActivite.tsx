import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Save, Check, ShoppingCart, Globe, Utensils, Briefcase, Laptop, Truck, Store, Building2, HelpCircle, X } from 'lucide-react';
import { supabase } from '../../../../../utils/supabaseClient';
import { User } from '../../../../../utils/userService';
import { updateDemandeProgress } from '../../../../../services/demandeService';

interface SecteurActiviteProps {
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onComplete: () => void;
  onCancel: () => void;
  user: User;
  demandeId: string;
}

const sectors = [
  { id: 'e-commerce', name: 'E-commerce', icon: <ShoppingCart className="h-8 w-8" /> },
  { id: 'import-export', name: 'Import & Export', icon: <Globe className="h-8 w-8" /> },
  { id: 'alimentation-restauration', name: 'Alimentation & Restauration', icon: <Utensils className="h-8 w-8" /> },
  { id: 'consultants', name: 'Consultants', icon: <Briefcase className="h-8 w-8" /> },
  { id: 'information-web', name: 'Information & web', icon: <Laptop className="h-8 w-8" /> },
  { id: 'automobile-transport', name: 'Automobile & Transport', icon: <Truck className="h-8 w-8" /> },
  { id: 'commerce', name: 'Commerce', icon: <Store className="h-8 w-8" /> },
  { id: 'services-entreprises', name: 'Services aux entreprises', icon: <Building2 className="h-8 w-8" /> },
  { id: 'autres', name: 'Autres', icon: <HelpCircle className="h-8 w-8" /> },
];

const SecteurActivite: React.FC<SecteurActiviteProps> = ({ onNext, onPrevious, onSave, onComplete, onCancel, user, demandeId }) => {
  const [selectedSector, setSelectedSector] = useState<string>('');
  const [autreSector, setAutreSector] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [saved, setSaved] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch existing data if available
  useEffect(() => {
    const fetchExistingData = async () => {
      if (!demandeId || demandeId.trim() === '') {
        setError('ID de demande manquant. Veuillez actualiser la page ou retourner à la liste des demandes.');
        return;
      }
      
      try {
        setLoading(true);
        setError(null); // Clear any previous errors
        
        // Fetch secteur activite data directly for the specific demande
        const { data: sectorData, error: sectorError } = await supabase
          .from('secteur_activite')
          .select('*')
          .eq('demande_id', demandeId)
          .single();
          
        if (sectorError && sectorError.code !== 'PGRST116') {
          throw sectorError;
        }
        
        if (sectorData) {
          // Found existing secteur data
          setSelectedSector(sectorData.secteur);
          setAutreSector(sectorData.autre_secteur || '');
          setDescription(sectorData.description || '');
          setSaved(true);
          console.log('Loaded existing secteur data for demande:', demandeId);
        } else {
          // No existing data, reset form to empty state
          setSelectedSector('');
          setAutreSector('');
          setDescription('');
          setSaved(false);
          console.log('No existing secteur data found for demande:', demandeId);
        }
      } catch (error) {
        console.error('Error fetching sector data:', error);
        setError('Une erreur est survenue lors du chargement des données.');
      } finally {
        setLoading(false);
      }
    };
    
    fetchExistingData();
  }, [demandeId]);

  const handleSave = async (andContinue = false) => {
    if (!selectedSector) {
      setError('Veuillez sélectionner un secteur d\'activité.');
      return;
    }
    
    if (selectedSector === 'autres' && !autreSector) {
      setError('Veuillez préciser votre secteur d\'activité.');
      return;
    }
    
    if (!description) {
      setError('Veuillez décrire votre activité.');
      return;
    }
    
    if (!demandeId || demandeId.trim() === '') {
      setError('ID de demande manquant. Veuillez actualiser la page ou retourner à la liste des demandes.');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      // Check if secteur_activite record exists for this demande
      const { data: existingSector, error: existingSectorError } = await supabase
        .from('secteur_activite')
        .select('id')
        .eq('demande_id', demandeId);
        
      if (existingSectorError) throw existingSectorError;
      
      // Update or insert the secteur_activite record
      let sectorData = {
        demande_id: demandeId,
        secteur: selectedSector,
        autre_secteur: selectedSector === 'autres' ? autreSector : null,
        description: description,
        updated_at: new Date().toISOString(),
      };
      
      if (existingSector && existingSector.length > 0) {
        const { error: updateError } = await supabase
          .from('secteur_activite')
          .update(sectorData)
          .eq('demande_id', demandeId);
          
        if (updateError) throw updateError;
        console.log('Updated secteur data for demande:', demandeId);
      } else {
        const { error: insertError } = await supabase
          .from('secteur_activite')
          .insert(sectorData);
          
        if (insertError) throw insertError;
        console.log('Inserted new secteur data for demande:', demandeId);
      }
      
      // Update progress
      await updateDemandeProgress(demandeId, 3, 6);
      
      setSaved(true);
      
      if (andContinue) {
        onNext();
      } else {
        onSave();
      }
    } catch (error) {
      console.error('Error saving sector data:', error);
      setError('Une erreur est survenue lors de l\'enregistrement des données.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">
          Quel sera le secteur d'activité de votre société ?
        </h2>
        
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md mb-4">
            {error}
          </div>
        )}
        
        {saved && !error && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md mb-4">
            Vos informations ont été enregistrées avec succès !
          </div>
        )}
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
          {sectors.map((sector) => (
            <div
              key={sector.id}
              className={`border ${
                selectedSector === sector.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/50'
              } rounded-lg p-4 cursor-pointer transition-all duration-200`}
              onClick={() => setSelectedSector(sector.id)}
            >
              <div className="flex flex-col items-center text-center space-y-2">
                <div
                  className={`rounded-lg p-2 ${
                    selectedSector === sector.id
                      ? 'text-blue-600 bg-white'
                      : 'text-gray-500 bg-gray-50'
                  }`}
                >
                  {sector.icon}
                </div>
                <span className="font-medium">{sector.name}</span>
              </div>
            </div>
          ))}
        </div>
        
        {selectedSector === 'autres' && (
          <div className="mb-6">
            <label htmlFor="autre-secteur" className="block text-sm font-medium text-gray-700 mb-1">
              Précisez votre secteur d'activité
            </label>
            <input
              type="text"
              id="autre-secteur"
              value={autreSector}
              onChange={(e) => setAutreSector(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ex: Agriculture, Éducation, etc."
            />
          </div>
        )}
        
        {selectedSector && (
          <div className="mb-6">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Prière de décrire votre activité
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Décrivez votre activité en quelques phrases..."
            />
          </div>
        )}
      </div>
      
      {/* Navigation Buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            disabled={loading}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Précédent
          </button>
          
          <button
            type="button"
            onClick={() => handleSave(false)}
            className="inline-flex items-center px-4 py-2 border border-blue-300 shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            disabled={loading}
          >
            <Save className="h-4 w-4 mr-2" />
            Enregistrer
          </button>
        </div>
        
        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            disabled={loading}
          >
            <X className="h-4 w-4 mr-2" />
            Annuler Demande
          </button>
          
          <button
            type="button"
            onClick={() => handleSave(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading || !selectedSector || (selectedSector === 'autres' && !autreSector) || !description}
          >
            Suivant
            <ArrowRight className="h-4 w-4 ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SecteurActivite; 