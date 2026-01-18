import React, { useState, useRef } from 'react';
import { Camera, Upload, X, User } from 'lucide-react';
import { extendedProfileService } from './profileService';

interface PhotoUploadProps {
  currentPhoto?: string;
  onPhotoChange: (photoUrl: string) => void;
  isLoading?: boolean;
  userId: string;
}

const PhotoUpload: React.FC<PhotoUploadProps> = ({
  currentPhoto,
  onPhotoChange,
  isLoading = false,
  userId
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Veuillez sélectionner un fichier image valide');
      return;
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('La taille du fichier ne doit pas dépasser 5MB');
      return;
    }

    uploadPhoto(file);
  };

  const uploadPhoto = async (file: File) => {
    setIsUploading(true);
    
    try {
      // Create a preview URL for immediate display
      const previewUrl = URL.createObjectURL(file);
      onPhotoChange(previewUrl);

      // Delete old photo if exists
      if (currentPhoto && currentPhoto !== previewUrl) {
        await extendedProfileService.deleteOldPhoto(currentPhoto);
      }

      // Upload to Supabase
      const uploadedUrl = await extendedProfileService.uploadProfilePhoto(file, userId);
      
      // Update with the real URL
      onPhotoChange(uploadedUrl);
      
      // Clean up the preview URL
      URL.revokeObjectURL(previewUrl);
      
    } catch (error) {
      console.error('Error uploading photo:', error);
      alert('Erreur lors du téléchargement de la photo');
      // Revert to the previous photo on error
      onPhotoChange(currentPhoto || '');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleRemovePhoto = async () => {
    // Delete the photo from storage if it's a real uploaded photo
    if (currentPhoto && currentPhoto.includes('profile-photos')) {
      try {
        await extendedProfileService.deleteOldPhoto(currentPhoto);
      } catch (error) {
        console.warn('Could not delete photo from storage:', error);
      }
    }
    
    onPhotoChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col items-center space-y-4">
      {/* Photo Display/Upload Area */}
      <div
        className={`
          relative w-32 h-32 rounded-full border-4 transition-all duration-300 cursor-pointer
          ${isDragging 
            ? 'border-blue-400 border-dashed bg-blue-50' 
            : currentPhoto 
              ? 'border-blue-300 hover:border-blue-400' 
              : 'border-gray-300 border-dashed hover:border-blue-400 bg-gray-50 hover:bg-blue-50'
          }
          ${isUploading || isLoading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={!isUploading && !isLoading ? openFileDialog : undefined}
      >
        {currentPhoto ? (
          <>
            <img
              src={currentPhoto}
              alt="Photo de profil"
              className="w-full h-full rounded-full object-cover"
            />
            {!isUploading && !isLoading && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemovePhoto();
                }}
                className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors shadow-lg"
              >
                <X size={16} />
              </button>
            )}
          </>
        ) : (
          <div className="w-full h-full rounded-full flex flex-col items-center justify-center">
            {isUploading ? (
              <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full"></div>
            ) : (
              <>
                <User size={32} className="text-gray-400 mb-2" />
                <div className="text-xs text-gray-500 text-center px-2">
                  Cliquez ou glissez une photo
                </div>
              </>
            )}
          </div>
        )}

        {/* Camera Icon Overlay */}
        {currentPhoto && !isUploading && !isLoading && (
          <div className="absolute inset-0 rounded-full bg-black bg-opacity-50 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
            <Camera size={24} className="text-white" />
          </div>
        )}
      </div>

      {/* Upload Progress */}
      {isUploading && (
        <div className="text-sm text-gray-600">
          Téléchargement en cours...
        </div>
      )}

      {/* Upload Buttons */}
      <div className="flex space-x-3">
        <button
          type="button"
          onClick={openFileDialog}
          disabled={isUploading || isLoading}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          <Upload size={16} />
          <span>{currentPhoto ? 'Changer' : 'Ajouter'}</span>
        </button>

        {currentPhoto && (
          <button
            type="button"
            onClick={handleRemovePhoto}
            disabled={isUploading || isLoading}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
          >
            Supprimer
          </button>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInput}
        className="hidden"
      />

      {/* Upload Instructions */}
      <div className="text-xs text-gray-500 text-center max-w-xs">
        <p>Formats supportés: JPG, PNG, GIF</p>
        <p>Taille maximale: 5MB</p>
      </div>
    </div>
  );
};

export default PhotoUpload; 