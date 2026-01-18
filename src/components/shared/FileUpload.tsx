import React, { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, X, FileText, Eye, Download, Trash2 } from 'lucide-react';
import { FileWithPreview } from '../../types/file';

interface FileUploadProps {
  onFileSelect: (file: FileWithPreview) => void;
  acceptedFileTypes?: string[];
  maxFileSize?: number; // in MB
  existingFile?: FileWithPreview; // New prop for existing file
  onFileDelete?: () => void; // Callback when file is deleted
  showFileActions?: boolean; // Whether to show view/download/delete actions
  label?: string; // Label for the file upload area
}

export const FileUpload: React.FC<FileUploadProps> = ({
  onFileSelect,
  acceptedFileTypes = ['image/png', 'image/jpeg', 'application/pdf'],
  maxFileSize = 10,
  existingFile,
  onFileDelete,
  showFileActions = true,
  label
}) => {
  const [file, setFile] = useState<FileWithPreview | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Initialize with the existing file if provided
  useEffect(() => {
    if (existingFile?.preview) {
      setFile(existingFile);
    }
  }, [existingFile]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const selectedFile = acceptedFiles[0];
    
    if (!selectedFile) return;

    // Check file type
    if (!acceptedFileTypes.includes(selectedFile.type)) {
      setError('Type de fichier non supporté');
      return;
    }

    // Check file size (convert MB to bytes)
    if (selectedFile.size > maxFileSize * 1024 * 1024) {
      setError(`La taille du fichier ne doit pas dépasser ${maxFileSize}MB`);
      return;
    }

    // Create a preview URL for the file
    const preview = URL.createObjectURL(selectedFile);
    
    // Create a FileWithPreview object by extending the File directly
    // This preserves all File properties and methods
    const fileWithPreview = selectedFile as FileWithPreview;
    fileWithPreview.preview = preview;

    setFile(fileWithPreview);
    setError(null);
    onFileSelect(fileWithPreview);
  }, [acceptedFileTypes, maxFileSize, onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedFileTypes.reduce((acc, type) => ({ ...acc, [type]: [] }), {}),
    maxSize: maxFileSize * 1024 * 1024,
    multiple: false
  });

  const removeFile = () => {
    setFile(null);
    setError(null);
    // Call onFileSelect with null or an empty object to clear the file
    onFileSelect({} as FileWithPreview);
    // Call the delete callback if provided
    if (onFileDelete) {
      onFileDelete();
    }
  };

  // Function to get the file name from a URL
  const getFileNameFromUrl = (url: string) => {
    try {
      const pathname = new URL(url).pathname;
      const segments = pathname.split('/');
      return segments[segments.length - 1];
    } catch (e) {
      return url.split('/').pop() || 'Fichier téléchargé';
    }
  };

  // Function to view/download the file
  const viewFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (file?.preview) {
      window.open(file.preview, '_blank');
    }
  };

  // Function to download the file
  const downloadFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (file?.preview) {
      const link = document.createElement('a');
      link.href = file.preview;
      link.download = file.name || getFileNameFromUrl(file.preview);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="w-full">
      {label && (
        <div className="text-sm font-medium mb-2 text-gray-700">{label}</div>
      )}
      
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-500'}
          ${error ? 'border-red-500 bg-red-50' : ''}
          ${file ? 'bg-gray-50' : ''}`}
      >
        <input {...getInputProps()} />
        
        {file ? (
          <div className="space-y-3">
            {/* File info */}
            <div className="flex items-center justify-center">
              <div className="flex items-center bg-white rounded-lg p-3 shadow-sm border">
                <FileText className="h-5 w-5 mr-3 text-blue-600" />
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                    {file.name || (file.preview ? getFileNameFromUrl(file.preview) : 'Fichier')}
                  </div>
                  <div className="text-xs text-gray-500">
                    {file.size ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Fichier uploadé'}
                  </div>
                </div>
              </div>
            </div>
            
            {/* Action buttons */}
            {showFileActions && (
              <div className="flex items-center justify-center space-x-2">
                <button
                  type="button"
                  onClick={viewFile}
                  className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 transition-colors"
                  title="Voir le fichier"
                >
                  <Eye className="h-3 w-3 mr-1" />
                  Voir
                </button>
                
                <button
                  type="button"
                  onClick={downloadFile}
                  className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 transition-colors"
                  title="Télécharger le fichier"
                >
                  <Download className="h-3 w-3 mr-1" />
                  Télécharger
                </button>
                
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile();
                  }}
                  className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 transition-colors"
                  title="Supprimer le fichier"
                >
                  <Trash2 className="h-3 w-3 mr-1" />
                  Supprimer
                </button>
              </div>
            )}
            
            <div className="text-xs text-gray-500">
              Cliquez pour remplacer le fichier
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <Upload className="h-8 w-8 mx-auto text-gray-400" />
            <div className="text-sm text-gray-600">
              {isDragActive ? (
                <p>Déposez le fichier ici</p>
              ) : (
                <p>
                  Glissez et déposez un fichier ici, ou cliquez pour sélectionner
                  <br />
                  <span className="text-xs text-gray-500">
                    {acceptedFileTypes.map(type => type.split('/')[1].toUpperCase()).join(', ')} - Max {maxFileSize}MB
                  </span>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      
      {error && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}; 