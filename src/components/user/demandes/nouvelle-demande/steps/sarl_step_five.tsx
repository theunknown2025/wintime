import React, { useState, useEffect } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../../../components/ui/accordion';
import { Input } from '../../../../../components/ui/input';
import { Label } from '../../../../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../../../components/ui/select';
import { RadioGroup, RadioGroupItem } from '../../../../../components/ui/radio-group';
import { Switch } from '../../../../../components/ui/switch';
import { FileUpload } from '../../../../../components/shared/FileUpload';
import { FileText, Upload, Download, X } from 'lucide-react';
import { 
  saveSarlPersonneMorale, 
  saveSarlPersonnePhysique, 
  getSarlAssocies,
  saveCapitalSocial,
  getCapitalSocial,
  testDatabaseConnection,
  getCurrentUser,
  getSignedUrlForPersonnePhysiquePieceIdentite,
  getSignedUrlForPersonnePhysiqueJustificatifDomicile,
  getSignedUrlForPersonneMoraleRepresentantPieceIdentite,
  getSignedUrlForPersonneMoraleRegistreCommerce,
  getSignedUrlForPersonneMoraleStatut,
  extractFilePath
} from '../../../../../services/sarlService';
import { FileWithPreview } from '../../../../../types/file';
import { toast } from 'sonner';

interface FilePreview {
  name: string;
  preview: string;
}

interface PersonnePhysiqueFromDB {
  nom: string;
  prenom: string;
  pourcentage: number;
  nationalite: string;
  date_naissance: string;
  lieu_naissance: string;
  type_identite: string;
  numero_identite: string;
  date_validite: string;
  adresse_postale: string;
  role: string;
  piece_identite_url?: string;
  justificatif_domicile_url?: string;
}

interface PersonneMoraleFromDB {
  nom_societe: string;
  pourcentage: number;
  numero_rc: string;
  activite: string;
  is_president: boolean;
  representant_nom: string;
  representant_prenom: string;
  representant_nationalite: string;
  representant_date_naissance: string;
  representant_lieu_naissance: string;
  representant_type_identite: string;
  representant_numero_identite: string;
  representant_date_validite: string;
  representant_adresse_postale: string;
  representant_piece_identite_url?: string;
  registre_commerce_url?: string;
  statut_url?: string;
}

interface PersonnePhysique {
  nom: string;
  prenom: string;
  pourcentage: number;
  nationalite: string;
  dateNaissance: string;
  lieuNaissance: string;
  typeIdentite: string;
  numeroIdentite: string;
  dateValidite: string;
  adressePostale: string;
  role: string;
  isGerant?: boolean;
  files?: {
    pieceIdentite?: File;
    justificatifDomicile?: File;
  };
  existingFiles?: {
    pieceIdentiteUrl?: string;
    justificatifDomicileUrl?: string;
  };
}

interface PersonneMorale {
  nomSociete: string;
  pourcentage: number;
  numeroRC: string;
  activite: string;
  isPresident: boolean;
  representant: {
    nom: string;
    prenom: string;
    nationalite: string;
    dateNaissance: string;
    lieuNaissance: string;
    typeIdentite: string;
    numeroIdentite: string;
    dateValidite: string;
    adressePostale: string;
  };
  files?: {
    pieceIdentite?: File;
    registreCommerce?: File;
    statut?: File;
  };
  existingFiles?: {
    pieceIdentiteUrl?: string;
    registreCommerceUrl?: string;
    statutUrl?: string;
  };
}

interface SarlStepFiveProps {
  onDataChange: (data: any) => void;
  demandeId: string;
  onPrevious?: () => void;
  onNext?: () => void;
  onCancel?: () => void;
  onSave?: () => void;
}

