import { supabase } from './supabaseClient';
import { PostgrestError } from '@supabase/supabase-js';

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
  role: 'admin' | 'user' | 'Assistant';
  profileImageUrl?: string;
  createdAt?: Date;
  emailVerified?: boolean;
}

export interface AuthResponse {
  user?: User | null;
  error?: PostgrestError | Error | null;
  needsEmailConfirmation?: boolean;
  message?: string;
}

export const userService = {
  async register(userData: Omit<User, 'id' | 'createdAt' | 'emailVerified'>, password: string): Promise<AuthResponse> {
    try {
      // Use Supabase Auth for registration with email confirmation
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: password,
        options: {
          emailRedirectTo: `${window.location.origin}/email-confirmed`,
          data: {
            first_name: userData.firstName,
            last_name: userData.lastName,
            phone: userData.phone,
            address: userData.address,
            role: userData.role || 'user'
          }
        }
      });

      if (authError) {
        return { error: authError };
      }

      if (authData.user && !authData.user.email_confirmed_at) {
        return {
          user: null,
          needsEmailConfirmation: true,
          error: null
        };
      }

      // If user is created and confirmed, create profile
      if (authData.user) {
        const profileData = {
          id: authData.user.id,
          email: authData.user.email!,
          first_name: userData.firstName,
          last_name: userData.lastName,
          phone: userData.phone,
          address: userData.address,
          role: userData.role || 'user',
          created_at: new Date().toISOString()
        };

        const { error: profileError } = await supabase
          .from('users')
          .insert([profileData]);

        if (profileError) {
          console.warn('Profile creation failed:', profileError);
        }

        const user: User = {
          id: authData.user.id,
          email: authData.user.email!,
          firstName: userData.firstName,
          lastName: userData.lastName,
          phone: userData.phone,
          address: userData.address,
          role: userData.role || 'user',
          emailVerified: !!authData.user.email_confirmed_at,
          createdAt: new Date()
        };

        return { user };
      }

      return { user: null };
    } catch (error) {
      return { error: error as Error };
    }
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      console.log('Attempting login with:', email);
      
      // First, try to authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      // If Supabase Auth succeeds, use it
      if (!authError && authData.user) {
        console.log('Supabase Auth login successful');
        
        // Check if email is confirmed (skip for admin)
        if (!authData.user.email_confirmed_at && authData.user.email !== 'admin@wintime.com') {
          return {
            error: new Error('Veuillez confirmer votre email avant de vous connecter'),
            needsEmailConfirmation: true
          };
        }

        // Get user profile from database
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', authData.user.id)
          .single();

        // If no profile exists in custom users table, create one
        if (profileError && profileError.code === 'PGRST116') {
          const newUserData = {
            id: authData.user.id,
            email: authData.user.email!,
            first_name: authData.user.user_metadata?.first_name || authData.user.user_metadata?.full_name?.split(' ')[0] || '',
            last_name: authData.user.user_metadata?.last_name || authData.user.user_metadata?.full_name?.split(' ').slice(1).join(' ') || '',
            phone: authData.user.user_metadata?.phone || '',
            address: '',
            role: 'user',
            profile_image_url: authData.user.user_metadata?.avatar_url || '',
            password: '', // Not needed for OAuth users
            created_at: new Date().toISOString()
          };

          const { error: createError } = await supabase
            .from('users')
            .insert([newUserData]);

          if (createError) {
            console.warn('Failed to create user profile:', createError);
          }

          // Use the new user data
          const user: User = {
            id: authData.user.id,
            email: authData.user.email!,
            firstName: newUserData.first_name,
            lastName: newUserData.last_name,
            phone: newUserData.phone,
            address: newUserData.address,
            role: newUserData.role as 'admin' | 'user' | 'Assistant',
            profileImageUrl: newUserData.profile_image_url,
            emailVerified: !!authData.user.email_confirmed_at,
            createdAt: new Date(authData.user.created_at)
          };

          return { user };
        }

        // Create user object from existing profile with validated role
        const profileRole = profileData?.role || authData.user.user_metadata?.role || 'user';
        const validatedRole = (['admin', 'user', 'Assistant'].includes(profileRole) 
          ? profileRole 
          : 'user') as 'admin' | 'user' | 'Assistant';
        
        // Ensure role is saved in database if it's missing or invalid
        if (!profileData?.role || !['admin', 'user', 'Assistant'].includes(profileData.role)) {
          await supabase
            .from('users')
            .update({ role: validatedRole })
            .eq('id', authData.user.id);
        }
        
        const user: User = {
          id: authData.user.id,
          email: authData.user.email!,
          firstName: profileData?.first_name || authData.user.user_metadata?.first_name || '',
          lastName: profileData?.last_name || authData.user.user_metadata?.last_name || '',
          phone: profileData?.phone || authData.user.user_metadata?.phone || '',
          address: profileData?.address || authData.user.user_metadata?.address || '',
          role: validatedRole,
          profileImageUrl: profileData?.profile_image_url || authData.user.user_metadata?.avatar_url,
          emailVerified: !!authData.user.email_confirmed_at,
          createdAt: new Date(authData.user.created_at)
        };
        
        console.log('Supabase Auth user login successful:', { 
          email: user.email, 
          role: user.role, 
          id: user.id 
        });
        return { user };
      }

      // If Supabase Auth fails, try with custom users table (legacy support)
      console.log('Supabase Auth failed, trying custom users table...');
      
      const { data: customUser, error: customError } = await supabase
        .from('users')
        .select('*')
        .eq('email', email)
        .single();

      if (customError || !customUser) {
        console.log('No user found in custom users table:', customError);
        return {
          error: new Error('Email ou mot de passe incorrect')
        };
      }

      // Check password against custom users table
      // Passwords might be stored as base64, plain text (for migration), or empty for OAuth users
      let passwordMatches = false;
      
      if (!customUser.password || customUser.password === '') {
        // OAuth user or user without password - try Supabase Auth with email only
        console.log('User has no password in custom table, attempting Supabase Auth...');
      } else {
        // Try base64 comparison first (legacy format)
        const hashedPassword = btoa(password);
        if (customUser.password === hashedPassword) {
          passwordMatches = true;
        } else {
          // If base64 doesn't match, try direct comparison (for plain text passwords during migration)
          // Note: This is less secure but needed for backward compatibility
          if (customUser.password === password) {
            passwordMatches = true;
            console.warn('Password matched as plain text - consider migrating to hashed passwords');
          }
        }
      }

      if (!passwordMatches && customUser.password) {
        console.log('Password does not match in custom users table');
        return {
          error: new Error('Email ou mot de passe incorrect')
        };
      }

      // Validate role exists and is valid
      const userRole = customUser.role || 'user';
      if (!['admin', 'user', 'Assistant'].includes(userRole)) {
        console.warn(`Invalid role found: ${userRole}, defaulting to 'user'`);
        // Update the role in database to 'user' if invalid
        await supabase
          .from('users')
          .update({ role: 'user' })
          .eq('id', customUser.id);
      }

      console.log('Custom users table login successful');

      // Try to create/sync this user with Supabase Auth for future logins
      // This ensures we have a proper session
      let supabaseSessionCreated = false;
      try {
        console.log('Attempting to create Supabase Auth session...');
        
        // First, try to sign in with Supabase Auth (user might already exist)
        if (customUser.password && customUser.password !== '') {
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password
          });
          
          if (!signInError && signInData.user) {
            console.log('Successfully signed in with Supabase Auth');
            supabaseSessionCreated = true;
            
            // Update the custom user ID if different
            if (signInData.user.id !== customUser.id) {
              await supabase
                .from('users')
                .update({ id: signInData.user.id })
                .eq('email', email);
              customUser.id = signInData.user.id;
            }
          } else {
            // User doesn't exist in Supabase Auth, try to create them
            console.log('User not found in Supabase Auth, attempting to create...');
            const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
              email: customUser.email,
              password: password,
              options: {
                emailRedirectTo: `${window.location.origin}/email-confirmed`,
                data: {
                  first_name: customUser.first_name,
                  last_name: customUser.last_name,
                  phone: customUser.phone,
                  address: customUser.address,
                  role: userRole
                }
              }
            });

            if (!signUpError && signUpData.user) {
              console.log('User successfully created in Supabase Auth');
              supabaseSessionCreated = true;
              
              // Update the custom users table with the new Supabase Auth ID if different
              if (signUpData.user.id !== customUser.id) {
                await supabase
                  .from('users')
                  .update({ id: signUpData.user.id })
                  .eq('email', email);
                customUser.id = signUpData.user.id;
              }
              
              // For new signups, we need to confirm email or bypass for admin/user roles
              if (userRole === 'admin' || userRole === 'user') {
                // Try to sign in again after creation
                const { data: retrySignIn, error: retryError } = await supabase.auth.signInWithPassword({
                  email,
                  password
                });
                if (!retryError && retrySignIn.user) {
                  supabaseSessionCreated = true;
                }
              }
            } else if (signUpError) {
              console.log('Could not create user in Supabase Auth:', signUpError.message);
              // Continue with custom auth - user exists in custom table
            }
          }
        }
      } catch (err) {
        console.warn('Failed to migrate/sync user to Supabase Auth:', err);
        // Continue with custom authentication regardless
      }
      
      if (!supabaseSessionCreated) {
        console.log('No Supabase Auth session created, using custom authentication');
      }

      // Return user from custom table with validated role
      const validatedRole = (['admin', 'user', 'Assistant'].includes(userRole) 
        ? userRole 
        : 'user') as 'admin' | 'user' | 'Assistant';
      
      const user: User = {
        id: customUser.id,
        email: customUser.email,
        firstName: customUser.first_name || '',
        lastName: customUser.last_name || '',
        phone: customUser.phone || '',
        address: customUser.address || '',
        role: validatedRole,
        profileImageUrl: customUser.profile_image_url || '',
        emailVerified: true, // Assume verified for legacy users
        createdAt: customUser.created_at ? new Date(customUser.created_at) : new Date()
      };

      console.log('Custom users table login successful:', { 
        email: user.email, 
        role: user.role, 
        id: user.id 
      });
      return { user };

    } catch (error) {
      console.error('Login error:', error);
      return { 
        error: new Error('Une erreur est survenue lors de la connexion')
      };
    }
  },

  async loginWithGoogle(): Promise<AuthResponse> {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (error) {
        console.error('Google login error:', error);
        return { error };
      }

      // The actual user data will be available after redirect
      return { user: null };
    } catch (error) {
      console.error('Google login error:', error);
      return { 
        error: new Error('Erreur lors de la connexion avec Google')
      };
    }
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      // First, try to get user from Supabase Auth session
      const { data: { user: authUser }, error } = await supabase.auth.getUser();
      
      if (!error && authUser) {
        console.log('Found user in Supabase Auth session');
        
        // Get user profile from database
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single();

        // If no profile exists in custom users table, create one for OAuth users
        if (profileError && profileError.code === 'PGRST116' && authUser.app_metadata?.provider !== 'email') {
          const newUserData = {
            id: authUser.id,
            email: authUser.email!,
            first_name: authUser.user_metadata?.first_name || authUser.user_metadata?.full_name?.split(' ')[0] || '',
            last_name: authUser.user_metadata?.last_name || authUser.user_metadata?.full_name?.split(' ').slice(1).join(' ') || '',
            phone: authUser.user_metadata?.phone || '',
            address: '',
            role: 'user',
            profile_image_url: authUser.user_metadata?.avatar_url || '',
            password: '', // Not needed for OAuth users
            created_at: new Date().toISOString()
          };

          const { error: createError } = await supabase
            .from('users')
            .insert([newUserData]);

          if (createError) {
            console.warn('Failed to create user profile:', createError);
          }

          return {
            id: authUser.id,
            email: authUser.email!,
            firstName: newUserData.first_name,
            lastName: newUserData.last_name,
            phone: newUserData.phone,
            address: newUserData.address,
            role: newUserData.role as 'admin' | 'user' | 'Assistant',
            profileImageUrl: newUserData.profile_image_url,
            emailVerified: !!authUser.email_confirmed_at,
            createdAt: new Date(authUser.created_at)
          };
        }

        if (profileError) {
          console.error('Profile error:', profileError);
          return null;
        }

        // Validate role
        const profileRole = profileData?.role || authUser.user_metadata?.role || 'user';
        const validatedRole = (['admin', 'user', 'Assistant'].includes(profileRole) 
          ? profileRole 
          : 'user') as 'admin' | 'user' | 'Assistant';
        
        // Ensure role is saved in database if it's missing or invalid
        if (!profileData?.role || !['admin', 'user', 'Assistant'].includes(profileData.role)) {
          await supabase
            .from('users')
            .update({ role: validatedRole })
            .eq('id', authUser.id);
        }

        return {
          id: authUser.id,
          email: authUser.email!,
          firstName: profileData?.first_name || authUser.user_metadata?.first_name || '',
          lastName: profileData?.last_name || authUser.user_metadata?.last_name || '',
          phone: profileData?.phone || authUser.user_metadata?.phone || '',
          address: profileData?.address || authUser.user_metadata?.address || '',
          role: validatedRole,
          profileImageUrl: profileData?.profile_image_url || authUser.user_metadata?.avatar_url,
          emailVerified: !!authUser.email_confirmed_at,
          createdAt: new Date(authUser.created_at)
        };
      }

      // If no Supabase Auth session, this means user was authenticated through custom system
      // In this case, we don't have a way to maintain session without Supabase Auth
      // So we return null and user will need to login again
      console.log('No Supabase Auth session found');
      return null;

    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  },

  async logout(): Promise<{ error?: Error }> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return { error };
      }
      return {};
    } catch (error) {
      return { error: error as Error };
    }
  },

  async resendEmailConfirmation(email: string): Promise<{ error?: Error }> {
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
        options: {
          emailRedirectTo: `${window.location.origin}/email-confirmed`
        }
      });
      
      if (error) {
        return { error };
      }
      
      return {};
    } catch (error) {
      return { error: error as Error };
    }
  },

  async resetPassword(email: string): Promise<{ error?: Error; message?: string }> {
    try {
      // First, verify if the email exists in our database
      const { data: userData, error: dbError } = await supabase
        .from('users')
        .select('id, email, first_name, last_name')
        .eq('email', email)
        .single();

      if (dbError && dbError.code === 'PGRST116') {
        // No user found with this email
        // Log this attempt for security monitoring
        console.warn(`Password reset attempted for non-existent email: ${email}`);
        return { 
          error: new Error('Aucun compte associé à cette adresse email n\'a été trouvé.') 
        };
      }

      if (dbError) {
        // Other database error
        console.error('Database error during password reset:', dbError);
        return { 
          error: new Error('Erreur lors de la vérification de l\'email.') 
        };
      }

      // Log password reset request for security
      console.info(`Password reset requested for user: ${userData.email} (ID: ${userData.id})`);

      // User exists, proceed with password reset
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      });
      
      if (resetError) {
        // Check if it's because the user doesn't exist in auth
        if (resetError.message.includes('User not found')) {
          console.warn(`Password reset failed - user not found in auth: ${email}`);
          return { 
            error: new Error('Aucun compte associé à cette adresse email n\'a été trouvé.') 
          };
        }
        console.error('Supabase password reset error:', resetError);
        return { error: resetError };
      }
      
      console.info(`Password reset email sent successfully to: ${email}`);
      return { 
        message: `Un email de réinitialisation a été envoyé à ${email}. Veuillez vérifier votre boîte de réception.` 
      };
    } catch (error) {
      console.error('Unexpected error during password reset:', error);
      return { error: error as Error };
    }
  },

  async uploadProfileImage(userId: string, file: File): Promise<{ url?: string; error?: PostgrestError }> {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/profile.${fileExt}`;
      const filePath = `profile-images/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-images')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('user-images')
        .getPublicUrl(filePath);

      // Update user profile with image URL
      const { error: updateError } = await supabase
        .from('users')
        .update({ profile_image_url: publicUrl })
        .eq('id', userId);

      if (updateError) throw updateError;

      return { url: publicUrl };
    } catch (error) {
      return { error: error as PostgrestError };
    }
  },

  async ensureAdminExists(): Promise<void> {
    try {
      // Check if admin exists in Supabase Auth
      const { data: authUser } = await supabase.auth.admin.getUserById('24a5d509-8713-4853-92fc-6f46d040376f');
      
      if (!authUser.user) {
        console.log('Creating admin user in Supabase Auth...');
        // Admin doesn't exist in auth, this is handled by direct SQL insertion above
      }

      // Ensure admin exists in users table
      const { error } = await supabase
        .from('users')
        .select('*')
        .eq('email', 'admin@wintime.com')
        .single();

      if (error && error.code === 'PGRST116') {
        // Create admin in custom users table if doesn't exist
        const adminData = {
          id: '24a5d509-8713-4853-92fc-6f46d040376f',
          email: 'admin@wintime.com',
          first_name: 'Admin',
          last_name: 'Wintime',
          phone: 'N/A',
          address: 'N/A',
          role: 'admin',
          password: 'adminWINTIME@2025',
          created_at: '2025-04-20T02:10:03+00:00'
        };

        await supabase.from('users').insert([adminData]);
        console.log('Admin user created in custom users table');
      }
    } catch (error) {
      console.error('Error ensuring admin exists:', error);
    }
  },

  async createAdminUser(): Promise<AuthResponse> {
    try {
      // Ensure admin exists first
      await this.ensureAdminExists();

      // Get admin user
      const { data: adminUser } = await supabase
        .from('users')
        .select('*')
        .eq('email', 'admin@wintime.com')
        .single();

      if (adminUser) {
        const user: User = {
          id: adminUser.id,
          email: adminUser.email,
          firstName: adminUser.first_name,
          lastName: adminUser.last_name,
          phone: adminUser.phone,
          address: adminUser.address,
          role: adminUser.role as 'admin' | 'user' | 'Assistant',
          emailVerified: true,
          createdAt: new Date(adminUser.created_at)
        };
        return { user };
      }

      return { error: new Error('Could not create or find admin user') as PostgrestError };
    } catch (error) {
      return { error: error as PostgrestError };
    }
  }
};

