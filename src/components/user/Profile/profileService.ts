import { supabase } from '../../../utils/supabaseClient';
import { UserProfile, UserProfileInsert, UserProfileUpdate } from '../../../types/database';
import { ExtendedUserProfile } from './ProfileForm';

// Service for managing user profiles with Supabase
export class ExtendedProfileService {
  
  async getProfile(userId: string): Promise<ExtendedUserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No profile found, return null
          return null;
        }
        throw error;
      }

      if (!data) return null;

      // Transform database format to component format
      return {
        user_id: data.user_id,
        first_name: data.first_name || '',
        last_name: data.last_name || '',
        email: data.email || '',
        phone: data.phone || '',
        birth_date: data.birth_date || '',
        birth_place: data.birth_place || '',
        nationality: data.nationality || '',
        id_document_type: data.id_document_type || '',
        id_document_number: data.id_document_number || '',
        address: data.address || '',
        city: data.city || '',
        country: data.country || '',
        profile_photo: data.profile_photo || ''
      };
    } catch (error) {
      console.error('Error getting profile:', error);
      throw new Error('Erreur lors de la récupération du profil');
    }
  }

  async updateProfile(profile: ExtendedUserProfile): Promise<void> {
    try {
      // Check if profile exists
      const existingProfile = await this.getProfile(profile.user_id);
      
      const profileData: UserProfileInsert | UserProfileUpdate = {
        user_id: profile.user_id,
        first_name: profile.first_name,
        last_name: profile.last_name,
        email: profile.email,
        phone: profile.phone,
        birth_date: profile.birth_date || null,
        birth_place: profile.birth_place,
        nationality: profile.nationality,
        id_document_type: profile.id_document_type,
        id_document_number: profile.id_document_number,
        address: profile.address,
        city: profile.city,
        country: profile.country,
        profile_photo: profile.profile_photo || null
      };

      let result;
      if (existingProfile) {
        // Update existing profile
        result = await supabase
          .from('user_profiles')
          .update(profileData as UserProfileUpdate)
          .eq('user_id', profile.user_id);
      } else {
        // Insert new profile
        result = await supabase
          .from('user_profiles')
          .insert(profileData as UserProfileInsert);
      }

      if (result.error) {
        throw result.error;
      }

      console.log('Profile updated successfully:', profile);
    } catch (error) {
      console.error('Error updating profile:', error);
      throw new Error('Erreur lors de la mise à jour du profil');
    }
  }

  async uploadProfilePhoto(file: File, userId: string): Promise<string> {
    try {
      // Create a unique file name
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}_${Date.now()}.${fileExt}`;
      const filePath = `${userId}/${fileName}`;

      // Upload file to Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(filePath);

      return urlData.publicUrl;
    } catch (error) {
      console.error('Error uploading photo:', error);
      throw new Error('Erreur lors du téléchargement de la photo');
    }
  }

  async deleteProfile(userId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('user_profiles')
        .delete()
        .eq('user_id', userId);

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Error deleting profile:', error);
      throw new Error('Erreur lors de la suppression du profil');
    }
  }

  validateProfile(profile: ExtendedUserProfile): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!profile.first_name?.trim()) {
      errors.push('Le prénom est requis');
    }
    if (!profile.last_name?.trim()) {
      errors.push('Le nom est requis');
    }
    if (!profile.email?.trim()) {
      errors.push('L\'email est requis');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) {
      errors.push('L\'email n\'est pas valide');
    }
    if (!profile.phone?.trim()) {
      errors.push('Le téléphone est requis');
    }
    if (!profile.birth_date) {
      errors.push('La date de naissance est requise');
    }
    if (!profile.birth_place?.trim()) {
      errors.push('Le lieu de naissance est requis');
    }
    if (!profile.nationality?.trim()) {
      errors.push('La nationalité est requise');
    }
    if (!profile.id_document_type) {
      errors.push('Le type de pièce d\'identité est requis');
    }
    if (!profile.id_document_number?.trim()) {
      errors.push('Le numéro de pièce d\'identité est requis');
    }
    if (!profile.address?.trim()) {
      errors.push('L\'adresse est requise');
    }
    if (!profile.city?.trim()) {
      errors.push('La ville est requise');
    }
    if (!profile.country?.trim()) {
      errors.push('Le pays est requis');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Helper method to delete old profile photo when updating
  async deleteOldPhoto(photoUrl: string): Promise<void> {
    try {
      if (!photoUrl || !photoUrl.includes('profile-photos')) return;
      
      // Extract file path from URL
      const urlParts = photoUrl.split('/');
      const bucketIndex = urlParts.findIndex(part => part === 'profile-photos');
      if (bucketIndex === -1) return;
      
      const filePath = urlParts.slice(bucketIndex + 1).join('/');
      
      const { error } = await supabase.storage
        .from('profile-photos')
        .remove([filePath]);

      if (error) {
        console.warn('Could not delete old photo:', error);
      }
    } catch (error) {
      console.warn('Error deleting old photo:', error);
    }
  }
}

export const extendedProfileService = new ExtendedProfileService(); 