const SarlStepFive: React.FC<SarlStepFiveProps> = ({ 
  onDataChange, 
  demandeId, 
  onPrevious, 
  onNext, 
  onCancel,
  onSave
}) => {
  const [capitalSocial, setCapitalSocial] = useState<number>(0);
  const [nombrePersonnesPhysiques, setNombrePersonnesPhysiques] = useState<number>(0);
  const [nombrePersonnesMorales, setNombrePersonnesMorales] = useState<number>(0);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [isPresident, setIsPresident] = useState<boolean>(false);
  const [personnesPhysiques, setPersonnesPhysiques] = useState<PersonnePhysique[]>([]);
  const [personnesMorales, setPersonnesMorales] = useState<PersonneMorale[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingError, setLoadingError] = useState<string>("");
  const [fillCapitalLater, setFillCapitalLater] = useState<boolean>(false);

  useEffect(() => {
    if (!demandeId) {
      console.warn("No demandeId provided to SarlStepFive - this should be handled by the wrapper component");
      setIsLoading(false);
      return;
    }

    const loadExistingData = async () => {
      try {
        setIsLoading(true);
        setLoadingError("");
        
        // Load capital social
        try {
          const capitalSocialValue = await getCapitalSocial(demandeId);
          if (capitalSocialValue !== null) {
            setCapitalSocial(capitalSocialValue);
          }
        } catch (error) {
          console.error('Error loading capital social:', error);
          // Don't show error for new demands - this is expected
        }

        // Load associates data
        const { personnesMorales: existingMorales, personnesPhysiques: existingPhysiques, error } = await getSarlAssocies(demandeId);
        
        if (error) {
          console.error('Error loading associates:', error);
          // Don't throw error for new demands - this is expected
        } else {
          if (existingPhysiques && existingPhysiques.length > 0) {
            const mappedPhysiques: PersonnePhysique[] = existingPhysiques.map((p: PersonnePhysiqueFromDB) => ({
              nom: p.nom || '',
              prenom: p.prenom || '',
              pourcentage: p.pourcentage || 0,
              nationalite: p.nationalite || '',
              dateNaissance: p.date_naissance || '',
              lieuNaissance: p.lieu_naissance || '',
              typeIdentite: p.type_identite || '',
              numeroIdentite: p.numero_identite || '',
              dateValidite: p.date_validite || '',
              adressePostale: p.adresse_postale || '',
              role: p.role || 'non', // Default to 'non' if role is empty
              isGerant: p.role === 'gerant', // Set isGerant based on role
              files: {},
              existingFiles: {
                pieceIdentiteUrl: p.piece_identite_url,
                justificatifDomicileUrl: p.justificatif_domicile_url
              }
            }));
            setPersonnesPhysiques(mappedPhysiques);
            setNombrePersonnesPhysiques(existingPhysiques.length);
          }

          if (existingMorales && existingMorales.length > 0) {
            const mappedMorales: PersonneMorale[] = existingMorales.map((m: PersonneMoraleFromDB) => ({
              nomSociete: m.nom_societe || '',
              pourcentage: m.pourcentage || 0,
              numeroRC: m.numero_rc || '',
              activite: m.activite || '',
              isPresident: m.is_president || false,
              representant: {
                nom: m.representant_nom || '',
                prenom: m.representant_prenom || '',
                nationalite: m.representant_nationalite || '',
                dateNaissance: m.representant_date_naissance || '',
                lieuNaissance: m.representant_lieu_naissance || '',
                typeIdentite: m.representant_type_identite || '',
                numeroIdentite: m.representant_numero_identite || '',
                dateValidite: m.representant_date_validite || '',
                adressePostale: m.representant_adresse_postale || ''
              },
              files: {},
              existingFiles: {
                pieceIdentiteUrl: m.representant_piece_identite_url,
                registreCommerceUrl: m.registre_commerce_url,
                statutUrl: m.statut_url
              }
            }));
            setPersonnesMorales(mappedMorales);
            setNombrePersonnesMorales(existingMorales.length);
          }
        }

      } catch (error) {
        console.error('Error loading existing data:', error);
        // For new demands, don't show error messages as this is expected
        // Only show error if we're sure this should have data
        setLoadingError("");
      } finally {
        setIsLoading(false);
      }
    };

    loadExistingData();
  }, [demandeId]);

  const formatCapital = (value: number) => {
    return new Intl.NumberFormat('fr-FR').format(value);
  };

  // Helper function to calculate amount in MAD based on percentage
  const calculateAmountFromPercentage = (percentage: number, capitalSocial: number) => {
    if (!percentage || !capitalSocial || percentage <= 0) return 0;
    return Math.round((percentage / 100) * capitalSocial);
  };

  // Helper function to format the calculated amount
  const formatCalculatedAmount = (amount: number) => {
    if (amount <= 0) return '';
    return `${amount.toLocaleString('fr-FR')} MAD`;
  };

  // Helper function to get file name from URL
  const getFileNameFromUrl = (url: string): string => {
    const filePath = extractFilePath(url);
    const cleanName = filePath.replace(/^\d+-\d+\./, '');
    return cleanName || 'Document téléchargé';
  };

  // Helper function to handle file viewing
  const handleViewFile = async (fileUrl: string, fileType: string, personType: 'physique' | 'morale') => {
    try {
      console.log('=== DEBUGGING FILE VIEW ===');
      console.log('Original fileUrl:', fileUrl);
      console.log('FileType:', fileType);
      console.log('PersonType:', personType);
      
      const filePath = extractFilePath(fileUrl);
      console.log('Extracted filePath:', filePath);
      
      let signedUrlResult;
      
      if (personType === 'physique') {
        if (fileType === 'pieceIdentite') {
          console.log('Calling getSignedUrlForPersonnePhysiquePieceIdentite...');
          signedUrlResult = await getSignedUrlForPersonnePhysiquePieceIdentite(filePath);
        } else if (fileType === 'justificatifDomicile') {
          console.log('Calling getSignedUrlForPersonnePhysiqueJustificatifDomicile...');
          signedUrlResult = await getSignedUrlForPersonnePhysiqueJustificatifDomicile(filePath);
        }
      } else if (personType === 'morale') {
        if (fileType === 'pieceIdentite') {
          console.log('Calling getSignedUrlForPersonneMoraleRepresentantPieceIdentite...');
          signedUrlResult = await getSignedUrlForPersonneMoraleRepresentantPieceIdentite(filePath);
        } else if (fileType === 'registreCommerce') {
          console.log('Calling getSignedUrlForPersonneMoraleRegistreCommerce...');
          signedUrlResult = await getSignedUrlForPersonneMoraleRegistreCommerce(filePath);
        } else if (fileType === 'statut') {
          console.log('Calling getSignedUrlForPersonneMoraleStatut...');
          signedUrlResult = await getSignedUrlForPersonneMoraleStatut(filePath);
        }
      }
      
      console.log('SignedUrlResult:', signedUrlResult);
      
      if (signedUrlResult?.error) {
        console.error('Error getting signed URL:', signedUrlResult.error);
        toast.error('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
        return;
      }
      
      if (signedUrlResult?.signedUrl) {
        console.log('Opening signed URL:', signedUrlResult.signedUrl);
        window.open(signedUrlResult.signedUrl, '_blank');
      } else {
        console.error('No signed URL returned');
        toast.error('Aucune URL signée retournée pour ce fichier.');
      }
    } catch (error) {
      console.error('Error viewing file:', error);
      toast.error('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
    }
  };

  // Helper function to check if file exists
  const hasFile = (fileType: string, files: any, existingUrl?: string): boolean => {
    return !!(files?.[fileType] || existingUrl);
  };

  // Helper function to render file upload section
  const renderFileUpload = (
    label: string,
    fileType: string,
    personType: 'physique' | 'morale',
    index: number,
    files: any,
    existingUrl?: string,
    onFileSelect?: (file: FileWithPreview) => void,
    onFileRemove?: () => void
  ) => {
    const hasExistingFile = existingUrl && !files?.[fileType];
    const hasNewFile = files?.[fileType];

    return (
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
        {hasExistingFile ? (
          <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-green-800">
                    {getFileNameFromUrl(existingUrl)}
                  </p>
                  <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => handleViewFile(existingUrl, fileType, personType)}
                  className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Voir
                </button>
                <label
                  htmlFor={`${fileType}-${personType}-${index}`}
                  className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  Remplacer
                </label>
              </div>
            </div>
            <input
              id={`${fileType}-${personType}-${index}`}
              name={fileType}
              type="file"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && onFileSelect) {
                  onFileSelect({ ...file, preview: URL.createObjectURL(file) } as FileWithPreview);
                }
              }}
              accept=".jpg,.jpeg,.png,.pdf"
            />
          </div>
        ) : hasNewFile ? (
          <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-blue-800">
                    {files[fileType].name}
                  </p>
                  <p className="text-xs text-blue-600">
                    {Math.round(files[fileType].size / 1024)} KB - Prêt à être téléchargé
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onFileRemove}
                className="text-red-600 hover:text-red-800"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
            <div className="space-y-1 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              <div className="flex text-sm text-gray-600">
                <label htmlFor={`${fileType}-${personType}-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                  <span>Télécharger un fichier</span>
                  <input
                    id={`${fileType}-${personType}-${index}`}
                    name={fileType}
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file && onFileSelect) {
                        onFileSelect({ ...file, preview: URL.createObjectURL(file) } as FileWithPreview);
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
    );
  };

  const handleCapitalChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const value = parseInt(rawValue) || 0;
    setCapitalSocial(value);
    
    try {
      await saveCapitalSocial(demandeId, value);
      onDataChange({ capitalSocial: value });
    } catch (error) {
      console.error('Error saving capital social:', error);
      toast.error("Erreur lors de l'enregistrement du capital social");
    }
  };

  // Handle fill capital later choice
  const handleFillCapitalLaterChoice = (fillLater: boolean) => {
    setFillCapitalLater(fillLater);
    if (fillLater) {
      setCapitalSocial(0);
    }
  };

  const handlePersonnesPhysiquesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    setNombrePersonnesPhysiques(value);
    // Initialize or trim the personnesPhysiques array based on the new value
    setPersonnesPhysiques(prev => {
      const newArray = [...prev];
      if (value > prev.length) {
        // Add new empty entries
        for (let i = prev.length; i < value; i++) {
          newArray.push({
            nom: '',
            prenom: '',
            pourcentage: 0,
            nationalite: '',
            dateNaissance: '',
            lieuNaissance: '',
            typeIdentite: '',
            numeroIdentite: '',
            dateValidite: '',
            adressePostale: '',
            role: 'non', // Initialize with valid role value
            isGerant: false, // Initialize isGerant as false
            files: {},
            existingFiles: {}
          });
        }
      } else if (value < prev.length) {
        // Remove excess entries
        newArray.length = value;
      }
      return newArray;
    });
  };

  const handlePersonnesMoralesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value) || 0;
    setNombrePersonnesMorales(value);
    // Initialize or trim the personnesMorales array based on the new value
    setPersonnesMorales(prev => {
      const newArray = [...prev];
      if (value > prev.length) {
        // Add new empty entries
        for (let i = prev.length; i < value; i++) {
          newArray.push({
            nomSociete: '',
            pourcentage: 0,
            numeroRC: '',
            activite: '',
            isPresident: false,
            representant: {
              nom: '',
              prenom: '',
              nationalite: '',
              dateNaissance: '',
              lieuNaissance: '',
              typeIdentite: '',
              numeroIdentite: '',
              dateValidite: '',
              adressePostale: ''
            },
            files: {},
            existingFiles: {}
          });
        }
      } else if (value < prev.length) {
        // Remove excess entries
        newArray.length = value;
      }
      return newArray;
    });
  };

  const handlePersonnePhysiqueChange = (index: number, field: keyof PersonnePhysique, value: string | number | boolean) => {
    setPersonnesPhysiques(prev => {
      const newArray = [...prev];
      if (field === 'isGerant') {
        // When isGerant changes, also update the role field for backward compatibility
        newArray[index] = { 
          ...newArray[index], 
          [field]: Boolean(value),
          role: Boolean(value) ? 'gerant' : 'non'
        };
      } else {
        newArray[index] = { ...newArray[index], [field]: value };
      }
      return newArray;
    });
    onDataChange({ personnesPhysiques });
  };

  const handlePersonneMoraleChange = (index: number, field: string, value: any) => {
    setPersonnesMorales(prev => {
      const newArray = [...prev];
      if (field.includes('.')) {
        // Handle nested representant fields
        const [parent, child] = field.split('.');
        newArray[index] = {
          ...newArray[index],
          [parent]: { 
            ...(newArray[index][parent as keyof PersonneMorale] as Record<string, unknown>), 
            [child]: value 
          }
        };
      } else {
        newArray[index] = { ...newArray[index], [field]: value };
      }
      return newArray;
    });
    onDataChange({ personnesMorales });
  };

  const handleRoleChange = (value: string) => {
    setSelectedRole(value);
    onDataChange({ role: value });
  };

  const handlePresidentChange = (checked: boolean) => {
    setIsPresident(checked);
    onDataChange({ isPresident: checked });
  };

  const handleFileSelect = (index: number, type: 'physique' | 'morale', fileType: string, file: File) => {
    console.log('=== FILE SELECT DEBUG ===');
    console.log('Index:', index);
    console.log('Type:', type);
    console.log('FileType:', fileType);
    console.log('Selected file:', file);
    console.log('File name:', file.name);
    console.log('File size:', file.size);
    console.log('File type:', file.type);
    console.log('File instanceof File:', file instanceof File);
    
    if (type === 'physique') {
      setPersonnesPhysiques(prev => {
        const newArray = [...prev];
        newArray[index] = {
          ...newArray[index],
          files: {
            ...newArray[index].files,
            [fileType]: file
          }
        };
        return newArray;
      });
    } else {
      setPersonnesMorales(prev => {
        const newArray = [...prev];
        newArray[index] = {
          ...newArray[index],
          files: {
            ...newArray[index].files,
            [fileType]: file
          }
        };
        return newArray;
      });
    }
  };

  const handleFileRemove = (index: number, type: 'physique' | 'morale', fileType: string) => {
    if (type === 'physique') {
      setPersonnesPhysiques(prev => {
        const newArray = [...prev];
        const updatedFiles = { ...newArray[index].files };
        delete updatedFiles[fileType as keyof typeof updatedFiles];
        newArray[index] = {
          ...newArray[index],
          files: updatedFiles
        };
        return newArray;
      });
    } else {
      setPersonnesMorales(prev => {
        const newArray = [...prev];
        const updatedFiles = { ...newArray[index].files };
        delete updatedFiles[fileType as keyof typeof updatedFiles];
        newArray[index] = {
          ...newArray[index],
          files: updatedFiles
        };
        return newArray;
      });
    }
  };

  const handleSaveAll = async () => {
    // Validate demandeId is present
    if (!demandeId) {
      toast.error("Erreur: ID de demande manquant. Impossible de sauvegarder les données.");
      console.error("Missing demandeId when trying to save data");
      return;
    }

    console.log("Saving data with demandeId:", demandeId);

    try {
      // Optional: test database connection, but don't block saving if it fails
      try {
        const connectionTest = await testDatabaseConnection();
        if (!connectionTest) {
          console.warn("Database connection test failed, continuing to attempt save anyway");
          toast.error("Problème de connexion détecté, tentative d'enregistrement en cours...");
        }
      } catch (e) {
        console.warn("Database connection test threw an error, continuing anyway:", e);
      }

      // Get current user for debugging
      const currentUser = await getCurrentUser();
      console.log("Current user for save operation:", currentUser);

      // Test insert operation first (commented out since we fixed the role issue)
      // const testResult = await testInsertPersonnePhysique(demandeId);
      // console.log("Test insert result:", testResult);

      // Save capital social first
      await saveCapitalSocial(demandeId, capitalSocial);
      console.log("Capital social saved successfully");

      // Save personnes physiques
      for (let index = 0; index < personnesPhysiques.length; index++) {
        const personne = personnesPhysiques[index];
        
        // Validate required fields before saving
        if (!personne.nom || !personne.prenom) {
          toast.error(`Personne physique ${index + 1}: Nom et prénom sont obligatoires`);
          continue;
        }
        
        if (!personne.pourcentage || personne.pourcentage < 1 || personne.pourcentage > 100) {
          toast.error(`Personne physique ${index + 1}: Le pourcentage doit être entre 1 et 100`);
          continue;
        }
        
        if (!personne.nationalite || !personne.dateNaissance || !personne.lieuNaissance) {
          toast.error(`Personne physique ${index + 1}: Nationalité, date de naissance et lieu de naissance sont obligatoires`);
          continue;
        }
        
        if (!personne.typeIdentite || !personne.numeroIdentite || !personne.dateValidite) {
          toast.error(`Personne physique ${index + 1}: Informations de pièce d'identité obligatoires`);
          continue;
        }
        
        if (!personne.adressePostale) {
          toast.error(`Personne physique ${index + 1}: Adresse postale obligatoire`);
          continue;
        }
        
        // Map the data to match the service interface
        const personneData = {
          nom: personne.nom.trim(),
          prenom: personne.prenom.trim(),
          pourcentage: personne.pourcentage,
          nationalite: personne.nationalite.trim(),
          dateNaissance: personne.dateNaissance,
          lieuNaissance: personne.lieuNaissance.trim(),
          typeIdentite: personne.typeIdentite,
          numeroIdentite: personne.numeroIdentite.trim(),
          dateValidite: personne.dateValidite,
          adressePostale: personne.adressePostale.trim(),
          role: personne.isGerant ? 'gerant' : 'non' // Ensure exact match with DB constraint
        };

        // Validate role value
        const validRoles = ['president', 'directeur-general', 'autre', 'non', 'gerant'];
        if (!validRoles.includes(personneData.role)) {
          toast.error(`Personne physique ${index + 1}: Rôle invalide "${personneData.role}". Valeurs acceptées: ${validRoles.join(', ')}`);
          continue;
        }

        // Prepare files - convert FileWithPreview to File if needed
        const files: any = {};
        if (personne.files?.pieceIdentite) {
          files.pieceIdentite = personne.files.pieceIdentite instanceof File 
            ? personne.files.pieceIdentite 
            : personne.files.pieceIdentite;
        }
        if (personne.files?.justificatifDomicile) {
          files.justificatifDomicile = personne.files.justificatifDomicile instanceof File 
            ? personne.files.justificatifDomicile 
            : personne.files.justificatifDomicile;
        }

        console.log(`Saving personne physique ${index + 1}:`, personneData);
        console.log(`Original personne data:`, personne);
        console.log(`Role mapping: isGerant=${personne.isGerant} -> role=${personneData.role}`);
        
        try {
          await saveSarlPersonnePhysique(demandeId, personneData, files, currentUser?.id);
          // Remove individual success toast
          // toast.success(`Personne physique ${index + 1} enregistrée avec succès`);
        } catch (error) {
          console.error(`Error saving personne physique ${index + 1}:`, error);
          toast.error(`Erreur lors de l'enregistrement de la personne physique ${index + 1}: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
          // Continue with other records instead of stopping the entire process
        }
      }

      // Save personnes morales
      for (let index = 0; index < personnesMorales.length; index++) {
        const personne = personnesMorales[index];
        
        // Map the data to match the service interface
        const personneData = {
          nomSociete: personne.nomSociete,
          pourcentage: personne.pourcentage || 0,
          numeroRC: personne.numeroRC,
          activite: personne.activite,
          isPresident: personne.isPresident,
          representant: {
            nom: personne.representant.nom,
            prenom: personne.representant.prenom,
            nationalite: personne.representant.nationalite,
            dateNaissance: personne.representant.dateNaissance,
            lieuNaissance: personne.representant.lieuNaissance,
            typeIdentite: personne.representant.typeIdentite,
            numeroIdentite: personne.representant.numeroIdentite,
            dateValidite: personne.representant.dateValidite,
            adressePostale: personne.representant.adressePostale
          }
        };

        // Prepare files - convert FileWithPreview to File if needed
        const files: any = {};
        if (personne.files?.pieceIdentite) {
          files.pieceIdentite = personne.files.pieceIdentite instanceof File 
            ? personne.files.pieceIdentite 
            : personne.files.pieceIdentite;
        }
        if (personne.files?.registreCommerce) {
          files.registreCommerce = personne.files.registreCommerce instanceof File 
            ? personne.files.registreCommerce 
            : personne.files.registreCommerce;
        }
        if (personne.files?.statut) {
          files.statut = personne.files.statut instanceof File 
            ? personne.files.statut 
            : personne.files.statut;
        }

        console.log(`Saving personne morale ${index + 1}:`, personneData);
        await saveSarlPersonneMorale(demandeId, personneData, files);
        // Remove individual success toast
        // toast.success(`Personne morale ${index + 1} enregistrée avec succès`);
      }

      // Collect all data to pass to the parent component
      const allData = {
        capitalSocial,
        personnesPhysiques,
        personnesMorales
      };

      // Notify parent component about the data change
      onDataChange(allData);
      
      // Call the save callback if provided
      if (onSave) onSave();
      
      // Show only the specific success message requested
      toast.success("Les informations des associés sont bien enregistrées");
      
    } catch (error) {
      console.error("Error in handleSaveAll:", error);
      toast.error("Erreur lors de l'enregistrement. Veuillez réessayer.");
    }
  };

  return (
    <div className="space-y-8">
      {isLoading ? (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      ) : loadingError ? (
        <div className="bg-red-50 p-4 rounded-lg">
          <p className="text-red-700">{loadingError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            Réessayer
          </button>
        </div>
      ) : (
        <>
          {/* Capital Social Section */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Capital Social</h2>
            
            {/* Option to fill capital later */}
            <div className="mb-6 bg-gray-50 p-4 rounded-lg border">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    id="fillCapitalLater"
                    checked={fillCapitalLater}
                    onChange={(e) => handleFillCapitalLaterChoice(e.target.checked)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="fillCapitalLater" className="text-sm font-medium text-gray-900">
                    Renseigner plus tard
                  </label>
                </div>
                <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                  Optionnel
                </span>
              </div>
              <p className="mt-2 text-xs text-gray-500 ml-7">
                Vous pourrez définir le capital social ultérieurement dans le processus
              </p>
            </div>
            
            {!fillCapitalLater && (
              <div className="w-full max-w-md">
                <Label htmlFor="capital-social">Montant du capital social (MAD)</Label>
                <div className="relative mt-1">
                  <Input
                    id="capital-social"
                    type="text"
                    value={formatCapital(capitalSocial)}
                    onChange={handleCapitalChange}
                    className="pr-12 text-right"
                    placeholder="0"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none">
                    MAD
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {capitalSocial > 0 && `${capitalSocial.toLocaleString('fr-FR')} dirhams`}
                </p>
              </div>
            )}
          </div>

          {/* Personnes Physiques Section */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Personnes Physiques</h2>
            <div className="w-full max-w-md mb-6">
              <Label htmlFor="nombre-personnes-physiques">Nombre de personnes physiques</Label>
              <Input
                id="nombre-personnes-physiques"
                type="number"
                min="0"
                value={nombrePersonnesPhysiques}
                onChange={handlePersonnesPhysiquesChange}
                className="mt-1"
                placeholder="Nombre d'associés personnes physiques"
              />
            </div>

            {personnesPhysiques.map((personne, index) => (
              <Accordion type="single" collapsible className="mb-4" key={`physique-${index}`}>
                <AccordionItem value={`personne-physique-${index}`}>
                  <AccordionTrigger className="bg-gray-50 p-4 rounded-t-lg">
                    {personne.nom || personne.prenom ? 
                      `${personne.nom} ${personne.prenom}`.trim() : 
                      `Personne Physique ${index + 1}`
                    }
                  </AccordionTrigger>
                  <AccordionContent className="p-4 border border-gray-200 rounded-b-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Nom</Label>
                        <Input 
                          className="mt-1" 
                          placeholder="Nom"
                          value={personne.nom}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'nom', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Prénom</Label>
                        <Input 
                          className="mt-1" 
                          placeholder="Prénom"
                          value={personne.prenom}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'prenom', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Pourcentage des actions dans le capital (1 à 100%)</Label>
                        <Input 
                          type="number" 
                          min="1" 
                          max="100" 
                          className="mt-1" 
                          placeholder="Pourcentage" 
                          value={personne.pourcentage} 
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'pourcentage', parseInt(e.target.value))} 
                        />
                        {personne.pourcentage > 0 && capitalSocial > 0 && (
                          <p className="mt-1 text-sm text-green-600 font-medium">
                            = {formatCalculatedAmount(calculateAmountFromPercentage(personne.pourcentage, capitalSocial))}
                          </p>
                        )}
                      </div>
                      <div>
                        <Label>Nationalité</Label>
                        <Input 
                          className="mt-1" 
                          placeholder="Nationalité"
                          value={personne.nationalite}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'nationalite', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Date de naissance</Label>
                        <Input type="date" className="mt-1" value={personne.dateNaissance} onChange={(e) => handlePersonnePhysiqueChange(index, 'dateNaissance', e.target.value)} />
                      </div>
                      <div>
                        <Label>Lieu de naissance</Label>
                        <Input 
                          className="mt-1" 
                          placeholder="Lieu de naissance"
                          value={personne.lieuNaissance}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'lieuNaissance', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Type Pièce d'identité</Label>
                        <Select 
                          value={personne.typeIdentite}
                          onValueChange={(value) => handlePersonnePhysiqueChange(index, 'typeIdentite', value)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Sélectionnez le type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="passeport">Passeport</SelectItem>
                            <SelectItem value="cin">CIN</SelectItem>
                            <SelectItem value="carte-sejour">Carte de séjour</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Numéro de la pièce</Label>
                        <Input 
                          className="mt-1" 
                          placeholder="Numéro"
                          value={personne.numeroIdentite}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'numeroIdentite', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Date de fin de validité de la pièce jointe</Label>
                        <Input type="date" className="mt-1" value={personne.dateValidite} onChange={(e) => handlePersonnePhysiqueChange(index, 'dateValidite', e.target.value)} />
                      </div>
                      <div className="md:col-span-2">
                        <Label>Adresse postale</Label>
                        <Input 
                          className="mt-1" 
                          placeholder="Adresse complète"
                          value={personne.adressePostale}
                          onChange={(e) => handlePersonnePhysiqueChange(index, 'adressePostale', e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Pièce d'identité (PNG, JPG, PDF - Max 10MB)</Label>
                        {personne.existingFiles?.pieceIdentiteUrl && !personne.files?.pieceIdentite ? (
                          <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-8 w-8 text-green-600" />
                                <div>
                                  <p className="text-sm font-medium text-green-800">
                                    {getFileNameFromUrl(personne.existingFiles.pieceIdentiteUrl)}
                                  </p>
                                  <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  type="button"
                                  onClick={() => handleViewFile(personne.existingFiles!.pieceIdentiteUrl!, 'pieceIdentite', 'physique')}
                                  className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                >
                                  <Download className="h-3 w-3 mr-1" />
                                  Voir
                                </button>
                                <label
                                  htmlFor={`pieceIdentite-physique-${index}`}
                                  className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                >
                                  <Upload className="h-3 w-3 mr-1" />
                                  Remplacer
                                </label>
                              </div>
                            </div>
                            <input
                              id={`pieceIdentite-physique-${index}`}
                              name="pieceIdentite"
                              type="file"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleFileSelect(index, 'physique', 'pieceIdentite', file);
                                }
                              }}
                              accept=".jpg,.jpeg,.png,.pdf"
                            />
                          </div>
                        ) : personne.files?.pieceIdentite ? (
                          <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-8 w-8 text-blue-600" />
                                <div>
                                  <p className="text-sm font-medium text-blue-800">
                                    {personne.files.pieceIdentite.name}
                                  </p>
                                  <p className="text-xs text-blue-600">
                                    {Math.round(personne.files.pieceIdentite.size / 1024)} KB - Prêt à être téléchargé
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleFileRemove(index, 'physique', 'pieceIdentite')}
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
                                <label htmlFor={`pieceIdentite-physique-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                  <span>Télécharger un fichier</span>
                                  <input
                                    id={`pieceIdentite-physique-${index}`}
                                    name="pieceIdentite"
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleFileSelect(index, 'physique', 'pieceIdentite', file);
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
                        <Label>Justificatif de domicile</Label>
                        {personne.existingFiles?.justificatifDomicileUrl && !personne.files?.justificatifDomicile ? (
                          <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-8 w-8 text-green-600" />
                                <div>
                                  <p className="text-sm font-medium text-green-800">
                                    {getFileNameFromUrl(personne.existingFiles.justificatifDomicileUrl)}
                                  </p>
                                  <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  type="button"
                                  onClick={() => handleViewFile(personne.existingFiles!.justificatifDomicileUrl!, 'justificatifDomicile', 'physique')}
                                  className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                >
                                  <Download className="h-3 w-3 mr-1" />
                                  Voir
                                </button>
                                <label
                                  htmlFor={`justificatifDomicile-physique-${index}`}
                                  className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                >
                                  <Upload className="h-3 w-3 mr-1" />
                                  Remplacer
                                </label>
                              </div>
                            </div>
                            <input
                              id={`justificatifDomicile-physique-${index}`}
                              name="justificatifDomicile"
                              type="file"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleFileSelect(index, 'physique', 'justificatifDomicile', file);
                                }
                              }}
                              accept=".jpg,.jpeg,.png,.pdf"
                            />
                          </div>
                        ) : personne.files?.justificatifDomicile ? (
                          <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3">
                                <FileText className="h-8 w-8 text-blue-600" />
                                <div>
                                  <p className="text-sm font-medium text-blue-800">
                                    {personne.files.justificatifDomicile.name}
                                  </p>
                                  <p className="text-xs text-blue-600">
                                    {Math.round(personne.files.justificatifDomicile.size / 1024)} KB - Prêt à être téléchargé
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleFileRemove(index, 'physique', 'justificatifDomicile')}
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
                                <label htmlFor={`justificatifDomicile-physique-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                  <span>Télécharger un fichier</span>
                                  <input
                                    id={`justificatifDomicile-physique-${index}`}
                                    name="justificatifDomicile"
                                    type="file"
                                    className="sr-only"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        handleFileSelect(index, 'physique', 'justificatifDomicile', file);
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
                      <div className="md:col-span-2 space-y-4">
                        <Label className="text-base font-medium">Êtes-vous :</Label>
                        <div className="flex flex-col space-y-4 p-4 bg-gray-50 rounded-lg">
                          <Label htmlFor={`gerant-switch-${index}`} className="text-base font-medium">
                            Êtes-vous gérant ?
                          </Label>
                          <div className="flex items-center justify-center space-x-8 py-2">
                            <span className={`text-sm font-medium ${!personne.isGerant ? 'text-gray-900' : 'text-gray-500'}`}>
                              Non
                            </span>
                            <Switch
                              id={`gerant-switch-${index}`}
                              checked={personne.isGerant || false}
                              onCheckedChange={(checked) => handlePersonnePhysiqueChange(index, 'isGerant', checked)}
                              className="mx-4"
                            />
                            <span className={`text-sm font-medium ${personne.isGerant ? 'text-gray-900' : 'text-gray-500'}`}>
                              Oui
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ))}
          </div>

          {/* Personnes Morales Section */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Personnes Morales</h2>
            <div className="w-full max-w-md mb-6">
              <Label htmlFor="nombre-personnes-morales">Nombre de personnes morales</Label>
              <Input
                id="nombre-personnes-morales"
                type="number"
                min="0"
                value={nombrePersonnesMorales}
                onChange={handlePersonnesMoralesChange}
                className="mt-1"
                placeholder="Nombre d'associés personnes morales"
              />
            </div>

            {personnesMorales.map((personne, index) => (
              <Accordion type="single" collapsible className="mb-4" key={`morale-${index}`}>
                <AccordionItem value={`personne-morale-${index}`}>
                  <AccordionTrigger className="bg-gray-50 p-4 rounded-t-lg">
                    {personne.nomSociete ? 
                      personne.nomSociete : 
                      `Personne Morale ${index + 1}`
                    }
                  </AccordionTrigger>
                  <AccordionContent className="p-4 border border-gray-200 rounded-b-lg">
                    <div className="space-y-8">
                      {/* Informations Société Section */}
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <h2 className="text-xl font-semibold text-gray-900 mb-6">Informations Société</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Nom de la société</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Nom de la société"
                              value={personne.nomSociete}
                              onChange={(e) => handlePersonneMoraleChange(index, 'nomSociete', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Pourcentage des actions dans le capital (1 à 100%)</Label>
                            <Input 
                              type="number" 
                              min="1" 
                              max="100" 
                              className="mt-1" 
                              placeholder="Pourcentage" 
                              value={personne.pourcentage} 
                              onChange={(e) => handlePersonneMoraleChange(index, 'pourcentage', parseInt(e.target.value))} 
                            />
                            {personne.pourcentage > 0 && capitalSocial > 0 && (
                              <p className="mt-1 text-sm text-green-600 font-medium">
                                = {formatCalculatedAmount(calculateAmountFromPercentage(personne.pourcentage, capitalSocial))}
                              </p>
                            )}
                          </div>
                          <div>
                            <Label>Numéro de registre de commerce</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="RC"
                              value={personne.numeroRC}
                              onChange={(e) => handlePersonneMoraleChange(index, 'numeroRC', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Activité de la société</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Activité"
                              value={personne.activite}
                              onChange={(e) => handlePersonneMoraleChange(index, 'activite', e.target.value)}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <h3 className="font-medium text-gray-900 mb-2">Société mère</h3>
                          </div>
                          <div>
                            <Label>Extrait du registre de commerce de la société mère</Label>
                            {personne.existingFiles?.registreCommerceUrl && !personne.files?.registreCommerce ? (
                              <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <FileText className="h-8 w-8 text-green-600" />
                                    <div>
                                      <p className="text-sm font-medium text-green-800">
                                        {getFileNameFromUrl(personne.existingFiles.registreCommerceUrl)}
                                      </p>
                                      <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <button
                                      type="button"
                                      onClick={() => handleViewFile(personne.existingFiles!.registreCommerceUrl!, 'registreCommerce', 'morale')}
                                      className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                    >
                                      <Download className="h-3 w-3 mr-1" />
                                      Voir
                                    </button>
                                    <label
                                      htmlFor={`registreCommerce-morale-${index}`}
                                      className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                    >
                                      <Upload className="h-3 w-3 mr-1" />
                                      Remplacer
                                    </label>
                                  </div>
                                </div>
                                <input
                                  id={`registreCommerce-morale-${index}`}
                                  name="registreCommerce"
                                  type="file"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleFileSelect(index, 'morale', 'registreCommerce', file);
                                    }
                                  }}
                                  accept=".jpg,.jpeg,.png,.pdf"
                                />
                              </div>
                            ) : personne.files?.registreCommerce ? (
                              <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <FileText className="h-8 w-8 text-blue-600" />
                                    <div>
                                      <p className="text-sm font-medium text-blue-800">
                                        {personne.files.registreCommerce.name}
                                      </p>
                                      <p className="text-xs text-blue-600">
                                        {Math.round(personne.files.registreCommerce.size / 1024)} KB - Prêt à être téléchargé
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleFileRemove(index, 'morale', 'registreCommerce')}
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
                                    <label htmlFor={`registreCommerce-morale-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                      <span>Télécharger un fichier</span>
                                      <input
                                        id={`registreCommerce-morale-${index}`}
                                        name="registreCommerce"
                                        type="file"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleFileSelect(index, 'morale', 'registreCommerce', file);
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
                            <Label>Statut de la société mère</Label>
                            {personne.existingFiles?.statutUrl && !personne.files?.statut ? (
                              <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <FileText className="h-8 w-8 text-green-600" />
                                    <div>
                                      <p className="text-sm font-medium text-green-800">
                                        {getFileNameFromUrl(personne.existingFiles.statutUrl)}
                                      </p>
                                      <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <button
                                      type="button"
                                      onClick={() => handleViewFile(personne.existingFiles!.statutUrl!, 'statut', 'morale')}
                                      className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                    >
                                      <Download className="h-3 w-3 mr-1" />
                                      Voir
                                    </button>
                                    <label
                                      htmlFor={`statut-morale-${index}`}
                                      className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                    >
                                      <Upload className="h-3 w-3 mr-1" />
                                      Remplacer
                                    </label>
                                  </div>
                                </div>
                                <input
                                  id={`statut-morale-${index}`}
                                  name="statut"
                                  type="file"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleFileSelect(index, 'morale', 'statut', file);
                                    }
                                  }}
                                  accept=".jpg,.jpeg,.png,.pdf"
                                />
                              </div>
                            ) : personne.files?.statut ? (
                              <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <FileText className="h-8 w-8 text-blue-600" />
                                    <div>
                                      <p className="text-sm font-medium text-blue-800">
                                        {personne.files.statut.name}
                                      </p>
                                      <p className="text-xs text-blue-600">
                                        {Math.round(personne.files.statut.size / 1024)} KB - Prêt à être téléchargé
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleFileRemove(index, 'morale', 'statut')}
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
                                    <label htmlFor={`statut-morale-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                      <span>Télécharger un fichier</span>
                                      <input
                                        id={`statut-morale-${index}`}
                                        name="statut"
                                        type="file"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleFileSelect(index, 'morale', 'statut', file);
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
                          <div className="md:col-span-2">
                            <div className="flex flex-col space-y-4 p-4 bg-gray-50 rounded-lg">
                              <Label htmlFor="president-switch" className="text-base font-medium">
                                Êtes-vous Gérant ?
                              </Label>
                              <div className="flex items-center justify-center space-x-8 py-2">
                                <span className={`text-sm font-medium ${!personne.isPresident ? 'text-gray-900' : 'text-gray-500'}`}>
                                  Non
                                </span>
                                <Switch
                                  id="president-switch"
                                  checked={personne.isPresident}
                                  onCheckedChange={(checked) => handlePersonneMoraleChange(index, 'isPresident', checked)}
                                  className="mx-4"
                                />
                                <span className={`text-sm font-medium ${personne.isPresident ? 'text-gray-900' : 'text-gray-500'}`}>
                                  Oui
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Informations Représentant légal Section */}
                      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
                        <h2 className="text-xl font-semibold text-gray-900 mb-6">Informations Représentant légal</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Nom</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Nom"
                              value={personne.representant.nom}
                              onChange={(e) => handlePersonneMoraleChange(index, 'representant.nom', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Prénom</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Prénom"
                              value={personne.representant.prenom}
                              onChange={(e) => handlePersonneMoraleChange(index, 'representant.prenom', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Nationalité</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Nationalité"
                              value={personne.representant.nationalite}
                              onChange={(e) => handlePersonneMoraleChange(index, 'representant.nationalite', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Date de naissance</Label>
                            <Input type="date" className="mt-1" value={personne.representant.dateNaissance} onChange={(e) => handlePersonneMoraleChange(index, 'representant.dateNaissance', e.target.value)} />
                          </div>
                          <div>
                            <Label>Lieu de naissance</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Lieu de naissance"
                              value={personne.representant.lieuNaissance}
                              onChange={(e) => handlePersonneMoraleChange(index, 'representant.lieuNaissance', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Type Pièce d'identité</Label>
                            <Select 
                              value={personne.representant.typeIdentite}
                              onValueChange={(value) => handlePersonneMoraleChange(index, 'representant.typeIdentite', value)}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Sélectionnez le type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="passeport">Passeport</SelectItem>
                                <SelectItem value="cin">CIN</SelectItem>
                                <SelectItem value="carte-sejour">Carte de séjour</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Numéro de la pièce</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Numéro"
                              value={personne.representant.numeroIdentite}
                              onChange={(e) => handlePersonneMoraleChange(index, 'representant.numeroIdentite', e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Date de fin de validité de la pièce jointe</Label>
                            <Input type="date" className="mt-1" value={personne.representant.dateValidite} onChange={(e) => handlePersonneMoraleChange(index, 'representant.dateValidite', e.target.value)} />
                          </div>
                          <div className="md:col-span-2">
                            <Label>Adresse postale</Label>
                            <Input 
                              className="mt-1" 
                              placeholder="Adresse complète"
                              value={personne.representant.adressePostale}
                              onChange={(e) => handlePersonneMoraleChange(index, 'representant.adressePostale', e.target.value)}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <Label>Pièce d'identité du représentant légal (PNG, JPG, PDF - Max 10MB)</Label>
                            {personne.existingFiles?.pieceIdentiteUrl && !personne.files?.pieceIdentite ? (
                              <div className="mt-1 border-2 border-green-300 bg-green-50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <FileText className="h-8 w-8 text-green-600" />
                                    <div>
                                      <p className="text-sm font-medium text-green-800">
                                        {getFileNameFromUrl(personne.existingFiles.pieceIdentiteUrl)}
                                      </p>
                                      <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <button
                                      type="button"
                                      onClick={() => handleViewFile(personne.existingFiles!.pieceIdentiteUrl!, 'pieceIdentite', 'morale')}
                                      className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                                    >
                                      <Download className="h-3 w-3 mr-1" />
                                      Voir
                                    </button>
                                    <label
                                      htmlFor={`pieceIdentite-morale-${index}`}
                                      className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                                    >
                                      <Upload className="h-3 w-3 mr-1" />
                                      Remplacer
                                    </label>
                                  </div>
                                </div>
                                <input
                                  id={`pieceIdentite-morale-${index}`}
                                  name="pieceIdentite"
                                  type="file"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleFileSelect(index, 'morale', 'pieceIdentite', file);
                                    }
                                  }}
                                  accept=".jpg,.jpeg,.png,.pdf"
                            />
                          </div>
                            ) : personne.files?.pieceIdentite ? (
                              <div className="mt-1 border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <FileText className="h-8 w-8 text-blue-600" />
                                    <div>
                                      <p className="text-sm font-medium text-blue-800">
                                        {personne.files.pieceIdentite.name}
                                      </p>
                                      <p className="text-xs text-blue-600">
                                        {Math.round(personne.files.pieceIdentite.size / 1024)} KB - Prêt à être téléchargé
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleFileRemove(index, 'morale', 'pieceIdentite')}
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
                                    <label htmlFor={`pieceIdentite-morale-${index}`} className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                                      <span>Télécharger un fichier</span>
                                      <input
                                        id={`pieceIdentite-morale-${index}`}
                                        name="pieceIdentite"
                                        type="file"
                                        className="sr-only"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleFileSelect(index, 'morale', 'pieceIdentite', file);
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
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-4">
            <div className="flex space-x-3">
              <button
                onClick={onPrevious}
                className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Précédent
              </button>
              <button
                onClick={handleSaveAll}
                className="inline-flex items-center px-4 py-2 border shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border-blue-300"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                </svg>
                Enregistrer Étape 5
              </button>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={onCancel}
                className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Annuler Demande
              </button>
              <button
                onClick={onNext}
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Suivant
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default SarlStepFive; 