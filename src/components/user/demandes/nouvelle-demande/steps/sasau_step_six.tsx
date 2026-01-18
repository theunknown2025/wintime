import React, { useState, useEffect } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../../../components/ui/accordion';
import { Input } from '../../../../../components/ui/input';
import { Label } from '../../../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../components/ui/select';
import { RadioGroup, RadioGroupItem } from '../../../../../components/ui/radio-group';
import { Switch } from '../../../../../components/ui/switch';
import { FileUpload } from '../../../../../components/shared/FileUpload';
import { Button } from '../../../../../components/ui/button';
import { ArrowLeft, ArrowRight, Save, X, Upload, Building, Check, User as UserIcon, Flag, Calendar, MapPin, CreditCard, Clock, FileText, Download } from 'lucide-react';
import { FileWithPreview } from '../../../../../types/file';
import { toast } from 'sonner';
import { 
  saveSasauGerance, 
  getSasauGeranceByDemandeId,
  deletePersonnePhysiqueFile,
  deletePersonneMoraleFile
} from '../../../../../services/sasauGeranceService';

// Define the data structure for a non-shareholder individual (Personne Physique)
interface PersonnePhysique {
  id?: string; // Database ID for saved records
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
  id?: string; // Database ID for saved records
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
interface SasauStepSixProps {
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

const SasauStepSix: React.FC<SasauStepSixProps> = ({
  onNext,
  onPrevious,
  onSave,
  onComplete,
  onCancel,
  demandeId,
  onDataChange,
  formData
}) => {
  // State management
  const [hasMembresNonActionnaires, setHasMembresNonActionnaires] = useState<string>('');
  const [nombrePersonnesPhysiques, setNombrePersonnesPhysiques] = useState<number>(0);
  const [nombrePersonnesMorales, setNombrePersonnesMorales] = useState<number>(0);
  const [personnesPhysiques, setPersonnesPhysiques] = useState<PersonnePhysique[]>([]);
  const [personnesMorales, setPersonnesMorales] = useState<PersonneMorale[]>([]);
  const [currentPresident, setCurrentPresident] = useState<PresidentInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(false);
  
  // Load saved data when component mounts
  useEffect(() => {
    const loadSavedData = async () => {
      if (!demandeId) return;
      
      setIsLoadingData(true);
      try {
        const { data, error } = await getSasauGeranceByDemandeId(demandeId);
        
        if (error) {
          console.error("Error loading saved data:", error);
          return;
        }
        
        if (data) {
          setHasMembresNonActionnaires(data.has_membres_non_actionnaires ? 'oui' : 'non');
          setNombrePersonnesPhysiques(data.nombre_personnes_physiques || 0);
          setNombrePersonnesMorales(data.nombre_personnes_morales || 0);
          
          // Load personnes physiques with database IDs
          if (data.personnesPhysiques && data.personnesPhysiques.length > 0) {
            const personnesWithIds = data.personnesPhysiques.map((p: any) => ({
              id: p.id, // Include the database ID
              nom: p.nom,
              prenom: p.prenom,
              nationalite: p.nationalite,
              dateNaissance: p.dateNaissance,
              lieuNaissance: p.lieuNaissance,
              typeIdentite: p.typeIdentite,
              numeroIdentite: p.numeroIdentite,
              dateValidite: p.dateValidite,
              adressePostale: p.adressePostale,
              role: p.role,
              pieceIdentite: p.pieceIdentite,
              justificatifAdresse: p.justificatifAdresse
            }));
            setPersonnesPhysiques(personnesWithIds);
          }
          
          // Load personnes morales with database IDs
          if (data.personnesMorales && data.personnesMorales.length > 0) {
            const personnesWithIds = data.personnesMorales.map((p: any) => ({
              id: p.id, // Include the database ID
              nomSociete: p.nomSociete || '',
              activiteSociete: p.activiteSociete || '',
              nombreParts: p.nombreParts || '',
              estPresident: p.estPresident || false,
              representantLegal: p.representantLegal || {
                nomPrenom: '',
                typeIdentite: 'cin' as const,
                numeroIdentite: '',
                adressePostale: ''
              },
              extraitRegistre: p.extraitRegistre,
              statutSocieteMere: p.statutSocieteMere
            }));
            setPersonnesMorales(personnesWithIds);
          }

          const presidentPhysique = data.personnesPhysiques?.findIndex((p: any) => p.role === 'president');
          const presidentMorale = data.personnesMorales?.findIndex((p: any) => p.estPresident);
          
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

  // Update arrays when numbers change
  useEffect(() => {
    if (hasMembresNonActionnaires === 'oui') {
      setPersonnesPhysiques(prevPersonnes => {
        const newPersonnes = [...prevPersonnes];
        if (nombrePersonnesPhysiques > prevPersonnes.length) {
          for (let i = prevPersonnes.length; i < nombrePersonnesPhysiques; i++) {
            newPersonnes.push({...emptyPersonnePhysique});
          }
        } else if (nombrePersonnesPhysiques < prevPersonnes.length) {
          newPersonnes.splice(nombrePersonnesPhysiques);
        }
        return newPersonnes;
      });
    } else {
      setPersonnesPhysiques([]);
    }
  }, [nombrePersonnesPhysiques, hasMembresNonActionnaires]);

  useEffect(() => {
    if (hasMembresNonActionnaires === 'oui') {
      setPersonnesMorales(prevPersonnes => {
        const newPersonnes = [...prevPersonnes];
        if (nombrePersonnesMorales > prevPersonnes.length) {
          for (let i = prevPersonnes.length; i < nombrePersonnesMorales; i++) {
            newPersonnes.push({...emptyPersonneMorale});
          }
        } else if (nombrePersonnesMorales < prevPersonnes.length) {
          newPersonnes.splice(nombrePersonnesMorales);
        }
        return newPersonnes;
      });
    } else {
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

  // Event handlers
  const handleHasMembresChange = (value: string) => {
    setHasMembresNonActionnaires(value);
    if (value === 'oui') {
      if (nombrePersonnesPhysiques === 0) {
        setNombrePersonnesPhysiques(0);
      }
      if (nombrePersonnesMorales === 0) {
        setNombrePersonnesMorales(0);
      }
    }
  };

  const handleNombrePersonnesPhysiquesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value >= 0) {
      setNombrePersonnesPhysiques(value);
    } else {
      setNombrePersonnesPhysiques(0);
    }
  };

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
    setPersonnesPhysiques(prevPersonnes => {
      const updatedPersonnes = [...prevPersonnes];
      updatedPersonnes[index] = {
        ...updatedPersonnes[index],
        [field]: value
      };
      return updatedPersonnes;
    });
  };

  // Handle role changes for personne physique with president management
  const handlePersonnePhysiqueRoleChange = (index: number, role: 'president' | 'directeur_generale' | 'ne_fait_pas_partie' | 'autres') => {
    const currentPerson = personnesPhysiques[index];
    
    if (role === 'president') {
      // Setting someone as president - use the president management logic
      handlePresidentChange('physique', index, true);
    } else if (currentPerson.role === 'president') {
      // If current person is president and changing to a different role, clear president status
      handlePresidentChange('physique', index, false);
    } else {
      // Normal role change for non-president
      handlePersonnePhysiqueInputChange(index, 'role', role);
    }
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
      const currentPersonne = updatedPersonnes[index];
      
      // Ensure representantLegal object exists
      if (!currentPersonne.representantLegal) {
        currentPersonne.representantLegal = {
          nomPrenom: '',
          typeIdentite: 'cin',
          numeroIdentite: '',
          adressePostale: ''
        };
      }
      
      updatedPersonnes[index] = {
        ...currentPersonne,
        representantLegal: {
          ...currentPersonne.representantLegal,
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
    console.log(`=== PRESIDENT CHANGE DEBUG ===`);
    console.log(`Type: ${type}, Index: ${index}, IsPresident: ${isPresident}`);
    console.log(`Current President:`, currentPresident);
    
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
      console.log(`New President set: ${type} at index ${index}`);
    } else if (currentPresident?.type === type && currentPresident.index === index) {
      // If turning off the current president, clear the president status
      setCurrentPresident(null);
      console.log(`President cleared: ${type} at index ${index}`);
      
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

  // Handle file deletion for personne physique
  const handleDeletePersonnePhysiqueFile = async (
    index: number, 
    fileType: 'pieceIdentite' | 'justificatifAdresse'
  ) => {
    const personne = personnesPhysiques[index];
    if (!personne.id) {
      // If no database ID, just clear the file locally
      handlePersonnePhysiqueFileChange(index, fileType, {} as FileWithPreview);
      toast.success("Fichier supprimé");
      return;
    }

    try {
      const dbFieldType = fileType === 'pieceIdentite' ? 'piece_identite' : 'justificatif_adresse';
      const { success } = await deletePersonnePhysiqueFile(personne.id, dbFieldType);
      
      if (success) {
        // Clear the file from local state
        handlePersonnePhysiqueFileChange(index, fileType, {} as FileWithPreview);
        toast.success("Fichier supprimé avec succès");
      } else {
        toast.error("Erreur lors de la suppression du fichier");
      }
    } catch (error) {
      console.error("Error deleting file:", error);
      toast.error("Erreur lors de la suppression du fichier");
    }
  };

  // Handle file deletion for personne morale
  const handleDeletePersonneMoraleFile = async (
    index: number, 
    fileType: 'extraitRegistre' | 'statutSocieteMere'
  ) => {
    const personne = personnesMorales[index];
    if (!personne.id) {
      // If no database ID, just clear the file locally
      handlePersonneMoraleFileChange(index, fileType, {} as FileWithPreview);
      toast.success("Fichier supprimé");
      return;
    }

    try {
      const dbFieldType = fileType === 'extraitRegistre' ? 'extrait_registre' : 'statut_societe';
      const { success } = await deletePersonneMoraleFile(personne.id, dbFieldType);
      
      if (success) {
        // Clear the file from local state
        handlePersonneMoraleFileChange(index, fileType, {} as FileWithPreview);
        toast.success("Fichier supprimé avec succès");
      } else {
        toast.error("Erreur lors de la suppression du fichier");
      }
    } catch (error) {
      console.error("Error deleting file:", error);
      toast.error("Erreur lors de la suppression du fichier");
    }
  };

  // Save function
  const handleSave = async () => {
    setLoading(true);
    try {
      if (!demandeId) {
        toast.error("Erreur: ID de demande manquant. Impossible de sauvegarder les données.");
        setError("ID de demande manquant");
        return;
      }

      const formDataToSave = {
        hasMembresNonActionnaires,
        nombrePersonnesPhysiques,
        nombrePersonnesMorales,
        personnesPhysiques,
        personnesMorales
      };

      console.log('=== COMPONENT DEBUG: Saving SASAU form data ===');
      console.log('hasMembresNonActionnaires:', hasMembresNonActionnaires);
      console.log('nombrePersonnesPhysiques:', nombrePersonnesPhysiques);
      console.log('nombrePersonnesMorales:', nombrePersonnesMorales);
      console.log('personnesPhysiques array length:', personnesPhysiques?.length);
      console.log('personnesMorales array length:', personnesMorales?.length);
      
      // Log each personne physique with file info
      personnesPhysiques?.forEach((personne, index) => {
        console.log(`=== COMPONENT DEBUG: Personne Physique ${index + 1} ===`);
        console.log('nom:', personne.nom);
        console.log('prenom:', personne.prenom);
        console.log('role:', personne.role);
        console.log('pieceIdentite file:', personne.pieceIdentite ? 'Present' : 'Missing');
        console.log('justificatifAdresse file:', personne.justificatifAdresse ? 'Present' : 'Missing');
        if (personne.pieceIdentite) {
          console.log('pieceIdentite details:', {
            name: personne.pieceIdentite.name,
            size: personne.pieceIdentite.size,
            type: personne.pieceIdentite.type,
            hasPreview: !!personne.pieceIdentite.preview
          });
        }
        if (personne.justificatifAdresse) {
          console.log('justificatifAdresse details:', {
            name: personne.justificatifAdresse.name,
            size: personne.justificatifAdresse.size,
            type: personne.justificatifAdresse.type,
            hasPreview: !!personne.justificatifAdresse.preview
          });
        }
      });
      
      // Log each personne morale with file info
      personnesMorales?.forEach((personne, index) => {
        console.log(`=== COMPONENT DEBUG: Personne Morale ${index + 1} ===`);
        console.log('nomSociete:', personne.nomSociete);
        console.log('estPresident:', personne.estPresident);
        console.log('extraitRegistre file:', personne.extraitRegistre ? 'Present' : 'Missing');
        console.log('statutSocieteMere file:', personne.statutSocieteMere ? 'Present' : 'Missing');
        if (personne.extraitRegistre) {
          console.log('extraitRegistre details:', {
            name: personne.extraitRegistre.name,
            size: personne.extraitRegistre.size,
            type: personne.extraitRegistre.type,
            hasPreview: !!personne.extraitRegistre.preview
          });
        }
        if (personne.statutSocieteMere) {
          console.log('statutSocieteMere details:', {
            name: personne.statutSocieteMere.name,
            size: personne.statutSocieteMere.size,
            type: personne.statutSocieteMere.type,
            hasPreview: !!personne.statutSocieteMere.preview
          });
        }
      });

      console.log('Full formDataToSave:', formDataToSave);

      const { data, error: saveError } = await saveSasauGerance(
        formDataToSave,
        demandeId,
        'current-user'
      );
      
      if (saveError) {
        console.error('Save error:', saveError);
        throw saveError;
      }
      
      setSaveSuccess(true);
      toast.success("Etape 6 SASAU bien enregistré", {
        duration: 3000,
        position: 'top-center'
      });
      
      if (onSave) onSave();
    } catch (err) {
      console.error("Error saving SASAU membres non actionnaires:", err);
      setError("Une erreur s'est produite lors de l'enregistrement des données.");
      toast.error("Erreur lors de l'enregistrement des données.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 md:p-8 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Membres de la Direction Non-Actionnaires (SASAU)</h2>
        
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

            {/* Personnes Physiques */}
            {nombrePersonnesPhysiques > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-6 flex items-center">
                  <UserIcon className="h-5 w-5 mr-2 text-blue-600" />
                  Personnes Physiques ({nombrePersonnesPhysiques})
                </h3>
                
                <Accordion type="single" collapsible className="space-y-4">
                  {personnesPhysiques.map((personne, index) => (
                    <AccordionItem key={`personne-physique-${index}`} value={`personne-physique-${index}`}>
                      <AccordionTrigger className={`text-left ${personne.role === 'president' ? 'bg-blue-50 border-blue-200 rounded-lg px-4' : ''}`}>
                        <div className="flex items-center justify-between w-full">
                          <span className={`font-medium ${personne.role === 'president' ? 'text-blue-900' : ''}`}>
                            {personne.nom && personne.prenom 
                              ? `${personne.prenom} ${personne.nom}`
                              : `Personne Physique ${index + 1}`
                            }
                          </span>
                          {personne.role === 'president' && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mr-4">
                              Président
                            </span>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-6 pt-4">
                          {/* Basic Information */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor={`nom-${index}`} className="text-sm font-medium mb-1 block">Nom *</Label>
                              <Input
                                id={`nom-${index}`}
                                type="text"
                                value={personne.nom}
                                onChange={(e) => handlePersonnePhysiqueInputChange(index, 'nom', e.target.value)}
                                placeholder="Nom de famille"
                                required
                              />
                            </div>
                            
                            <div>
                              <Label htmlFor={`prenom-${index}`} className="text-sm font-medium mb-1 block">Prénom *</Label>
                              <Input
                                id={`prenom-${index}`}
                                type="text"
                                value={personne.prenom}
                                onChange={(e) => handlePersonnePhysiqueInputChange(index, 'prenom', e.target.value)}
                                placeholder="Prénom"
                                required
                              />
                            </div>
                          </div>

                          {/* Birth Information */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <Label htmlFor={`nationalite-${index}`} className="text-sm font-medium mb-1 block">Nationalité *</Label>
                              <Input
                                id={`nationalite-${index}`}
                                type="text"
                                value={personne.nationalite}
                                onChange={(e) => handlePersonnePhysiqueInputChange(index, 'nationalite', e.target.value)}
                                placeholder="Nationalité"
                                required
                              />
                            </div>
                            
                            <div>
                              <Label htmlFor={`dateNaissance-${index}`} className="text-sm font-medium mb-1 block">Date de naissance *</Label>
                              <Input
                                id={`dateNaissance-${index}`}
                                type="date"
                                value={personne.dateNaissance}
                                onChange={(e) => handlePersonnePhysiqueInputChange(index, 'dateNaissance', e.target.value)}
                                required
                              />
                            </div>
                            
                            <div>
                              <Label htmlFor={`lieuNaissance-${index}`} className="text-sm font-medium mb-1 block">Lieu de naissance *</Label>
                              <Input
                                id={`lieuNaissance-${index}`}
                                type="text"
                                value={personne.lieuNaissance}
                                onChange={(e) => handlePersonnePhysiqueInputChange(index, 'lieuNaissance', e.target.value)}
                                placeholder="Lieu de naissance"
                                required
                              />
                            </div>
                          </div>

                          {/* Identity Information */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <Label htmlFor={`typeIdentite-${index}`} className="text-sm font-medium mb-1 block">Type d'identité *</Label>
                              <Select
                                value={personne.typeIdentite}
                                onValueChange={(value: 'cin' | 'carte_sejour' | 'passeport') => 
                                  handlePersonnePhysiqueInputChange(index, 'typeIdentite', value)
                                }
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Sélectionner..." />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="cin">CIN</SelectItem>
                                  <SelectItem value="carte_sejour">Carte de séjour</SelectItem>
                                  <SelectItem value="passeport">Passeport</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div>
                              <Label htmlFor={`numeroIdentite-${index}`} className="text-sm font-medium mb-1 block">Numéro d'identité *</Label>
                              <Input
                                id={`numeroIdentite-${index}`}
                                type="text"
                                value={personne.numeroIdentite}
                                onChange={(e) => handlePersonnePhysiqueInputChange(index, 'numeroIdentite', e.target.value)}
                                placeholder="Numéro d'identité"
                                required
                              />
                            </div>
                            
                            <div>
                              <Label htmlFor={`dateValidite-${index}`} className="text-sm font-medium mb-1 block">Date de validité *</Label>
                              <Input
                                id={`dateValidite-${index}`}
                                type="date"
                                value={personne.dateValidite}
                                onChange={(e) => handlePersonnePhysiqueInputChange(index, 'dateValidite', e.target.value)}
                                required
                              />
                            </div>
                          </div>

                          {/* Address */}
                          <div>
                            <Label htmlFor={`adressePostale-${index}`} className="text-sm font-medium mb-1 block">Adresse postale *</Label>
                            <Input
                              id={`adressePostale-${index}`}
                              type="text"
                              value={personne.adressePostale}
                              onChange={(e) => handlePersonnePhysiqueInputChange(index, 'adressePostale', e.target.value)}
                              placeholder="Adresse complète"
                              required
                            />
                          </div>

                          {/* Role */}
                          <div>
                            <Label className="text-sm font-medium mb-3 block">Rôle dans la société *</Label>
                            <Select
                              value={personne.role}
                              onValueChange={(value: 'president' | 'directeur_generale' | 'ne_fait_pas_partie' | 'autres') => 
                                handlePersonnePhysiqueRoleChange(index, value)
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Sélectionner le rôle..." />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="president">Président</SelectItem>
                                <SelectItem value="directeur_generale">Directeur Général</SelectItem>
                                <SelectItem value="ne_fait_pas_partie">Ne fait pas partie de la direction</SelectItem>
                                <SelectItem value="autres">Autres</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          {/* File Uploads */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Pièce d'identité (PNG, JPG, PDF - Max 10MB) *
                              </label>
                              {personne.pieceIdentite?.preview && !personne.pieceIdentite?.name?.startsWith('blob:') ? (
                                <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-green-600" />
                                      <div>
                                        <p className="text-sm font-medium text-green-800">
                                          {personne.pieceIdentite.name || 'Pièce d\'identité'}
                                        </p>
                                        <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <button
                                        type="button"
                                        onClick={() => personne.pieceIdentite?.preview && window.open(personne.pieceIdentite.preview, '_blank')}
                                        className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                      >
                                        <Download className="h-3 w-3 mr-1" />
                                        Voir
                                      </button>
                                      <label
                                        htmlFor={`pieceIdentite-${index}`}
                                        className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                      >
                                        <Upload className="h-3 w-3 mr-1" />
                                        Remplacer
                                      </label>
                                    </div>
                                  </div>
                                  <input
                                    id={`pieceIdentite-${index}`}
                                    name={`pieceIdentite-${index}`}
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const preview = URL.createObjectURL(file);
                                        const fileWithPreview = { ...file, preview } as FileWithPreview;
                                        handlePersonnePhysiqueFileChange(index, 'pieceIdentite', fileWithPreview);
                                      }
                                    }}
                                    accept=".jpg,.jpeg,.png,.pdf"
                                  />
                                </div>
                              ) : personne.pieceIdentite?.name && !personne.pieceIdentite?.preview?.startsWith('http') ? (
                                <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-blue-600" />
                                      <div>
                                        <p className="text-sm font-medium text-blue-800">
                                          {personne.pieceIdentite.name}
                                        </p>
                                        <p className="text-xs text-blue-600">
                                          {personne.pieceIdentite.size ? `${Math.round(personne.pieceIdentite.size / 1024)} KB - Prêt à être téléchargé` : 'Prêt à être téléchargé'}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handlePersonnePhysiqueFileChange(index, 'pieceIdentite', {} as FileWithPreview)}
                                      className="text-red-600 hover:text-red-800"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
                                  <div className="space-y-1 text-center">
                                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                                    <div className="flex text-sm text-gray-600">
                                      <label htmlFor={`pieceIdentite-upload-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                        <span>Télécharger un fichier</span>
                                        <input
                                          id={`pieceIdentite-upload-${index}`}
                                          name={`pieceIdentite-upload-${index}`}
                                          type="file"
                                          className="sr-only"
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const preview = URL.createObjectURL(file);
                                              const fileWithPreview = { ...file, preview } as FileWithPreview;
                                              handlePersonnePhysiqueFileChange(index, 'pieceIdentite', fileWithPreview);
                                            }
                                          }}
                                          accept=".jpg,.jpeg,.png,.pdf"
                                        />
                                      </label>
                                    </div>
                                    <p className="text-xs text-gray-500">PNG, JPG, PDF jusqu'à 10MB</p>
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Justificatif d'adresse (PNG, JPG, PDF - Max 10MB) *
                              </label>
                              {personne.justificatifAdresse?.preview && !personne.justificatifAdresse?.name?.startsWith('blob:') ? (
                                <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-green-600" />
                                      <div>
                                        <p className="text-sm font-medium text-green-800">
                                          {personne.justificatifAdresse.name || 'Justificatif d\'adresse'}
                                        </p>
                                        <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <button
                                        type="button"
                                        onClick={() => personne.justificatifAdresse?.preview && window.open(personne.justificatifAdresse.preview, '_blank')}
                                        className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                      >
                                        <Download className="h-3 w-3 mr-1" />
                                        Voir
                                      </button>
                                      <label
                                        htmlFor={`justificatifAdresse-${index}`}
                                        className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                      >
                                        <Upload className="h-3 w-3 mr-1" />
                                        Remplacer
                                      </label>
                                    </div>
                                  </div>
                                  <input
                                    id={`justificatifAdresse-${index}`}
                                    name={`justificatifAdresse-${index}`}
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const preview = URL.createObjectURL(file);
                                        const fileWithPreview = { ...file, preview } as FileWithPreview;
                                        handlePersonnePhysiqueFileChange(index, 'justificatifAdresse', fileWithPreview);
                                      }
                                    }}
                                    accept=".jpg,.jpeg,.png,.pdf"
                                  />
                                </div>
                              ) : personne.justificatifAdresse?.name && !personne.justificatifAdresse?.preview?.startsWith('http') ? (
                                <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-blue-600" />
                                      <div>
                                        <p className="text-sm font-medium text-blue-800">
                                          {personne.justificatifAdresse.name}
                                        </p>
                                        <p className="text-xs text-blue-600">
                                          {personne.justificatifAdresse.size ? `${Math.round(personne.justificatifAdresse.size / 1024)} KB - Prêt à être téléchargé` : 'Prêt à être téléchargé'}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handlePersonnePhysiqueFileChange(index, 'justificatifAdresse', {} as FileWithPreview)}
                                      className="text-red-600 hover:text-red-800"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
                                  <div className="space-y-1 text-center">
                                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                                    <div className="flex text-sm text-gray-600">
                                      <label htmlFor={`justificatifAdresse-upload-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                        <span>Télécharger un fichier</span>
                                        <input
                                          id={`justificatifAdresse-upload-${index}`}
                                          name={`justificatifAdresse-upload-${index}`}
                                          type="file"
                                          className="sr-only"
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const preview = URL.createObjectURL(file);
                                              const fileWithPreview = { ...file, preview } as FileWithPreview;
                                              handlePersonnePhysiqueFileChange(index, 'justificatifAdresse', fileWithPreview);
                                            }
                                          }}
                                          accept=".jpg,.jpeg,.png,.pdf"
                                        />
                                      </label>
                                    </div>
                                    <p className="text-xs text-gray-500">PNG, JPG, PDF jusqu'à 10MB</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            )}

            {/* Personnes Morales */}
            {nombrePersonnesMorales > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-6 flex items-center">
                  <Building className="h-5 w-5 mr-2 text-blue-600" />
                  Personnes Morales ({nombrePersonnesMorales})
                </h3>
                
                <Accordion type="single" collapsible className="space-y-4">
                  {personnesMorales.map((personne, index) => (
                    <AccordionItem key={`personne-morale-${index}`} value={`personne-morale-${index}`}>
                      <AccordionTrigger className={`text-left ${personne.estPresident ? 'bg-blue-50 border-blue-200 rounded-lg px-4' : ''}`}>
                        <div className="flex items-center justify-between w-full">
                          <span className={`font-medium ${personne.estPresident ? 'text-blue-900' : ''}`}>
                            {personne.nomSociete || `Personne Morale ${index + 1}`}
                          </span>
                          {personne.estPresident && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mr-4">
                              Président
                            </span>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-6 pt-4">
                          {/* Company Information */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <Label htmlFor={`nomSociete-${index}`} className="text-sm font-medium mb-1 block">Nom de la société *</Label>
                              <Input
                                id={`nomSociete-${index}`}
                                type="text"
                                value={personne.nomSociete}
                                onChange={(e) => handlePersonneMoraleInputChange(index, 'nomSociete', e.target.value)}
                                placeholder="Nom de la société"
                                required
                              />
                            </div>
                            
                            <div>
                              <Label htmlFor={`activiteSociete-${index}`} className="text-sm font-medium mb-1 block">Activité de la société *</Label>
                              <Input
                                id={`activiteSociete-${index}`}
                                type="text"
                                value={personne.activiteSociete}
                                onChange={(e) => handlePersonneMoraleInputChange(index, 'activiteSociete', e.target.value)}
                                placeholder="Activité principale"
                                required
                              />
                            </div>
                            
                            <div>
                              <Label htmlFor={`nombreParts-${index}`} className="text-sm font-medium mb-1 block">Nombre de parts/actions *</Label>
                              <Input
                                id={`nombreParts-${index}`}
                                type="text"
                                value={personne.nombreParts}
                                onChange={(e) => handlePersonneMoraleInputChange(index, 'nombreParts', e.target.value)}
                                placeholder="Nombre de parts"
                                required
                              />
                            </div>
                          </div>

                          {/* President Status */}
                          <div className="flex items-center space-x-2">
                            <Switch
                              id={`estPresident-${index}`}
                              checked={personne.estPresident}
                              onCheckedChange={(checked) => handlePersonneMoralePresidentChange(index, checked)}
                            />
                            <Label htmlFor={`estPresident-${index}`} className="text-sm font-medium">
                              Cette société est-elle le président ?
                            </Label>
                          </div>

                          {/* Legal Representative */}
                          <div className="bg-gray-50 rounded-lg p-4">
                            <h4 className="text-md font-medium text-gray-900 mb-4">Représentant Légal</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="md:col-span-2">
                                <Label htmlFor={`representantNomPrenom-${index}`} className="text-sm font-medium mb-1 block">Nom et prénom *</Label>
                                <Input
                                  id={`representantNomPrenom-${index}`}
                                  type="text"
                                  value={personne.representantLegal?.nomPrenom || ''}
                                  onChange={(e) => handleRepresentantLegalInputChange(index, 'nomPrenom', e.target.value)}
                                  placeholder="Nom et prénom du représentant"
                                  required
                                />
                              </div>
                              
                              <div>
                                <Label htmlFor={`representantTypeIdentite-${index}`} className="text-sm font-medium mb-1 block">Type d'identité *</Label>
                                <Select
                                  value={personne.representantLegal?.typeIdentite || 'cin'}
                                  onValueChange={(value: 'cin' | 'carte_sejour' | 'passeport') => 
                                    handleRepresentantLegalInputChange(index, 'typeIdentite', value)
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Sélectionner..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="cin">CIN</SelectItem>
                                    <SelectItem value="carte_sejour">Carte de séjour</SelectItem>
                                    <SelectItem value="passeport">Passeport</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              
                              <div>
                                <Label htmlFor={`representantNumeroIdentite-${index}`} className="text-sm font-medium mb-1 block">Numéro d'identité *</Label>
                                <Input
                                  id={`representantNumeroIdentite-${index}`}
                                  type="text"
                                  value={personne.representantLegal?.numeroIdentite || ''}
                                  onChange={(e) => handleRepresentantLegalInputChange(index, 'numeroIdentite', e.target.value)}
                                  placeholder="Numéro d'identité"
                                  required
                                />
                              </div>
                              
                              <div className="md:col-span-2">
                                <Label htmlFor={`representantAdresse-${index}`} className="text-sm font-medium mb-1 block">Adresse postale *</Label>
                                <Input
                                  id={`representantAdresse-${index}`}
                                  type="text"
                                  value={personne.representantLegal?.adressePostale || ''}
                                  onChange={(e) => handleRepresentantLegalInputChange(index, 'adressePostale', e.target.value)}
                                  placeholder="Adresse complète"
                                  required
                                />
                              </div>
                            </div>
                          </div>

                          {/* Document Uploads */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Extrait du registre de commerce (PNG, JPG, PDF - Max 10MB) *
                              </label>
                              {personne.extraitRegistre?.preview && !personne.extraitRegistre?.name?.startsWith('blob:') ? (
                                <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-green-600" />
                                      <div>
                                        <p className="text-sm font-medium text-green-800">
                                          {personne.extraitRegistre.name || 'Extrait du registre'}
                                        </p>
                                        <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <button
                                        type="button"
                                        onClick={() => personne.extraitRegistre?.preview && window.open(personne.extraitRegistre.preview, '_blank')}
                                        className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                      >
                                        <Download className="h-3 w-3 mr-1" />
                                        Voir
                                      </button>
                                      <label
                                        htmlFor={`extraitRegistre-${index}`}
                                        className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                      >
                                        <Upload className="h-3 w-3 mr-1" />
                                        Remplacer
                                      </label>
                                    </div>
                                  </div>
                                  <input
                                    id={`extraitRegistre-${index}`}
                                    name={`extraitRegistre-${index}`}
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const preview = URL.createObjectURL(file);
                                        const fileWithPreview = { ...file, preview } as FileWithPreview;
                                        handlePersonneMoraleFileChange(index, 'extraitRegistre', fileWithPreview);
                                      }
                                    }}
                                    accept=".jpg,.jpeg,.png,.pdf"
                                  />
                                </div>
                              ) : personne.extraitRegistre?.name && !personne.extraitRegistre?.preview?.startsWith('http') ? (
                                <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-blue-600" />
                                      <div>
                                        <p className="text-sm font-medium text-blue-800">
                                          {personne.extraitRegistre.name}
                                        </p>
                                        <p className="text-xs text-blue-600">
                                          {personne.extraitRegistre.size ? `${Math.round(personne.extraitRegistre.size / 1024)} KB - Prêt à être téléchargé` : 'Prêt à être téléchargé'}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handlePersonneMoraleFileChange(index, 'extraitRegistre', {} as FileWithPreview)}
                                      className="text-red-600 hover:text-red-800"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
                                  <div className="space-y-1 text-center">
                                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                                    <div className="flex text-sm text-gray-600">
                                      <label htmlFor={`extraitRegistre-upload-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                        <span>Télécharger un fichier</span>
                                        <input
                                          id={`extraitRegistre-upload-${index}`}
                                          name={`extraitRegistre-upload-${index}`}
                                          type="file"
                                          className="sr-only"
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const preview = URL.createObjectURL(file);
                                              const fileWithPreview = { ...file, preview } as FileWithPreview;
                                              handlePersonneMoraleFileChange(index, 'extraitRegistre', fileWithPreview);
                                            }
                                          }}
                                          accept=".jpg,.jpeg,.png,.pdf"
                                        />
                                      </label>
                                    </div>
                                    <p className="text-xs text-gray-500">PNG, JPG, PDF jusqu'à 10MB</p>
                                  </div>
                                </div>
                              )}
                            </div>
                            
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">
                                Statuts de la société mère (PNG, JPG, PDF - Max 10MB) *
                              </label>
                              {personne.statutSocieteMere?.preview && !personne.statutSocieteMere?.name?.startsWith('blob:') ? (
                                <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-green-600" />
                                      <div>
                                        <p className="text-sm font-medium text-green-800">
                                          {personne.statutSocieteMere.name || 'Statuts de la société'}
                                        </p>
                                        <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <button
                                        type="button"
                                        onClick={() => personne.statutSocieteMere?.preview && window.open(personne.statutSocieteMere.preview, '_blank')}
                                        className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                      >
                                        <Download className="h-3 w-3 mr-1" />
                                        Voir
                                      </button>
                                      <label
                                        htmlFor={`statutSocieteMere-${index}`}
                                        className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                      >
                                        <Upload className="h-3 w-3 mr-1" />
                                        Remplacer
                                      </label>
                                    </div>
                                  </div>
                                  <input
                                    id={`statutSocieteMere-${index}`}
                                    name={`statutSocieteMere-${index}`}
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        const preview = URL.createObjectURL(file);
                                        const fileWithPreview = { ...file, preview } as FileWithPreview;
                                        handlePersonneMoraleFileChange(index, 'statutSocieteMere', fileWithPreview);
                                      }
                                    }}
                                    accept=".jpg,.jpeg,.png,.pdf"
                                  />
                                </div>
                              ) : personne.statutSocieteMere?.name && !personne.statutSocieteMere?.preview?.startsWith('http') ? (
                                <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <FileText className="h-8 w-8 text-blue-600" />
                                      <div>
                                        <p className="text-sm font-medium text-blue-800">
                                          {personne.statutSocieteMere.name}
                                        </p>
                                        <p className="text-xs text-blue-600">
                                          {personne.statutSocieteMere.size ? `${Math.round(personne.statutSocieteMere.size / 1024)} KB - Prêt à être téléchargé` : 'Prêt à être téléchargé'}
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handlePersonneMoraleFileChange(index, 'statutSocieteMere', {} as FileWithPreview)}
                                      className="text-red-600 hover:text-red-800"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
                                  <div className="space-y-1 text-center">
                                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                                    <div className="flex text-sm text-gray-600">
                                      <label htmlFor={`statutSocieteMere-upload-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                        <span>Télécharger un fichier</span>
                                        <input
                                          id={`statutSocieteMere-upload-${index}`}
                                          name={`statutSocieteMere-upload-${index}`}
                                          type="file"
                                          className="sr-only"
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const preview = URL.createObjectURL(file);
                                              const fileWithPreview = { ...file, preview } as FileWithPreview;
                                              handlePersonneMoraleFileChange(index, 'statutSocieteMere', fileWithPreview);
                                            }
                                          }}
                                          accept=".jpg,.jpeg,.png,.pdf"
                                        />
                                      </label>
                                    </div>
                                    <p className="text-xs text-gray-500">PNG, JPG, PDF jusqu'à 10MB</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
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
              <ArrowLeft className="h-4 w-4 mr-2" />
              Précédent
            </button>
          )}
          
          {onSave && (
            <button
              onClick={handleSave}
              className="inline-flex items-center px-4 py-2 border shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border-blue-300"
              disabled={loading}
            >
              <Save className="h-4 w-4 mr-2" />
              Enregistrer SASAU Étape 6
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
              <X className="h-4 w-4 mr-2" />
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
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SasauStepSix; 