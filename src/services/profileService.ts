import { supabase } from '../utils/supabaseClient';

export interface UserProfile {
  id?: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  address: string;
  email: string;
}

export const profileService = {
  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('wintime_user_profile')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return data;
  },

  async updateProfile(profile: UserProfile) {
    const { data, error } = await supabase
      .from('wintime_user_profile')
      .upsert({
        user_id: profile.user_id,
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone,
        address: profile.address,
        email: profile.email
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}; 