import React, { useState, useEffect } from 'react';
import { User } from '../../../../../utils/userService';
import { getUserDemandes } from '../../../../../services/demandeService';
import { saveComplementaryElements, getComplementaryElements, deleteComplementaryElement } from '../../../../../services/complementaryElementsService';
import { ArrowLeft, ArrowRight, Save, X, Plus, Trash2, AlertCircle, CheckCircle, FileText } from 'lucide-react';
import { FileHandler } from '../../../../shared/FileHandler';
import { stepSevenFileService } from '../../../../../services/stepSevenFileService';

interface ComplementaryElement {
  id: string;
  name: string;
  description: string;
  file?: File;
  filePath?: string;
  uploading?: boolean;
}

interface StepSevenProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onCancel: () => void;
  user: User;
  demandeId?: string;
}

const Step_seven: React.FC<StepSevenProps> = ({
  formData,
  setFormData,
  onNext,
  onPrevious,
  onCancel,
  onSave,
  user,
  demandeId
}) => {
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [deletingElementId, setDeletingElementId] = useState<string | null>(null);
  const [complementaryElements, setComplementaryElements] = useState<ComplementaryElement[]>(
    formData.complementaryElements || [{ id: Date.now().toString(), name: '', description: '' }]
  );
  const [accountingService, setAccountingService] = useState<boolean | undefined>(
    formData.accountingService
  );

  // Load complementary elements when component mounts
  useEffect(() => {
    const loadData = async () => {
      if (!user.id) {
        return;
      }

      setLoading(true);
      try {
        // Use demandeId prop if provided, otherwise find draft demande
        let finalDemandeId = demandeId;
        
        if (!finalDemandeId) {
          const { demandes } = await getUserDemandes(user.id);
          const draftDemande = demandes.find(d => d.status === 'draft');
          finalDemandeId = draftDemande?.id;
        }

        if (finalDemandeId) {
          // Load complementary elements from the database
          const { success, data, error } = await getComplementaryElements(finalDemandeId);

          if (success && data) {
            if (data.elements.length > 0) {
              // Transform database elements to component state
              const loadedElements = data.elements.map(element => ({
                id: element.id || Date.now().toString(),
                name: element.name,
                description: element.description,
                filePath: element.file_path
              }));
              setComplementaryElements(loadedElements);
            }

            // Set accounting service preference if it exists
            if (data.accountingService !== null) {
              setAccountingService(data.accountingService);
            }

            // Update formData
            setFormData({
              ...formData,
              complementaryElements: data.elements,
              accountingService: data.accountingService
            });
          } else if (error) {
            console.error('Error loading complementary elements:', error);
          }
        }
      } catch (err) {
        console.error('Error in loadData:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  // Update parent form data when local state changes
  useEffect(() => {
    setFormData({
      ...formData,
      complementaryElements,
      accountingService
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complementaryElements, accountingService]);

  const handleElementNameChange = (id: string, value: string) => {
    setComplementaryElements(prev => 
      prev.map(element => 
        element.id === id ? { ...element, name: value } : element
      )
    );
    setSaveSuccess(false);
  };

  const handleElementDescriptionChange = (id: string, value: string) => {
    setComplementaryElements(prev => 
      prev.map(element => 
        element.id === id ? { ...element, description: value } : element
      )
    );
    setSaveSuccess(false);
  };

  const handleFileSelect = (elementId: string, file: File) => {
    setComplementaryElements(prev => 
      prev.map(element => 
        element.id === elementId ? { ...element, file } : element
      )
    );
    setSaveSuccess(false);
  };

  const handleFileRemove = (elementId: string) => {
    setComplementaryElements(prev => 
      prev.map(element => 
        element.id === elementId ? { ...element, file: undefined, filePath: undefined } : element
      )
    );
    setSaveSuccess(false);
  };

  const addNewElement = () => {
    setComplementaryElements(prev => [
      ...prev,
      { id: Date.now().toString(), name: '', description: '', file: undefined }
    ]);
    setSaveSuccess(false);
  };

  const removeElement = async (id: string) => {
    if (complementaryElements.length <= 1) {
      return; // Don't remove the last element
    }

    const elementToRemove = complementaryElements.find(el => el.id === id);
    if (!elementToRemove) {
      return;
    }

    // Show confirmation dialog
    const elementName = elementToRemove.name || 'cet élément';
    const confirmed = window.confirm(
      `Êtes-vous sûr de vouloir supprimer "${elementName}" ? Cette action est irréversible.`
    );
    
    if (!confirmed) {
      return;
    }

    try {
      setDeletingElementId(id);
      setError(null);

      // If the element has a database ID, delete it from the database
      // Database IDs are UUIDs (contain hyphens) vs timestamp IDs (only numbers)
      const isTemporaryId = /^\d+$/.test(elementToRemove.id);
      
      if (elementToRemove.id && !isTemporaryId) {
        console.log('Deleting element from database:', elementToRemove.id);
        const { success, error } = await deleteComplementaryElement(elementToRemove.id);
        
        if (!success) {
          console.error('Error deleting element from database:', error);
          setError('Erreur lors de la suppression de l\'élément de la base de données');
          return;
        }
      }

      // If the element has a file, delete it from storage
      if (elementToRemove.filePath) {
        console.log('Deleting file from storage:', elementToRemove.filePath);
        const deleteResult = await stepSevenFileService.deleteFile(elementToRemove.filePath);
        
        if (deleteResult.error) {
          console.error('Error deleting file from storage:', deleteResult.error);
          // Don't stop the process if file deletion fails, as the file might not exist
        }
      }

      // Remove from local state
      setComplementaryElements(prev => prev.filter(element => element.id !== id));
      setSaveSuccess(false);
      
      console.log('Element successfully removed');
    } catch (err) {
      console.error('Error removing element:', err);
      setError('Erreur lors de la suppression de l\'élément');
    } finally {
      setDeletingElementId(null);
    }
  };

  const handleAccountingServiceChoice = (wantsService: boolean) => {
    setAccountingService(wantsService);
    setSaveSuccess(false);
  };

  // Helper function to get filename from file path
  const getFileNameFromPath = (filePath: string): string => {
    if (!filePath) return 'Document téléchargé';
    const fileName = filePath.split('/').pop() || 'Document téléchargé';
    // Remove timestamp prefix if present (e.g., "1234567890-filename.pdf" -> "filename.pdf")
    const cleanName = fileName.replace(/^\d+-/, '');
    return cleanName || 'Document téléchargé';
  };

  const saveToDatabase = async () => {
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      if (!user.id) {
        setError('ID utilisateur non défini');
        setSaving(false);
        return;
      }

      // Use demandeId prop if provided, otherwise find draft demande
      let finalDemandeId = demandeId;
      
      if (!finalDemandeId) {
        const { demandes } = await getUserDemandes(user.id);
        const draftDemande = demandes.find(d => d.status === 'draft');
        finalDemandeId = draftDemande?.id;
      }

      if (finalDemandeId) {
        // Process each element and upload files
        const elementsToSave = [];
        
        for (const element of complementaryElements) {
          const elementToSave = {
            name: element.name,
            description: element.description,
            file_path: element.filePath || ''
          };
          
          // Upload new file if exists
          if (element.file && element.file instanceof File) {
            console.log('Uploading file for element:', element.name);
            
            // Set uploading state for this element
            setComplementaryElements(prev => 
              prev.map(el => 
                el.id === element.id ? { ...el, uploading: true } : el
              )
            );
            
            const uploadResult = await stepSevenFileService.uploadFile(element.file, user.id);
            
            if (uploadResult.error) {
              // Reset uploading state on error
              setComplementaryElements(prev => 
                prev.map(el => 
                  el.id === element.id ? { ...el, uploading: false } : el
                )
              );
              setError(`Erreur lors de l'upload du fichier pour "${element.name}": ${uploadResult.error.message}`);
              setSaving(false);
              return;
            }
            
            if (uploadResult.filePath) {
              elementToSave.file_path = uploadResult.filePath;
              console.log('File uploaded successfully:', uploadResult.filePath);
              
              // Update the local state to reflect the uploaded file
              setComplementaryElements(prev => 
                prev.map(el => 
                  el.id === element.id 
                    ? { ...el, filePath: uploadResult.filePath, file: undefined, uploading: false }
                    : el
                )
              );
            }
          }
          
          elementsToSave.push(elementToSave);
        }

        // Check if accounting service is defined
        if (accountingService === undefined) {
          setError('Veuillez indiquer si vous souhaitez obtenir une proposition d\'un expert-comptable');
          setSaving(false);
          return;
        }

        // Save using our service
        const { success, error } = await saveComplementaryElements(
          finalDemandeId,
          elementsToSave,
          accountingService
        );
        
        if (!success) {
          console.error('Error saving complementary elements:', error);
          setError('Une erreur est survenue lors de l\'enregistrement');
          setSaving(false);
          return;
        }
        
        console.log('Complementary elements saved successfully');
        setSaveSuccess(true);
      } else {
        setError('Aucune demande en cours trouvée');
        setSaving(false);
        return;
      }
    } catch (err) {
      console.error('Error saving step 7:', err);
      setError('Une erreur est survenue lors de l\'enregistrement de vos informations');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    saveToDatabase();
    onSave();
  };

  const handleNextClick = async () => {
    await saveToDatabase();
    if (!error) {
      onNext();
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold text-gray-900">Éléments Complémentaires</h2>
      
      {loading && (
        <div className="flex justify-center items-center p-4">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      )}
      
      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-md flex items-start">
          <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 mr-3 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {saveSuccess && (
        <div className="p-4 bg-green-50 text-green-700 rounded-md flex items-start">
          <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
          <p>Vos informations ont été enregistrées avec succès.</p>
        </div>
      )}
      
      {!loading && (
        <div className="space-y-8">
          {/* Question 1: Complementary Elements */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Souhaitez-vous rajouter des éléments complémentaires ?
            </h3>
            
            <div className="space-y-6">
              {complementaryElements.map((element, index) => (
                <div key={element.id} className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="font-medium text-gray-900">Élément {index + 1}</h4>
                    
                    {complementaryElements.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeElement(element.id)}
                        disabled={deletingElementId === element.id}
                        className="text-red-600 hover:text-red-800 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {deletingElementId === element.id ? (
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-red-600"></div>
                        ) : (
                          <Trash2 className="h-5 w-5" />
                        )}
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-4">
                    <div>
                      <label htmlFor={`element-name-${element.id}`} className="block text-sm font-medium text-gray-700 mb-1">
                        Nom
                      </label>
                      <input
                        type="text"
                        id={`element-name-${element.id}`}
                        value={element.name}
                        onChange={(e) => handleElementNameChange(element.id, e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Nom de l'élément"
                      />
                    </div>
                    
                    <div>
                      <label htmlFor={`element-desc-${element.id}`} className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        id={`element-desc-${element.id}`}
                        value={element.description}
                        onChange={(e) => handleElementDescriptionChange(element.id, e.target.value)}
                        rows={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Description de l'élément"
                      />
                    </div>
                    
                    {element.uploading ? (
                      <div className="mt-4">
                        <div className="mb-2 font-medium">Document justificatif</div>
                        <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                          <div className="flex items-center space-x-3">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                            <div>
                              <p className="text-sm font-medium text-blue-800">
                                Upload en cours...
                              </p>
                              <p className="text-xs text-blue-600">
                                {element.file?.name}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : element.file ? (
                      <div className="mt-4">
                        <div className="mb-2 font-medium">Document justificatif</div>
                        <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <FileText className="h-8 w-8 text-blue-600" />
                              <div>
                                <p className="text-sm font-medium text-blue-800">
                                  {element.file.name}
                                </p>
                                <p className="text-xs text-blue-600">
                                  {Math.round(element.file.size / 1024)} KB - Prêt à être téléchargé
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleFileRemove(element.id)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <FileHandler
                        existingFile={(element.filePath && !element.file) ? { 
                          name: getFileNameFromPath(element.filePath), 
                          path: element.filePath 
                        } : undefined}
                        onFileSelect={(file) => handleFileSelect(element.id, file)}
                        onFileRemove={() => handleFileRemove(element.id)}
                        fileType={`element-${index + 1}`}
                        label="Document justificatif"
                        maxSizeMB={5}
                        acceptedFileTypes=".pdf,.jpg,.jpeg,.png"
                      />
                    )}
                  </div>
                </div>
              ))}
              
              <button
                type="button"
                onClick={addNewElement}
                className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-blue-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Plus className="h-4 w-4 mr-2" />
                Ajouter un élément
              </button>
            </div>
          </div>
          
          {/* Question 2: Accounting Service */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Souhaitez-vous obtenir une proposition d'un expert-comptable pour la tenue comptable ?
            </h3>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div 
                onClick={() => handleAccountingServiceChoice(true)}
                className={`
                  cursor-pointer rounded-lg p-4 transition-all duration-200
                  ${accountingService === true 
                    ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                    : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                  }
                `}
              >
                <div className="flex items-center justify-center">
                  <div className={`
                    p-2 rounded-full mr-3
                    ${accountingService === true ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                  `}>
                    <div className="relative w-5 h-5 flex items-center justify-center">
                      <div className={`absolute w-5 h-5 rounded-full border-2 ${accountingService === true ? 'border-blue-600' : 'border-gray-400'}`}></div>
                      {accountingService === true && <div className="absolute w-3 h-3 rounded-full bg-blue-600"></div>}
                    </div>
                  </div>
                  <div className="font-medium text-gray-900">Oui</div>
                </div>
              </div>
              
              <div 
                onClick={() => handleAccountingServiceChoice(false)}
                className={`
                  cursor-pointer rounded-lg p-4 transition-all duration-200
                  ${accountingService === false 
                    ? 'bg-blue-100 border-2 border-blue-500 shadow-md' 
                    : 'bg-white border-2 border-gray-200 hover:border-blue-200 hover:shadow-md'
                  }
                `}
              >
                <div className="flex items-center justify-center">
                  <div className={`
                    p-2 rounded-full mr-3
                    ${accountingService === false ? 'text-blue-600 bg-white' : 'text-gray-500 bg-gray-50'}
                  `}>
                    <div className="relative w-5 h-5 flex items-center justify-center">
                      <div className={`absolute w-5 h-5 rounded-full border-2 ${accountingService === false ? 'border-blue-600' : 'border-gray-400'}`}></div>
                      {accountingService === false && <div className="absolute w-3 h-3 rounded-full bg-blue-600"></div>}
                    </div>
                  </div>
                  <div className="font-medium text-gray-900">Non</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom action buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Précédent
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className={`inline-flex items-center px-4 py-2 border shadow-sm text-sm font-medium rounded-md 
              ${(saving || loading) ? 'opacity-70 cursor-not-allowed' : ''} 
              text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border-blue-300`}
          >
            {saving ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Enregistrement...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Enregistrer Étape 7
              </>
            )}
          </button>
        </div>

        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            <X className="h-4 w-4 mr-2" />
            Annuler Demande
          </button>
          <button
            type="button"
            onClick={handleNextClick}
            disabled={saving || loading || accountingService === undefined}
            className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Suivant
            <ArrowRight className="h-4 w-4 ml-2" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Step_seven; 