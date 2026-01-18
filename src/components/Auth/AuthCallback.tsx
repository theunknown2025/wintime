import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { userService } from '../../utils/userService';

interface AuthCallbackProps {
  onLoginSuccess?: (user: any) => void;
}

const AuthCallback: React.FC<AuthCallbackProps> = ({ onLoginSuccess }) => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Traitement de la connexion...');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Auth callback error:', error);
          setStatus('error');
          setMessage('Erreur lors de la connexion: ' + error.message);
          return;
        }

        if (data.session && data.session.user) {
          const user = data.session.user;
          
          // First, try to get existing user profile from database
          const { data: existingProfile } = await supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .single();

          // Get role from existing profile or metadata, validate it
          const rawRole = existingProfile?.role || user.user_metadata?.role || 'user';
          const validatedRole = (['admin', 'user', 'Assistant'].includes(rawRole) 
            ? rawRole 
            : 'user') as 'admin' | 'user' | 'Assistant';

          // Create or update user profile in database
          const profileData = {
            id: user.id,
            email: user.email!,
            first_name: existingProfile?.first_name || user.user_metadata?.full_name?.split(' ')[0] || user.user_metadata?.first_name || '',
            last_name: existingProfile?.last_name || user.user_metadata?.full_name?.split(' ').slice(1).join(' ') || user.user_metadata?.last_name || '',
            phone: existingProfile?.phone || user.user_metadata?.phone || '',
            address: existingProfile?.address || '',
            role: validatedRole,
            profile_image_url: existingProfile?.profile_image_url || user.user_metadata?.avatar_url || '',
            created_at: existingProfile?.created_at || new Date().toISOString()
          };

          // Try to insert or update user profile
          const { error: profileError } = await supabase
            .from('users')
            .upsert([profileData], { onConflict: 'id' });

          if (profileError) {
            console.warn('Profile upsert failed:', profileError);
          }

          const userObject = {
            id: user.id,
            email: user.email!,
            firstName: profileData.first_name,
            lastName: profileData.last_name,
            phone: profileData.phone,
            address: profileData.address,
            role: validatedRole,
            profileImageUrl: profileData.profile_image_url,
            emailVerified: !!user.email_confirmed_at,
            createdAt: new Date(user.created_at)
          };

          setStatus('success');
          setMessage('Connexion réussie! Redirection en cours...');
          
          // Call the success callback
          if (onLoginSuccess) {
            onLoginSuccess(userObject);
          }
          
          // Redirect based on role after a short delay
          setTimeout(() => {
            if (userObject.role === 'admin') {
              window.location.href = '/admin/dashboard';
            } else if (userObject.role === 'Assistant') {
              window.location.href = '/assistant/dashboard';
            } else {
              window.location.href = '/dashboard';
            }
          }, 2000);
        } else {
          setStatus('error');
          setMessage('Aucune session trouvée. Redirection vers la page de connexion...');
          
          setTimeout(() => {
            window.location.href = '/';
          }, 3000);
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        setStatus('error');
        setMessage('Une erreur inattendue est survenue lors de la connexion.');
      }
    };

    handleAuthCallback();
  }, [onLoginSuccess]);

  const getIcon = () => {
    switch (status) {
      case 'loading':
        return (
          <svg className="animate-spin h-12 w-12 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        );
      case 'success':
        return (
          <svg className="h-12 w-12 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'error':
        return (
          <svg className="h-12 w-12 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.232 15.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        );
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'loading':
        return 'bg-blue-50';
      case 'success':
        return 'bg-green-50';
      case 'error':
        return 'bg-red-50';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className={`${getStatusColor()} rounded-xl shadow-xl p-8`}>
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-white mb-6">
              {getIcon()}
            </div>
            
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              {status === 'loading' && 'Connexion en cours...'}
              {status === 'success' && 'Connexion réussie!'}
              {status === 'error' && 'Erreur de connexion'}
            </h2>
            
            <p className="text-gray-600 mb-6">
              {message}
            </p>
            
            {status === 'error' && (
              <div className="space-y-4">
                <button
                  onClick={() => window.location.href = '/'}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors"
                >
                  Retour à la connexion
                </button>
                <p className="text-sm text-gray-500">
                  Problème de connexion? Essayez de vous reconnecter.
                </p>
              </div>
            )}
            
            {(status === 'loading' || status === 'success') && (
              <p className="text-sm text-gray-500">
                Veuillez patienter...
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthCallback;