// Mock function to simulate fetching user data from an API
export const fetchUser = async (userId: string): Promise<User> => {
  // In a real app, this would be an API call
  return {
    id: userId,
    email: 'admin@wintime.com',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    createdAt: new Date()
  };
};

// Mock function to simulate user login
export const loginUser = async (email: string, password: string): Promise<User> => {
  // In a real app, this would be an API call
  if (email === 'admin@wintime.com' && password === 'password') {
    return {
      id: '1',
      email: email,
      firstName: 'Admin',
      lastName: 'User',
      role: 'admin',
      createdAt: new Date()
    };
  }
  
  throw new Error('Invalid email or password');
};

// Utility function to ensure current user exists in users table
export const ensureCurrentUserInUsersTable = async (): Promise<void> => {
  try {
    // Get current Supabase Auth user
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !authUser) {
      return; // No user logged in
    }

    // Check if user exists in public.users table
    const { error: publicError } = await supabase
      .from('users')
      .select('id')
      .eq('id', authUser.id)
      .single();

    if (publicError && publicError.code === 'PGRST116') {
      // User doesn't exist in public.users, create them
      console.log('Creating user profile in public.users for:', authUser.email);
      
      const userData = {
        id: authUser.id,
        email: authUser.email!,
        first_name: authUser.user_metadata?.first_name || authUser.user_metadata?.full_name?.split(' ')[0] || '',
        last_name: authUser.user_metadata?.last_name || authUser.user_metadata?.full_name?.split(' ').slice(1).join(' ') || '',
        phone: authUser.user_metadata?.phone || '',
        address: '',
        role: 'user',
        profile_image_url: authUser.user_metadata?.avatar_url || '',
        password: '', // Not needed for OAuth users
        created_at: new Date().toISOString()
      };

      const { error: createError } = await supabase
        .from('users')
        .insert([userData]);

      if (createError) {
        console.error('Failed to create user profile in public.users:', createError);
      } else {
        console.log('User profile created successfully in public.users');
      }
    }
  } catch (error) {
    console.error('Error ensuring current user in users table:', error);
  }
}; 