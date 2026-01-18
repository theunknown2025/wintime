import React, { useState, useEffect } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../../../components/ui/accordion';
import { Input } from '../../../../../components/ui/input';
import { Label } from '../../../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../components/ui/select';
import { RadioGroup, RadioGroupItem } from '../../../../../components/ui/radio-group';
import { FileUpload } from '../../../../../components/shared/FileUpload';
import { Button } from '../../../../../components/ui/button';
import { ArrowLeft, ArrowRight, Save, X, Upload, Building, Check, User as UserIcon, Flag, Calendar, MapPin, CreditCard, Clock } from 'lucide-react';
import { FileWithPreview } from '../../../../../types/file';
import { toast } from 'sonner';
import { saveSarlauGerance, getSarlauGeranceByDemandeId } from '../../../../../services/sarlauGeranceService';

// Define the data structure for a non-partner manager
interface SarlauGerantNonAssocie {
  nom: string;
  prenom: string;
  nationalite: string;
  dateNaissance: string;
  lieuNaissance: string;
  typeIdentite: 'cin' | 'carte_sejour' | 'passeport';
  numeroIdentite: string;
  dateValidite: string;
  pieceIdentite?: FileWithPreview;
  adressePostale: string;
  justificatifDomicile?: FileWithPreview;
}

// Create an empty template for a new non-partner manager
const emptyGerant: SarlauGerantNonAssocie = {
  nom: '',
  prenom: '',
  nationalite: '',
  dateNaissance: '',
  lieuNaissance: '',
  typeIdentite: 'cin',
  numeroIdentite: '',
  dateValidite: '',
  adressePostale: ''
};

// Define props for the component
interface SarlauStepSixProps {
  onNext?: () => void;
  onPrevious?: () => void;
  onSave?: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
  demandeId: string;
  onDataChange: (data: any) => void;
  formData?: {
    formeJuridique?: string;
    structure?: string;
  };
  userIsGerant?: boolean;
}

