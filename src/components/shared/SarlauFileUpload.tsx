import React, { useState } from 'react';
import { Upload, X, Eye, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { sarlauFileHandler, SarlauFileType } from '../../services/sarlauFileHandler';

interface SarlauFileUploadProps {
  fileType: SarlauFileType;
  label: string;
  existingFileUrl?: string;
  onFileUploaded: (filePath: string) => void;
  onFileRemoved: () => void;
  userId: string;
  disabled?: boolean;
}

export const SarlauFileUpload: React.FC<SarlauFileUploadProps> = ({
  fileType,
  label,
  existingFileUrl,
  onFileUploaded,
  onFileRemoved,
  userId,
  disabled = false
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    const validation = sarlauFileHandler.validateFile(file);
    if (!validation.isValid) {
      setError(validation.error || 'Fichier invalide');
      return;
    }

    setSelectedFile(file);
    setError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError(null);

    try {
      const result = await sarlauFileHandler.uploadFile(selectedFile, fileType, userId);
      
      if (result.error) {
        setError(`Erreur lors de l'upload: ${result.error.message}`);
        return;
      }

      if (result.filePath) {
        setUploadedFilePath(result.filePath);
        onFileUploaded(result.filePath);
        setSelectedFile(null);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError('Erreur lors de l\'upload du fichier');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (uploadedFilePath) {
      // Delete from storage
      await sarlauFileHandler.deleteFile(uploadedFilePath, fileType);
      setUploadedFilePath(null);
    }
    
    setSelectedFile(null);
    setError(null);
    onFileRemoved();
  };

  const handleView = async () => {
    const filePath = uploadedFilePath || extractFilePathFromUrl(existingFileUrl);
    if (!filePath) return;

    try {
      const signedUrl = await sarlauFileHandler.getViewUrl(filePath, fileType);
      if (signedUrl) {
        window.open(signedUrl, '_blank');
      } else {
        setError('Impossible d\'ouvrir le fichier');
      }
    } catch (err) {
      console.error('Error viewing file:', err);
      setError('Erreur lors de l\'ouverture du fichier');
    }
  };

  const extractFilePathFromUrl = (url?: string): string => {
    if (!url) return '';
    // Extract filename from full URL (e.g., "https://...storage.../filename.pdf" -> "filename.pdf")
    return url.split('/').pop() || '';
  };

  // Check if we have an existing file or uploaded file
  const hasFile = uploadedFilePath || existingFileUrl;
  const fileName = uploadedFilePath 
    ? sarlauFileHandler.getFileNameFromUrl(uploadedFilePath)
    : existingFileUrl 
      ? sarlauFileHandler.getFileNameFromUrl(existingFileUrl)
      : '';

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-gray-700">
        {label}
      </label>

      {error && (
        <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-md">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Show uploaded or existing file */}
      {hasFile && !selectedFile && (
        <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileText className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-sm font-medium text-green-800">
                  {fileName}
                </p>
                <p className="text-xs text-green-600">
                  Fichier téléchargé
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleView}
                className="text-blue-600 hover:text-blue-800 p-1"
                title="Voir le fichier"
              >
                <Eye className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="text-red-600 hover:text-red-800 p-1"
                title="Supprimer le fichier"
                disabled={disabled}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Show selected file ready to upload */}
      {selectedFile && (
        <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileText className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm font-medium text-blue-800">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-blue-600">
                  {Math.round(selectedFile.size / 1024)} KB - Prêt à être téléchargé
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={handleUpload}
                disabled={uploading || disabled}
                className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading ? 'Upload...' : 'Télécharger'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                className="text-red-600 hover:text-red-800 p-1"
                disabled={disabled}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Show upload area when no file */}
      {!hasFile && !selectedFile && (
        <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md bg-white hover:border-blue-400 transition-colors">
          <div className="space-y-1 text-center">
            <Upload className="mx-auto h-12 w-12 text-gray-400" />
            <div className="flex text-sm text-gray-600">
              <label 
                htmlFor={`${fileType}-upload`} 
                className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
              >
                <span>Télécharger un fichier</span>
                <input
                  id={`${fileType}-upload`}
                  name={`${fileType}-upload`}
                  type="file"
                  className="sr-only"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileSelect}
                  disabled={disabled}
                />
              </label>
            </div>
            <p className="text-xs text-gray-500">
              PNG, JPG, PDF jusqu'à 10MB
            </p>
          </div>
        </div>
      )}

      {/* Show uploading state */}
      {uploading && (
        <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <div>
              <p className="text-sm font-medium text-blue-800">
                Upload en cours...
              </p>
              <p className="text-xs text-blue-600">
                {selectedFile?.name}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 