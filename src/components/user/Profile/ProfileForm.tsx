import React, { useState, useEffect } from 'react';
import { User } from '../../../utils/userService';
import FormInput from '../../Auth/FormInput';
import PhotoUpload from './PhotoUpload';
import { toast } from 'react-hot-toast';

export interface ExtendedUserProfile {
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  birth_date: string;
  birth_place: string;
  nationality: string;
  id_document_type: string;
  id_document_number: string;
  address: string;
  city: string;
  country: string;
  profile_photo?: string;
}

interface ProfileFormProps {
  user: User;
}

const ID_DOCUMENT_TYPES = [
  { value: 'passport', label: 'Passeport' },
  { value: 'id_card', label: 'Carte d\'identité' },
  { value: 'driving_license', label: 'Permis de conduire' },
  { value: 'residence_permit', label: 'Titre de séjour' }
];

const COUNTRIES = [
  'France', 'Belgique', 'Suisse', 'Canada', 'Maroc', 'Algérie', 'Tunisie',
  'Sénégal', 'Côte d\'Ivoire', 'Mali', 'Burkina Faso', 'Niger', 'Tchad',
  'République Démocratique du Congo', 'Cameroun', 'Madagascar', 'Maurice'
];

const ProfileForm: React.FC<ProfileFormProps> = ({ user }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<ExtendedUserProfile>>({});
  const [profile, setProfile] = useState<ExtendedUserProfile>({
    user_id: user.id || '',
    first_name: '',
    last_name: '',
    email: user.email || '',
    phone: '',
    birth_date: '',
    birth_place: '',
    nationality: '',
    id_document_type: '',
    id_document_number: '',
    address: '',
    city: '',
    country: 'France',
    profile_photo: ''
  });

  useEffect(() => {
    if (user.id) {
      loadProfile();
    }
  }, [user.id]);

  const loadProfile = async () => {
    try {
      setIsLoading(true);
      const { extendedProfileService } = await import('./profileService');
      const data = await extendedProfileService.getProfile(user.id || '');
      if (data) {
        setProfile(data);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      toast.error('Erreur lors du chargement du profil');
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<ExtendedUserProfile> = {};

    if (!profile.first_name.trim()) {
      newErrors.first_name = 'Le prénom est requis';
    }
    if (!profile.last_name.trim()) {
      newErrors.last_name = 'Le nom est requis';
    }
    if (!profile.email.trim()) {
      newErrors.email = 'L\'email est requis';
    }
    if (!profile.phone.trim()) {
      newErrors.phone = 'Le téléphone est requis';
    }
    if (!profile.birth_date) {
      newErrors.birth_date = 'La date de naissance est requise';
    }
    if (!profile.birth_place.trim()) {
      newErrors.birth_place = 'Le lieu de naissance est requis';
    }
    if (!profile.nationality.trim()) {
      newErrors.nationality = 'La nationalité est requise';
    }
    if (!profile.id_document_type) {
      newErrors.id_document_type = 'Le type de pièce d\'identité est requis';
    }
    if (!profile.id_document_number.trim()) {
      newErrors.id_document_number = 'Le numéro de pièce d\'identité est requis';
    }
    if (!profile.address.trim()) {
      newErrors.address = 'L\'adresse est requise';
    }
    if (!profile.city.trim()) {
      newErrors.city = 'La ville est requise';
    }
    if (!profile.country) {
      newErrors.country = 'Le pays est requis';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Veuillez corriger les erreurs dans le formulaire');
      return;
    }

    try {
      setIsLoading(true);
      const { extendedProfileService } = await import('./profileService');
      await extendedProfileService.updateProfile(profile);
      toast.success('Profil mis à jour avec succès');
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Erreur lors de la mise à jour du profil');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name as keyof ExtendedUserProfile]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined
      }));
    }
  };

  const handlePhotoChange = (photoUrl: string) => {
    setProfile(prev => ({
      ...prev,
      profile_photo: photoUrl
    }));
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Photo Section */}
        <div className="flex justify-center mb-6">
          <PhotoUpload
            currentPhoto={profile.profile_photo}
            onPhotoChange={handlePhotoChange}
            isLoading={isLoading}
            userId={user.id || ''}
          />
        </div>

        {/* Personal Information */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Informations Personnelles</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormInput
              id="first_name"
              name="first_name"
              label="Prénom"
              type="text"
              value={profile.first_name}
              onChange={handleChange}
              required
              error={errors.first_name}
            />

            <FormInput
              id="last_name"
              name="last_name"
              label="Nom"
              type="text"
              value={profile.last_name}
              onChange={handleChange}
              required
              error={errors.last_name}
            />

            <FormInput
              id="birth_date"
              name="birth_date"
              label="Date de naissance"
              type="date"
              value={profile.birth_date}
              onChange={handleChange}
              required
              error={errors.birth_date}
            />

            <FormInput
              id="birth_place"
              name="birth_place"
              label="Lieu de naissance"
              type="text"
              value={profile.birth_place}
              onChange={handleChange}
              required
              error={errors.birth_place}
            />

            <FormInput
              id="nationality"
              name="nationality"
              label="Nationalité"
              type="text"
              value={profile.nationality}
              onChange={handleChange}
              required
              error={errors.nationality}
            />
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Coordonnées</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormInput
              id="email"
              name="email"
              label="Email"
              type="email"
              value={profile.email}
              onChange={handleChange}
              required
              error={errors.email}
            />

            <FormInput
              id="phone"
              name="phone"
              label="Téléphone"
              type="tel"
              value={profile.phone}
              onChange={handleChange}
              required
              error={errors.phone}
            />
          </div>
        </div>

        {/* Identity Document */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Pièce d'Identité</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="mb-4 relative">
              <label htmlFor="id_document_type" className="block text-sm font-medium text-gray-700 mb-2">
                Type de pièce d'identité <span className="text-red-500">*</span>
              </label>
                              <select
                id="id_document_type"
                name="id_document_type"
                value={profile.id_document_type}
                onChange={handleChange}
                required
                className="w-full px-4 py-3 rounded-lg border bg-white/5 backdrop-blur-sm transition-all duration-300 ease-in-out border-gray-300 focus:border-blue-400 focus:shadow-sm focus:shadow-blue-300/20 outline-none"
              >
                <option value="">Sélectionner un type</option>
                {ID_DOCUMENT_TYPES.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              {errors.id_document_type && (
                <div className="text-red-500 text-xs mt-1 absolute -bottom-5 left-0 animate-fadeIn">
                  {errors.id_document_type}
                </div>
              )}
            </div>

            <FormInput
              id="id_document_number"
              name="id_document_number"
              label="Numéro de pièce d'identité"
              type="text"
              value={profile.id_document_number}
              onChange={handleChange}
              required
              error={errors.id_document_number}
            />
          </div>
        </div>

        {/* Address Information */}
        <div className="bg-white p-6 rounded-lg border border-gray-200">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Adresse</h2>
          <div className="grid grid-cols-1 gap-6">
            <FormInput
              id="address"
              name="address"
              label="Adresse complète"
              type="text"
              value={profile.address}
              onChange={handleChange}
              required
              error={errors.address}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormInput
                id="city"
                name="city"
                label="Ville"
                type="text"
                value={profile.city}
                onChange={handleChange}
                required
                error={errors.city}
              />

              <div className="mb-4 relative">
                <label htmlFor="country" className="block text-sm font-medium text-gray-700 mb-2">
                  Pays <span className="text-red-500">*</span>
                </label>
                <select
                  id="country"
                  name="country"
                  value={profile.country}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 rounded-lg border bg-white/5 backdrop-blur-sm transition-all duration-300 ease-in-out border-gray-300 focus:border-blue-400 focus:shadow-sm focus:shadow-blue-300/20 outline-none"
                >
                  {COUNTRIES.map(country => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
                {errors.country && (
                  <div className="text-red-500 text-xs mt-1 absolute -bottom-5 left-0 animate-fadeIn">
                    {errors.country}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-6">
          <button
            type="submit"
            disabled={isLoading}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 transition-colors duration-200 font-medium"
          >
            {isLoading ? 'Enregistrement...' : 'Enregistrer le Profil'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProfileForm; 