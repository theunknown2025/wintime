import React, { useState, useEffect } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../../../components/ui/accordion';
import { Input } from '../../../../../components/ui/input';
import { Label } from '../../../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../components/ui/select';
import { RadioGroup, RadioGroupItem } from '../../../../../components/ui/radio-group';
import { Switch } from '../../../../../components/ui/switch';
import { FileUpload } from '../../../../../components/shared/FileUpload';
import { Button } from '../../../../../components/ui/button';
import { ArrowLeft, ArrowRight, Save, X, Upload, Building, Check, User as UserIcon, Flag, Calendar, MapPin, CreditCard, Clock } from 'lucide-react';
import { FileWithPreview } from '../../../../../types/file';
import { toast } from 'sonner';
import { saveSasGerance, getSasGeranceByDemandeId } from '../../../../../services/sasGeranceService';

// Define the data structure for a non-shareholder individual (Personne Physique)
interface PersonnePhysique {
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
  justificatifAdresse?: FileWithPreview;
  role: 'president' | 'directeur_generale' | 'ne_fait_pas_partie' | 'autres';
}

// Define the data structure for a non-shareholder company (Personne Morale)
interface PersonneMorale {
  nomSociete: string;
  activiteSociete: string;
  nombreParts: string;
  extraitRegistre?: FileWithPreview;
  statutSocieteMere?: FileWithPreview;
  estPresident: boolean;
  representantLegal: {
    nomPrenom: string;
    typeIdentite: 'cin' | 'carte_sejour' | 'passeport';
    numeroIdentite: string;
    adressePostale: string;
  };
}

// Create empty templates for new entries
const emptyPersonnePhysique: PersonnePhysique = {
  nom: '',
  prenom: '',
  nationalite: '',
  dateNaissance: '',
  lieuNaissance: '',
  typeIdentite: 'cin',
  numeroIdentite: '',
  dateValidite: '',
  adressePostale: '',
  role: 'ne_fait_pas_partie'
};

const emptyPersonneMorale: PersonneMorale = {
  nomSociete: '',
  activiteSociete: '',
  nombreParts: '',
  estPresident: false,
  representantLegal: {
    nomPrenom: '',
    typeIdentite: 'cin',
    numeroIdentite: '',
    adressePostale: ''
  }
};

// Define the president info tracking interface
interface PresidentInfo {
  type: 'physique' | 'morale';
  index: number;
}

// Define props for the component
interface SasStepSixProps {
  onNext?: () => void;
  onPrevious?: () => void;
  onSave?: () => void;
  onComplete?: () => void;
  onCancel?: () => void;
  demandeId: string;
  onDataChange: (data: any) => void;
  formData?: {
    formeJuridique?: string;
  };
}