const SarlauStepSix: React.FC<SarlauStepSixProps> = ({
  onNext,
  onPrevious,
  onSave,
  onComplete,
  onCancel,
  demandeId,
  onDataChange,
  formData,
  userIsGerant = true
}) => {
  // State for whether there are non-partner managers
  const [hasGerantsNonAssocies, setHasGerantsNonAssocies] = useState<string>('');
  
  // State for the number of non-partner managers
  const [nombreGerants, setNombreGerants] = useState<number>(1);
  
  // State to store data for all non-partner managers
  const [gerants, setGerants] = useState<SarlauGerantNonAssocie[]>([]);
  
  // State for the type of management (conjointe or disjointe)
  const [typeGerance, setTypeGerance] = useState<string>('');
  
  // Loading state for asynchronous operations
  const [loading, setLoading] = useState<boolean>(false);
  
  // Success message state
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Error message state
  const [error, setError] = useState<string | null>(null);

  // Check if we're in a SARLAU
  const isSarlau = formData?.formeJuridique?.toLowerCase() === 'sarl' && 
                   formData?.structure?.toLowerCase() === 'seul';

  // Count total number of managers (1 if associate is a manager + number of non-associate managers)
  const totalManagers = (userIsGerant ? 1 : 0) + (hasGerantsNonAssocies === 'oui' ? nombreGerants : 0);
  
  // Should show the type de gérance section when:
  // 1. Form is SARLAU AND
  // 2. There are at least 2 managers in total (including associate if they're a manager)
  const shouldShowTypeGerance = isSarlau && 
                               hasGerantsNonAssocies === 'oui' && 
                               totalManagers >= 2;

  // Loading state
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  
  // Load saved data when component mounts
  useEffect(() => {
    const loadSavedData = async () => {
      if (!demandeId) return;
      
      setIsLoadingData(true);
      try {
        const { data, error } = await getSarlauGeranceByDemandeId(demandeId);
        
        if (error) {
          console.error("Error loading saved data:", error);
          return;
        }
        
        if (data) {
          // Set hasGerantsNonAssocies
          setHasGerantsNonAssocies(data.has_gerants_non_associes ? 'oui' : 'non');
          
          // Set number of gerants
          setNombreGerants(data.nombre_gerants || 1);
          
          // Set gerants data
          if (data.gerants && data.gerants.length > 0) {
            setGerants(data.gerants.map(g => ({
              nom: g.nom || '',
              prenom: g.prenom || '',
              nationalite: g.nationalite || '',
              dateNaissance: g.dateNaissance || '',
              lieuNaissance: g.lieuNaissance || '',
              typeIdentite: g.typeIdentite || 'cin',
              numeroIdentite: g.numeroIdentite || '',
              dateValidite: g.dateValidite || '',
              adressePostale: g.adressePostale || '',
              pieceIdentite: g.pieceIdentite,
              justificatifDomicile: g.justificatifDomicile
            })));
          }
          
          // Set type of management if applicable
          if (data.type_gerance) {
            setTypeGerance(data.type_gerance);
          }
        }
      } catch (err) {
        console.error("Error fetching saved data:", err);
      } finally {
        setIsLoadingData(false);
      }
    };
    
    loadSavedData();
  }, [demandeId]);

  // Update the number of gerants when the input changes
  useEffect(() => {
    if (hasGerantsNonAssocies === 'oui') {
      // Initialize or update the gerants array based on the new number
      setGerants(prevGerants => {
        // Create a new array with the desired length
        const newGerants = [...prevGerants];
        
        // If we need more gerants, add them
        if (nombreGerants > prevGerants.length) {
          for (let i = prevGerants.length; i < nombreGerants; i++) {
            newGerants.push({...emptyGerant});
          }
        }
        // If we need fewer gerants, remove the extras
        else if (nombreGerants < prevGerants.length) {
          newGerants.splice(nombreGerants);
        }
        
        return newGerants;
      });
    } else {
      // Reset gerants if "Non" is selected
      setGerants([]);
    }
  }, [nombreGerants, hasGerantsNonAssocies]);

  // Update parent component when data changes
  useEffect(() => {
    // Calculate total managers again to ensure it's up to date
    const currentTotalManagers = (userIsGerant ? 1 : 0) + (hasGerantsNonAssocies === 'oui' ? nombreGerants : 0);
    
    // Only allow typeGerance if we have 2+ managers
    const currentTypeGerance = currentTotalManagers >= 2 ? typeGerance : '';
    
    onDataChange({
      hasGerantsNonAssocies,
      nombreGerants: hasGerantsNonAssocies === 'oui' ? nombreGerants : 0,
      gerantsNonAssocies: gerants,
      typeGerance: currentTypeGerance
    });
    
    // If we don't have 2+ managers, reset typeGerance
    if (currentTotalManagers < 2 && typeGerance) {
      setTypeGerance('');
    }
    
    console.log("Total managers:", currentTotalManagers, "- Should show type gérance:", currentTotalManagers >= 2);
    
  }, [hasGerantsNonAssocies, nombreGerants, gerants, typeGerance, userIsGerant]);

  // Handle change for the yes/no radio buttons
  const handleHasGerantsChange = (value: string) => {
    setHasGerantsNonAssocies(value);
    
    // Initialize with one gerant if "Oui" is selected
    if (value === 'oui' && gerants.length === 0) {
      setNombreGerants(1);
      setGerants([{...emptyGerant}]);
    }
    
    // Don't call onDataChange here as the useEffect above will handle it
  };

  // Handle change for the number of gerants input
  const handleNombreGerantsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value > 0) {
      setNombreGerants(value);
    } else {
      setNombreGerants(1);
    }
    // Don't call onDataChange here as the useEffect above will handle it
  };

  // Handle change for the type of management
  const handleTypeGeranceChange = (value: string) => {
    setTypeGerance(value);
    // Don't call onDataChange here as the useEffect above will handle it
  };

  // Handle input changes for a specific gerant
  const handleGerantInputChange = (index: number, field: keyof SarlauGerantNonAssocie, value: string) => {
    setGerants(prevGerants => {
      const updatedGerants = [...prevGerants];
      updatedGerants[index] = {
        ...updatedGerants[index],
        [field]: value
      };
      return updatedGerants;
    });
    
    // Update parent component with new data
    onDataChange({
      hasGerantsNonAssocies,
      nombreGerants,
      gerantsNonAssocies: gerants,
      typeGerance
    });
  };

  // Handle file uploads for a specific gerant
  const handleFileChange = (index: number, fieldName: 'pieceIdentite' | 'justificatifDomicile', file: FileWithPreview) => {
    setGerants(prevGerants => {
      const updatedGerants = [...prevGerants];
      updatedGerants[index] = {
        ...updatedGerants[index],
        [fieldName]: file
      };
      return updatedGerants;
    });
    
    // Update parent component with new data
    onDataChange({
      hasGerantsNonAssocies,
      nombreGerants,
      gerantsNonAssocies: gerants,
      typeGerance
    });
  };

  // Save the current state
  const handleSave = async () => {
    setLoading(true);
    try {
      if (!demandeId) {
        toast.error("Erreur: ID de demande manquant. Impossible de sauvegarder les données.");
        setError("ID de demande manquant");
        return;
      }

      // Prepare the form data to save
      const formDataToSave = {
        hasGerantsNonAssocies,
        nombreGerants: hasGerantsNonAssocies === 'oui' ? nombreGerants : 0,
        gerantsNonAssocies: gerants,
        typeGerance: totalManagers >= 2 ? typeGerance : undefined
      };

      console.log('Saving SARLAU form data:', formDataToSave);

      // Save to Supabase using our service
      const { data, error: saveError } = await saveSarlauGerance(
        formDataToSave,
        demandeId,
        'current-user' // Ideally, pass the actual user ID here
      );
      
      if (saveError) {
        console.error('Save error:', saveError);
        throw saveError;
      }
      
      // Set success state and show toast notification
      setSaveSuccess(true);
      
      // Explicitly call toast to show success message
      toast.success("Etape 6 SARLAU bien enregistré", {
        duration: 3000,
        position: 'top-center'
      });
      
      console.log('Save successful, toast notification sent');
      
      // Call parent onSave callback if provided
      if (onSave) onSave();
    } catch (err) {
      console.error("Error saving SARLAU gerants non associes:", err);
      setError("Une erreur s'est produite lors de l'enregistrement des données.");
      toast.error("Erreur lors de l'enregistrement des données.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Gérants Non Associés (SARLAU)</h2>
        
        <div className="mb-6">
          <Label className="text-base font-medium mb-2 block">Y a t-il des gérants non associés ?</Label>
          <RadioGroup
            value={hasGerantsNonAssocies}
            onValueChange={handleHasGerantsChange}
            className="flex space-x-4 mt-2"
          >
            <div className="flex items-center space-x-2">
              <div className={`border rounded-md p-4 w-32 flex items-center justify-center cursor-pointer transition-colors ${hasGerantsNonAssocies === 'oui' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                <RadioGroupItem value="oui" id="gerant-oui" className="sr-only" />
                <Label htmlFor="gerant-oui" className="cursor-pointer font-medium">Oui</Label>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className={`border rounded-md p-4 w-32 flex items-center justify-center cursor-pointer transition-colors ${hasGerantsNonAssocies === 'non' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                <RadioGroupItem value="non" id="gerant-non" className="sr-only" />
                <Label htmlFor="gerant-non" className="cursor-pointer font-medium">Non</Label>
              </div>
            </div>
          </RadioGroup>
        </div>
        
        {hasGerantsNonAssocies === 'oui' && (
          <div className="space-y-6">
            <div className="mb-4">
              <Label htmlFor="nombre-gerants" className="text-base font-medium mb-2 block">
                Prière d'indiquer le nombre des gérants non associés
              </Label>
              <Input
                id="nombre-gerants"
                type="number"
                min="1"
                value={nombreGerants}
                onChange={handleNombreGerantsChange}
                className="max-w-xs"
              />
            </div>
            
            {gerants.map((gerant, index) => (
              <Accordion 
                type="single" 
                collapsible 
                className="mb-4" 
                key={`gerant-${index}`}
              >
                <AccordionItem value={`gerant-item-${index}`}>
                  <AccordionTrigger className="bg-gray-50 p-4 rounded-t-lg">
                    {gerant.nom 
                      ? gerant.nom 
                      : `Gérant Non Associé ${index + 1}`
                    }
                  </AccordionTrigger>
                  <AccordionContent className="p-4 border border-gray-200 rounded-b-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Nom */}
                      <div>
                        <Label htmlFor={`nom-${index}`} className="text-sm font-medium mb-1 block">
                          Nom
                        </Label>
                        <Input
                          id={`nom-${index}`}
                          value={gerant.nom}
                          onChange={(e) => handleGerantInputChange(index, 'nom', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Prénom */}
                      <div>
                        <Label htmlFor={`prenom-${index}`} className="text-sm font-medium mb-1 block">
                          Prénom
                        </Label>
                        <Input
                          id={`prenom-${index}`}
                          value={gerant.prenom}
                          onChange={(e) => handleGerantInputChange(index, 'prenom', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Nationalité */}
                      <div>
                        <Label htmlFor={`nationalite-${index}`} className="text-sm font-medium mb-1 block">
                          Nationalité
                        </Label>
                        <Input
                          id={`nationalite-${index}`}
                          value={gerant.nationalite}
                          onChange={(e) => handleGerantInputChange(index, 'nationalite', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Date de naissance */}
                      <div>
                        <Label htmlFor={`date-naissance-${index}`} className="text-sm font-medium mb-1 block">
                          Date de naissance
                        </Label>
                        <Input
                          id={`date-naissance-${index}`}
                          type="date"
                          value={gerant.dateNaissance}
                          onChange={(e) => handleGerantInputChange(index, 'dateNaissance', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Lieu de naissance */}
                      <div>
                        <Label htmlFor={`lieu-naissance-${index}`} className="text-sm font-medium mb-1 block">
                          Lieu de naissance
                        </Label>
                        <Input
                          id={`lieu-naissance-${index}`}
                          value={gerant.lieuNaissance}
                          onChange={(e) => handleGerantInputChange(index, 'lieuNaissance', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Type pièce d'identité */}
                      <div>
                        <Label htmlFor={`type-identite-${index}`} className="text-sm font-medium mb-1 block">
                          Type pièce d'identité
                        </Label>
                        <Select
                          value={gerant.typeIdentite}
                          onValueChange={(value) => handleGerantInputChange(index, 'typeIdentite', value as any)}
                        >
                          <SelectTrigger id={`type-identite-${index}`} className="w-full">
                            <SelectValue placeholder="Sélectionner le type de pièce d'identité" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cin">CIN</SelectItem>
                            <SelectItem value="carte_sejour">Carte Séjour</SelectItem>
                            <SelectItem value="passeport">Passeport</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      {/* Numéro de la pièce d'identité */}
                      <div>
                        <Label htmlFor={`numero-identite-${index}`} className="text-sm font-medium mb-1 block">
                          Numéro de la pièce d'identité
                        </Label>
                        <Input
                          id={`numero-identite-${index}`}
                          value={gerant.numeroIdentite}
                          onChange={(e) => handleGerantInputChange(index, 'numeroIdentite', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Date de fin de validité */}
                      <div>
                        <Label htmlFor={`date-validite-${index}`} className="text-sm font-medium mb-1 block">
                          Date de fin de validité de la pièce d'identité
                        </Label>
                        <Input
                          id={`date-validite-${index}`}
                          type="date"
                          value={gerant.dateValidite}
                          onChange={(e) => handleGerantInputChange(index, 'dateValidite', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Upload Pièce d'identité */}
                      <div className="md:col-span-2">
                        <Label className="text-sm font-medium mb-1 block">
                          Upload Pièce d'identité
                        </Label>
                        <FileUpload
                          onFileSelect={(file) => handleFileChange(index, 'pieceIdentite', file)}
                          existingFile={gerant.pieceIdentite}
                        />
                      </div>
                      
                      {/* Adresse Postale */}
                      <div className="md:col-span-2">
                        <Label htmlFor={`adresse-postale-${index}`} className="text-sm font-medium mb-1 block">
                          Adresse Postale
                        </Label>
                        <Input
                          id={`adresse-postale-${index}`}
                          value={gerant.adressePostale}
                          onChange={(e) => handleGerantInputChange(index, 'adressePostale', e.target.value)}
                          className="w-full"
                        />
                      </div>
                      
                      {/* Upload Justificatif de domicile */}
                      <div className="md:col-span-2">
                        <Label className="text-sm font-medium mb-1 block">
                          Upload Justificatif de domicile
                        </Label>
                        <FileUpload
                          onFileSelect={(file) => handleFileChange(index, 'justificatifDomicile', file)}
                          existingFile={gerant.justificatifDomicile}
                        />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ))}
          </div>
        )}
      </div>
      
      {/* Type de Gérance Section - only shown when all specific conditions are met */}
      {shouldShowTypeGerance && (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Type de Gérance</h2>
          
          <div className="mb-6">
            <Label className="text-base font-medium mb-4 block">
              Pour quel type de gérance optez-vous ? (uniquement dans le cas où vous êtes plus qu'un gérant)
            </Label>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              {/* Conjointe option */}
              <div 
                className={`border rounded-lg p-5 cursor-pointer transition-all hover:border-blue-300 hover:bg-blue-50/50 ${typeGerance === 'conjointe' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                onClick={() => handleTypeGeranceChange('conjointe')}
              >
                <div className="flex items-center">
                  <div className={`w-5 h-5 rounded-full border ${typeGerance === 'conjointe' ? 'border-blue-500 bg-blue-500' : 'border-gray-300'} mr-3 flex-shrink-0`}>
                    {typeGerance === 'conjointe' && (
                      <div className="w-3 h-3 rounded-full bg-white m-auto"></div>
                    )}
                  </div>
                  <span className="text-lg font-medium">Conjointe</span>
                </div>
                <div className="mt-4 pl-8">
                  <h4 className="font-medium mb-1 text-gray-700">À savoir :</h4>
                  <p className="text-sm text-gray-600">
                    Seul l'accord des co-gérants peut engager la société vis-à-vis des tiers.
                  </p>
                </div>
              </div>
              
              {/* Disjointe option */}
              <div 
                className={`border rounded-lg p-5 cursor-pointer transition-all hover:border-blue-300 hover:bg-blue-50/50 ${typeGerance === 'disjointe' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}
                onClick={() => handleTypeGeranceChange('disjointe')}
              >
                <div className="flex items-center">
                  <div className={`w-5 h-5 rounded-full border ${typeGerance === 'disjointe' ? 'border-blue-500 bg-blue-500' : 'border-gray-300'} mr-3 flex-shrink-0`}>
                    {typeGerance === 'disjointe' && (
                      <div className="w-3 h-3 rounded-full bg-white m-auto"></div>
                    )}
                  </div>
                  <span className="text-lg font-medium">Disjointe</span>
                </div>
                <div className="mt-4 pl-8">
                  <h4 className="font-medium mb-1 text-gray-700">À savoir :</h4>
                  <p className="text-sm text-gray-600">
                    Chaque co-gérant peut engager seul la société vis-à-vis des tiers, sans nécessiter l'accord des autres.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Action buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
          {onPrevious && (
            <button
              onClick={onPrevious}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              disabled={loading}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Précédent
            </button>
          )}
          
          {onSave && (
            <button
              onClick={handleSave}
              className="inline-flex items-center px-4 py-2 border shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border-blue-300"
              disabled={loading}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
              Enregistrer SARLAU Étape 6
            </button>
          )}
        </div>
        
        <div className="flex space-x-3">
          {onCancel && (
            <button
              onClick={onCancel}
              className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              disabled={loading}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Annuler Demande
            </button>
          )}
          
          {onNext && (
            <button
              onClick={onNext}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              disabled={loading || (shouldShowTypeGerance && !typeGerance)}
            >
              Suivant
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SarlauStepSix; 