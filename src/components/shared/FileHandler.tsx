import React from 'react';
import { FileText, Upload, Download, X } from 'lucide-react';
import { stepSevenFileService } from '../../services/stepSevenFileService';

interface FileHandlerProps {
  existingFile?: { name: string; path: string };
  onFileSelect: (file: File) => void;
  onFileRemove: () => void;
  fileType: string;
  acceptedFileTypes?: string;
  maxSizeMB?: number;
  label?: string;
}

export const FileHandler: React.FC<FileHandlerProps> = ({
  existingFile,
  onFileSelect,
  onFileRemove,
  fileType,
  acceptedFileTypes = '.pdf,.jpg,.jpeg,.png',
  maxSizeMB = 5,
  label = 'Document'
}) => {
  // Handle file viewing
  const handleViewFile = async (filePath: string) => {
    try {
      const signedUrl = await stepSevenFileService.getViewUrl(filePath);
      
      if (!signedUrl) {
        console.error(`Erreur lors de l'accès au fichier ${fileType}. Le fichier n'existe peut-être plus.`);
        return;
      }
      
      window.open(signedUrl, '_blank');
    } catch (error) {
      console.error('Error viewing file:', error);
    }
  };

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      
      // Validate file size
      if (file.size > maxSizeMB * 1024 * 1024) {
        alert(`La taille du fichier ne doit pas dépasser ${maxSizeMB}MB`);
        return;
      }
      
      onFileSelect(file);
    }
  };

  // Get file name from path
  const getFileNameFromPath = (filePath: string): string => {
    const parts = filePath.split('/');
    const fileName = parts[parts.length - 1];
    // Remove user ID and timestamp prefix if present
    const cleanName = fileName.replace(/^\d+_\d+\./, '');
    return cleanName || 'Document téléchargé';
  };

  return (
    <div className="mt-4">
      <div className="mb-2 font-medium">{label}</div>
      {existingFile ? (
        // Show existing file
        <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileText className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm font-medium text-green-800">
                  {getFileNameFromPath(existingFile.path)}
                </p>
                <p className="text-xs text-green-600">Fichier déjà téléchargé</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => handleViewFile(existingFile.path)}
                className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
              >
                <Download className="h-3 w-3 mr-1" />
                Voir
              </button>
              <button
                type="button"
                onClick={onFileRemove}
                className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50"
              >
                <Upload className="h-3 w-3 mr-1" />
                Remplacer
              </button>
            </div>
          </div>
        </div>
      ) : (
        // Show upload area
        <label className="block w-full cursor-pointer bg-white border border-gray-300 rounded-lg p-4 hover:bg-gray-50 transition-colors text-center">
          <Upload className="h-6 w-6 mx-auto mb-2 text-gray-500" />
          <span className="text-sm text-gray-600 block mb-1">Cliquez ou glissez votre fichier ici</span>
          <span className="text-xs text-gray-500 block">PDF, JPG, PNG (max {maxSizeMB}MB)</span>
          <input
            type="file"
            className="hidden"
            accept={acceptedFileTypes}
            onChange={handleFileUpload}
          />
        </label>
      )}
    </div>
  );
}; 