const SasStepSix: React.FC<SasStepSixProps> = ({
  onNext,
  onPrevious,
  onSave,
  onComplete,
  onCancel,
  demandeId,
  onDataChange,
  formData
}) => {
  // State for whether there are non-shareholder members
  const [hasMembresNonActionnaires, setHasMembresNonActionnaires] = useState<string>('');
  
  // State for the number of non-shareholder individuals and companies
  const [nombrePersonnesPhysiques, setNombrePersonnesPhysiques] = useState<number>(0);
  const [nombrePersonnesMorales, setNombrePersonnesMorales] = useState<number>(0);
  
  // State to store data for all non-shareholder members
  const [personnesPhysiques, setPersonnesPhysiques] = useState<PersonnePhysique[]>([]);
  const [personnesMorales, setPersonnesMorales] = useState<PersonneMorale[]>([]);
  
  // State to track current president
  const [currentPresident, setCurrentPresident] = useState<PresidentInfo | null>(null);

  // Loading state for asynchronous operations
  const [loading, setLoading] = useState<boolean>(false);
  
  // Success message state
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Error message state
  const [error, setError] = useState<string | null>(null);

  // Loading state
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  
  // Load saved data when component mounts
  useEffect(() => {
    const loadSavedData = async () => {
      if (!demandeId) return;
      
      setIsLoadingData(true);
      try {
        const { data, error } = await getSasGeranceByDemandeId(demandeId);
        
        if (error) {
          console.error("Error loading saved data:", error);
          return;
        }
        
        if (data) {
          // Set whether there are membres non actionnaires
          setHasMembresNonActionnaires(data.has_membres_non_actionnaires ? 'oui' : 'non');
          
          // Set number of personnes
          setNombrePersonnesPhysiques(data.nombre_personnes_physiques || 0);
          setNombrePersonnesMorales(data.nombre_personnes_morales || 0);
          
          // Set personnes physiques data if available
          if (data.personnesPhysiques && data.personnesPhysiques.length > 0) {
            setPersonnesPhysiques(data.personnesPhysiques);
          }
          
          // Set personnes morales data if available
          if (data.personnesMorales && data.personnesMorales.length > 0) {
            setPersonnesMorales(data.personnesMorales);
          }

          // Set current president if there is one
          const presidentPhysique = data.personnesPhysiques?.findIndex(p => p.role === 'president');
          const presidentMorale = data.personnesMorales?.findIndex(p => p.estPresident);
          
          if (presidentPhysique !== undefined && presidentPhysique !== -1) {
            setCurrentPresident({ type: 'physique', index: presidentPhysique });
          } else if (presidentMorale !== undefined && presidentMorale !== -1) {
            setCurrentPresident({ type: 'morale', index: presidentMorale });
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

  // Update the number of personnes physiques when the input changes
  useEffect(() => {
    if (hasMembresNonActionnaires === 'oui') {
      // Initialize or update the personnes physiques array based on the new number
      setPersonnesPhysiques(prevPersonnes => {
        // Create a new array with the desired length
        const newPersonnes = [...prevPersonnes];
        
        // If we need more entries, add them
        if (nombrePersonnesPhysiques > prevPersonnes.length) {
          for (let i = prevPersonnes.length; i < nombrePersonnesPhysiques; i++) {
            newPersonnes.push({...emptyPersonnePhysique});
          }
        }
        // If we need fewer entries, remove the extras
        else if (nombrePersonnesPhysiques < prevPersonnes.length) {
          newPersonnes.splice(nombrePersonnesPhysiques);
        }
        
        return newPersonnes;
      });
    } else {
      // Reset if "Non" is selected
      setPersonnesPhysiques([]);
    }
  }, [nombrePersonnesPhysiques, hasMembresNonActionnaires]);

  // Update the number of personnes morales when the input changes
  useEffect(() => {
    if (hasMembresNonActionnaires === 'oui') {
      // Initialize or update the personnes morales array based on the new number
      setPersonnesMorales(prevPersonnes => {
        // Create a new array with the desired length
        const newPersonnes = [...prevPersonnes];
        
        // If we need more entries, add them
        if (nombrePersonnesMorales > prevPersonnes.length) {
          for (let i = prevPersonnes.length; i < nombrePersonnesMorales; i++) {
            newPersonnes.push({...emptyPersonneMorale});
          }
        }
        // If we need fewer entries, remove the extras
        else if (nombrePersonnesMorales < prevPersonnes.length) {
          newPersonnes.splice(nombrePersonnesMorales);
        }
        
        return newPersonnes;
      });
    } else {
      // Reset if "Non" is selected
      setPersonnesMorales([]);
    }
  }, [nombrePersonnesMorales, hasMembresNonActionnaires]);

  // Update parent component when data changes
  useEffect(() => {
    onDataChange({
      hasMembresNonActionnaires,
      nombrePersonnesPhysiques: hasMembresNonActionnaires === 'oui' ? nombrePersonnesPhysiques : 0,
      nombrePersonnesMorales: hasMembresNonActionnaires === 'oui' ? nombrePersonnesMorales : 0,
      personnesPhysiques,
      personnesMorales
    });
  }, [hasMembresNonActionnaires, nombrePersonnesPhysiques, nombrePersonnesMorales, personnesPhysiques, personnesMorales, onDataChange]);

  // Handle change for the yes/no radio buttons
  const handleHasMembresChange = (value: string) => {
    setHasMembresNonActionnaires(value);
    
    // Initialize with empty arrays if "Oui" is selected
    if (value === 'oui') {
      if (nombrePersonnesPhysiques === 0) {
        setNombrePersonnesPhysiques(0);
      }
      if (nombrePersonnesMorales === 0) {
        setNombrePersonnesMorales(0);
      }
    }
  };

  // Handle change for the number of personnes physiques input
  const handleNombrePersonnesPhysiquesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value >= 0) {
      setNombrePersonnesPhysiques(value);
    } else {
      setNombrePersonnesPhysiques(0);
    }
  };

  // Handle change for the number of personnes morales input
  const handleNombrePersonnesMoralesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value >= 0) {
      setNombrePersonnesMorales(value);
    } else {
      setNombrePersonnesMorales(0);
    }
  };

  // Handle input changes for a specific personne physique
  const handlePersonnePhysiqueInputChange = (index: number, field: keyof PersonnePhysique, value: string) => {
    // Special handling for the role field to manage president role
    if (field === 'role' && value === 'president') {
      handlePresidentChange('physique', index, true);
      return;
    }
    
    setPersonnesPhysiques(prevPersonnes => {
      const updatedPersonnes = [...prevPersonnes];
      updatedPersonnes[index] = {
        ...updatedPersonnes[index],
        [field]: value
      };
      return updatedPersonnes;
    });
  };

  // Handle file upload for a personne physique
  const handlePersonnePhysiqueFileChange = (index: number, fieldName: 'pieceIdentite' | 'justificatifAdresse', file: FileWithPreview) => {
    setPersonnesPhysiques(prevPersonnes => {
      const updatedPersonnes = [...prevPersonnes];
      updatedPersonnes[index] = {
        ...updatedPersonnes[index],
        [fieldName]: file
      };
      return updatedPersonnes;
    });
  };

  // Handle input changes for a specific personne morale
  const handlePersonneMoraleInputChange = (index: number, field: keyof PersonneMorale, value: string | boolean) => {
    setPersonnesMorales(prevPersonnes => {
      const updatedPersonnes = [...prevPersonnes];
      updatedPersonnes[index] = {
        ...updatedPersonnes[index],
        [field]: value
      };
      return updatedPersonnes;
    });
  };

  // Handle input changes for a specific personne morale's représentant légal
  const handleRepresentantLegalInputChange = (index: number, field: keyof PersonneMorale['representantLegal'], value: string) => {
    setPersonnesMorales(prevPersonnes => {
      const updatedPersonnes = [...prevPersonnes];
      updatedPersonnes[index] = {
        ...updatedPersonnes[index],
        representantLegal: {
          ...updatedPersonnes[index].representantLegal,
          [field]: value
        }
      };
      return updatedPersonnes;
    });
  };

  // Handle file uploads for a specific personne morale
  const handlePersonneMoraleFileChange = (index: number, fieldName: 'extraitRegistre' | 'statutSocieteMere', file: FileWithPreview) => {
    setPersonnesMorales(prevPersonnes => {
      const updatedPersonnes = [...prevPersonnes];
      updatedPersonnes[index] = {
        ...updatedPersonnes[index],
        [fieldName]: file
      };
      return updatedPersonnes;
    });
  };

  // Handle personne morale president status
  const handlePersonneMoralePresidentChange = (index: number, isPresident: boolean) => {
    handlePresidentChange('morale', index, isPresident);
  };

  // Centralized function to manage president status across all person types
  const handlePresidentChange = (type: 'physique' | 'morale', index: number, isPresident: boolean) => {
    if (isPresident) {
      // Remove president status from all personnes physiques
      setPersonnesPhysiques(prev => prev.map((p, i) => ({
        ...p,
        role: type === 'physique' && i === index ? 'president' : p.role === 'president' ? 'ne_fait_pas_partie' : p.role
      })));
      
      // Remove president status from all personnes morales
      setPersonnesMorales(prev => prev.map((p, i) => ({
        ...p,
        estPresident: type === 'morale' && i === index
      })));
      
      // Update current president tracking
      setCurrentPresident({ type, index });
    } else if (currentPresident?.type === type && currentPresident.index === index) {
      // If turning off the current president, clear the president status
      setCurrentPresident(null);
      
      if (type === 'physique') {
        setPersonnesPhysiques(prev => {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            role: 'ne_fait_pas_partie'
          };
          return updated;
        });
      } else {
        setPersonnesMorales(prev => {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            estPresident: false
          };
          return updated;
        });
      }
    }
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
        hasMembresNonActionnaires,
        nombrePersonnesPhysiques,
        nombrePersonnesMorales,
        personnesPhysiques,
        personnesMorales
      };

      console.log('Saving form data:', formDataToSave);

      // Save to Supabase using our service
      const { data, error: saveError } = await saveSasGerance(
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
      toast.success("Etape 6 bien enregistré", {
        duration: 3000,
        position: 'top-center'
      });
      
      console.log('Save successful, toast notification sent');
      
      // Call parent onSave callback if provided
      if (onSave) onSave();
    } catch (err) {
      console.error("Error saving membres non actionnaires:", err);
      setError("Une erreur s'est produite lors de l'enregistrement des données.");
      toast.error("Erreur lors de l'enregistrement des données.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Membres de la Direction Non-Actionnaires</h2>
        
        <div className="mb-8">
          <Label className="text-lg font-medium mb-3 block">Y a t-il d'autres membres de la direction non-actionnaire ?</Label>
          <RadioGroup
            value={hasMembresNonActionnaires}
            onValueChange={handleHasMembresChange}
            className="flex space-x-4 mt-2"
          >
            <div className="flex items-center space-x-2">
              <div className={`border rounded-md p-4 w-40 flex items-center justify-center cursor-pointer transition-colors ${hasMembresNonActionnaires === 'oui' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                <RadioGroupItem value="oui" id="membres-oui" className="sr-only" />
                <Label htmlFor="membres-oui" className="cursor-pointer font-medium">Oui</Label>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className={`border rounded-md p-4 w-40 flex items-center justify-center cursor-pointer transition-colors ${hasMembresNonActionnaires === 'non' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                <RadioGroupItem value="non" id="membres-non" className="sr-only" />
                <Label htmlFor="membres-non" className="cursor-pointer font-medium">Non</Label>
              </div>
            </div>
          </RadioGroup>
        </div>
        
        {hasMembresNonActionnaires === 'oui' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 rounded-lg p-6 mb-4">
              <div className="md:col-span-2">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Nombre de membres</h3>
              </div>
              <div className="md:col-span-1">
                <Label htmlFor="nombre-personnes-physiques" className="text-base font-medium mb-2 block">
                  Personne Physique
                </Label>
                <Input
                  id="nombre-personnes-physiques"
                  type="number"
                  min="0"
                  value={nombrePersonnesPhysiques}
                  onChange={handleNombrePersonnesPhysiquesChange}
                  className="max-w-full"
                />
              </div>
              
              <div className="md:col-span-1">
                <Label htmlFor="nombre-personnes-morales" className="text-base font-medium mb-2 block">
                  Personne Morale
                </Label>
                <Input
                  id="nombre-personnes-morales"
                  type="number"
                  min="0"
                  value={nombrePersonnesMorales}
                  onChange={handleNombrePersonnesMoralesChange}
                  className="max-w-full"
                />
              </div>
            </div>
            
            {/* Personnes Physiques Section */}
            {nombrePersonnesPhysiques > 0 && (
              <div className="mt-8 w-full">
                <h3 className="text-xl font-semibold text-gray-900 mb-6 border-b pb-3">Personnes Physiques</h3>
                
                {personnesPhysiques.map((personne, index) => (
                  <Accordion 
                    type="single" 
                    collapsible 
                    className="mb-4 w-full" 
                    key={`personne-physique-${index}`}
                  >
                    <AccordionItem value={`personne-physique-item-${index}`} className="w-full border-none">
                      <AccordionTrigger className={`p-4 rounded-t-lg w-full ${personne.role === 'president' ? 'bg-blue-50 text-blue-700' : 'bg-gray-50'}`}>
                        {personne.nom 
                          ? `${personne.nom} ${personne.prenom}`
                          : `Personne Physique ${index + 1}`
                        }
                        {personne.role === 'president' && ' (Président)'}
                      </AccordionTrigger>
                      <AccordionContent className="p-6 border border-gray-200 rounded-b-lg shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Nom */}
                          <div>
                            <Label htmlFor={`nom-${index}`} className="text-sm font-medium mb-1 block">
                              Nom
                            </Label>
                            <Input
                              id={`nom-${index}`}
                              value={personne.nom}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'nom', e.target.value)}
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
                              value={personne.prenom}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'prenom', e.target.value)}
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
                              value={personne.nationalite}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'nationalite', e.target.value)}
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
                              value={personne.dateNaissance}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'dateNaissance', e.target.value)}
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
                              value={personne.lieuNaissance}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'lieuNaissance', e.target.value)}
                              className="w-full"
                            />
                          </div>
                          
                          {/* Type pièce d'identité */}
                          <div>
                            <Label htmlFor={`type-identite-${index}`} className="text-sm font-medium mb-1 block">
                              Type pièce d'identité
                            </Label>
                            <Select
                              value={personne.typeIdentite}
                              onValueChange={(value) => handlePersonnePhysiqueInputChange(index, 'typeIdentite', value as any)}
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
                              value={personne.numeroIdentite}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'numeroIdentite', e.target.value)}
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
                              value={personne.dateValidite}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'dateValidite', e.target.value)}
                              className="w-full"
                            />
                          </div>
                          
                          {/* Upload Pièce d'identité */}
                          <div className="md:col-span-2">
                            <Label className="text-sm font-medium mb-1 block">
                              Upload Carte d'identité
                            </Label>
                            <FileUpload
                              onFileSelect={(file) => handlePersonnePhysiqueFileChange(index, 'pieceIdentite', file)}
                              existingFile={personne.pieceIdentite}
                            />
                          </div>
                          
                          {/* Adresse Postale */}
                          <div className="md:col-span-2">
                            <Label htmlFor={`adresse-postale-${index}`} className="text-sm font-medium mb-1 block">
                              Adresse Postale
                            </Label>
                            <Input
                              id={`adresse-postale-${index}`}
                              value={personne.adressePostale}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'adressePostale', e.target.value)}
                              className="w-full"
                            />
                          </div>
                          
                          {/* Upload Justificatif d'adresse */}
                          <div className="md:col-span-2">
                            <Label className="text-sm font-medium mb-1 block">
                              Upload Justificatif d'adresse
                            </Label>
                            <FileUpload
                              onFileSelect={(file) => handlePersonnePhysiqueFileChange(index, 'justificatifAdresse', file)}
                              existingFile={personne.justificatifAdresse}
                            />
                          </div>
                          
                          {/* Role */}
                          <div className="md:col-span-2 mt-6">
                            <Label className="text-base font-medium mb-3 block">
                              Etes Vous :
                            </Label>
                            <RadioGroup
                              value={personne.role}
                              onValueChange={(value) => handlePersonnePhysiqueInputChange(index, 'role', value)}
                              className="grid grid-cols-2 gap-4 md:grid-cols-4"
                            >
                              <div className="flex items-center">
                                <div className={`border rounded-md p-3 w-full flex items-center justify-center cursor-pointer transition-colors ${personne.role === 'president' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                                  <RadioGroupItem value="president" id={`president-${index}`} className="sr-only" />
                                  <Label htmlFor={`president-${index}`} className="cursor-pointer text-sm">Président</Label>
                                </div>
                              </div>
                              
                              <div className="flex items-center">
                                <div className={`border rounded-md p-3 w-full flex items-center justify-center cursor-pointer transition-colors ${personne.role === 'directeur_generale' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                                  <RadioGroupItem value="directeur_generale" id={`dg-${index}`} className="sr-only" />
                                  <Label htmlFor={`dg-${index}`} className="cursor-pointer text-sm">Directeur Générale</Label>
                                </div>
                              </div>
                              
                              <div className="flex items-center">
                                <div className={`border rounded-md p-3 w-full flex items-center justify-center cursor-pointer transition-colors ${personne.role === 'ne_fait_pas_partie' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                                  <RadioGroupItem value="ne_fait_pas_partie" id={`ne-fait-pas-partie-${index}`} className="sr-only" />
                                  <Label htmlFor={`ne-fait-pas-partie-${index}`} className="cursor-pointer text-sm">Ne fait pas partie</Label>
                                </div>
                              </div>
                              
                              <div className="flex items-center">
                                <div className={`border rounded-md p-3 w-full flex items-center justify-center cursor-pointer transition-colors ${personne.role === 'autres' ? 'bg-blue-100 border-blue-500' : 'hover:bg-gray-50'}`}>
                                  <RadioGroupItem value="autres" id={`autres-${index}`} className="sr-only" />
                                  <Label htmlFor={`autres-${index}`} className="cursor-pointer text-sm">Autres</Label>
                                </div>
                              </div>
                            </RadioGroup>
                            {personne.role === 'president' && currentPresident && currentPresident.type === 'physique' && currentPresident.index === index && (
                              <div className="mt-2 text-sm text-blue-600">
                                Cette personne est désignée comme Président. Il ne peut y avoir qu'un seul Président parmi toutes les personnes.
                              </div>
                            )}
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                ))}
              </div>
            )}
            
            {/* Personnes Morales Section */}
            {nombrePersonnesMorales > 0 && (
              <div className="mt-8 w-full">
                <h3 className="text-xl font-semibold text-gray-900 mb-6 border-b pb-3">Personnes Morales</h3>
                
                {personnesMorales.map((personne, index) => (
                  <Accordion 
                    type="single" 
                    collapsible 
                    className="mb-4 w-full" 
                    key={`personne-morale-${index}`}
                  >
                    <AccordionItem value={`personne-morale-item-${index}`} className="w-full border-none">
                      <AccordionTrigger className={`p-4 rounded-t-lg w-full ${personne.estPresident ? 'bg-blue-50 text-blue-700' : 'bg-gray-50'}`}>
                        {personne.nomSociete 
                          ? personne.nomSociete
                          : `Personne Morale ${index + 1}`
                        }
                        {personne.estPresident && ' (Président)'}
                      </AccordionTrigger>
                      <AccordionContent className="p-6 border border-gray-200 rounded-b-lg shadow-sm">
                        <div className="space-y-8">
                          {/* Section 1: Information sur la société */}
                          <div>
                            <h4 className="text-lg font-medium mb-5 border-b pb-2 text-gray-800">Information sur la société</h4>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Nom de la société */}
                              <div>
                                <Label htmlFor={`nom-societe-${index}`} className="text-sm font-medium mb-1 block">
                                  Nom de la société
                                </Label>
                                <Input
                                  id={`nom-societe-${index}`}
                                  value={personne.nomSociete}
                                  onChange={(e) => handlePersonneMoraleInputChange(index, 'nomSociete', e.target.value)}
                                  className="w-full"
                                />
                              </div>
                              
                              {/* Activité de la société */}
                              <div>
                                <Label htmlFor={`activite-societe-${index}`} className="text-sm font-medium mb-1 block">
                                  Activité de la société
                                </Label>
                                <Input
                                  id={`activite-societe-${index}`}
                                  value={personne.activiteSociete}
                                  onChange={(e) => handlePersonneMoraleInputChange(index, 'activiteSociete', e.target.value)}
                                  className="w-full"
                                />
                              </div>
                              
                              {/* Nombre de parts */}
                              <div>
                                <Label htmlFor={`nombre-parts-${index}`} className="text-sm font-medium mb-1 block">
                                  Nombre de parts
                                </Label>
                                <Input
                                  id={`nombre-parts-${index}`}
                                  value={personne.nombreParts}
                                  onChange={(e) => handlePersonneMoraleInputChange(index, 'nombreParts', e.target.value)}
                                  className="w-full"
                                />
                              </div>
                              
                              {/* Êtes-vous président */}
                              <div className="md:col-span-2 flex flex-col items-center justify-center py-5 px-4 bg-gray-50 rounded-lg mb-4">
                                <Label htmlFor={`est-president-${index}`} className="text-base font-medium mb-4">
                                  Êtes-vous président
                                </Label>
                                <div className="flex items-center space-x-8">
                                  <span className={`text-sm font-medium w-12 text-right ${!personne.estPresident ? 'text-gray-700' : 'text-gray-500'}`}>Non</span>
                                  <Switch
                                    id={`est-president-${index}`}
                                    checked={personne.estPresident}
                                    onCheckedChange={(checked) => handlePersonneMoralePresidentChange(index, checked)}
                                    className="data-[state=checked]:bg-blue-500"
                                  />
                                  <span className={`text-sm font-medium w-12 text-left ${personne.estPresident ? 'text-gray-700' : 'text-gray-500'}`}>Oui</span>
                                </div>
                                {personne.estPresident && currentPresident && currentPresident.type === 'morale' && currentPresident.index === index && (
                                  <div className="mt-3 text-sm text-blue-600 text-center">
                                    Cette entité est désignée comme Président. Il ne peut y avoir qu'un seul Président parmi toutes les personnes.
                                  </div>
                                )}
                              </div>
                              
                              {/* Upload Extrait registre du commerce */}
                              <div className="md:col-span-2">
                                <Label className="text-sm font-medium mb-1 block">
                                  Extrait registre du commerce ou équivalent
                                </Label>
                                <FileUpload
                                  onFileSelect={(file) => handlePersonneMoraleFileChange(index, 'extraitRegistre', file)}
                                  existingFile={personne.extraitRegistre}
                                />
                              </div>
                              
                              {/* Upload Statut de la société mère */}
                              <div className="md:col-span-2">
                                <Label className="text-sm font-medium mb-1 block">
                                  Statut de la société mère
                                </Label>
                                <FileUpload
                                  onFileSelect={(file) => handlePersonneMoraleFileChange(index, 'statutSocieteMere', file)}
                                  existingFile={personne.statutSocieteMere}
                                />
                              </div>
                            </div>
                          </div>
                          
                          {/* Section 2: Représentant légal */}
                          <div>
                            <h4 className="text-lg font-medium mb-5 border-b pb-2 text-gray-800">Représentant légal</h4>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Nom et prénom */}
                              <div>
                                <Label htmlFor={`nom-prenom-${index}`} className="text-sm font-medium mb-1 block">
                                  Nom et prénom
                                </Label>
                                <Input
                                  id={`nom-prenom-${index}`}
                                  value={personne.representantLegal.nomPrenom}
                                  onChange={(e) => handleRepresentantLegalInputChange(index, 'nomPrenom', e.target.value)}
                                  className="w-full"
                                />
                              </div>
                              
                              {/* Type pièce d'identité */}
                              <div>
                                <Label htmlFor={`type-identite-representant-${index}`} className="text-sm font-medium mb-1 block">
                                  Type pièce d'identité
                                </Label>
                                <Select
                                  value={personne.representantLegal.typeIdentite}
                                  onValueChange={(value) => handleRepresentantLegalInputChange(index, 'typeIdentite', value as any)}
                                >
                                  <SelectTrigger id={`type-identite-representant-${index}`} className="w-full">
                                    <SelectValue placeholder="Sélectionner le type de pièce d'identité" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="cin">CIN</SelectItem>
                                    <SelectItem value="carte_sejour">Carte Séjour</SelectItem>
                                    <SelectItem value="passeport">Passeport</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              
                              {/* Numéro pièce d'identité */}
                              <div>
                                <Label htmlFor={`numero-identite-representant-${index}`} className="text-sm font-medium mb-1 block">
                                  Numéro pièce d'identité
                                </Label>
                                <Input
                                  id={`numero-identite-representant-${index}`}
                                  value={personne.representantLegal.numeroIdentite}
                                  onChange={(e) => handleRepresentantLegalInputChange(index, 'numeroIdentite', e.target.value)}
                                  className="w-full"
                                />
                              </div>
                              
                              {/* Adresse Postale */}
                              <div className="md:col-span-2">
                                <Label htmlFor={`adresse-postale-${index}`} className="text-sm font-medium mb-1 block">
                                  Adresse Postale
                                </Label>
                                <Input
                                  id={`adresse-postale-${index}`}
                                  value={personne.representantLegal.adressePostale}
                                  onChange={(e) => handleRepresentantLegalInputChange(index, 'adressePostale', e.target.value)}
                                  className="w-full"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      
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
              Enregistrer Étape 6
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
              disabled={loading}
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

export default SasStepSix; 