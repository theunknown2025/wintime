import React, { useState, useEffect } from 'react';
import PasswordInput from './PasswordInput';
import { supabase } from '../../lib/supabaseClient';
import { checkPasswordStrength } from '../../utils/validation';

const PasswordReset: React.FC = () => {
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isValidSession, setIsValidSession] = useState(false);

  useEffect(() => {
    // Check if there's a valid session for password reset
    const checkSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (session && session.user) {
          // Check if this is a password recovery session
          const isRecoverySession = session.user.user_metadata?.recovery_mode === true ||
                                  window.location.hash.includes('type=recovery');
          
          if (isRecoverySession) {
            setIsValidSession(true);
          } else {
            setErrors({ submit: 'Cette session n\'est pas autorisée pour la réinitialisation du mot de passe.' });
          }
        } else {
          // Try to get session from URL hash
          const hashParams = new URLSearchParams(window.location.hash.substring(1));
          const accessToken = hashParams.get('access_token');
          const refreshToken = hashParams.get('refresh_token');
          const type = hashParams.get('type');
          
          if (accessToken && refreshToken && type === 'recovery') {
            // Set the session with the tokens
            const { error: setSessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken
            });
            
            if (!setSessionError) {
              setIsValidSession(true);
            } else {
              setErrors({ submit: 'Impossible de valider la session de réinitialisation.' });
            }
          } else {
            setErrors({ submit: 'Lien de réinitialisation invalide ou expiré. Veuillez demander un nouveau lien.' });
          }
        }
      } catch (error) {
        console.error('Error checking session:', error);
        setErrors({ submit: 'Erreur lors de la validation du lien de réinitialisation.' });
      }
    };

    checkSession();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear errors when user starts typing
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    // Validate password strength
    const passwordStrength = checkPasswordStrength(formData.password);
    if (!passwordStrength.isValid) {
      newErrors.password = 'Le mot de passe ne respecte pas les exigences de sécurité';
    }

    // Check if passwords match
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }

    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);
      
      try {
        // Update password in Supabase Auth
        const { error: updateError } = await supabase.auth.updateUser({
          password: formData.password
        });

        if (updateError) {
          if (updateError.message.includes('expired')) {
            setErrors({ submit: 'Lien de réinitialisation expiré. Veuillez demander un nouveau lien.' });
          } else if (updateError.message.includes('invalid')) {
            setErrors({ submit: 'Lien de réinitialisation invalide. Veuillez demander un nouveau lien.' });
          } else {
            setErrors({ submit: updateError.message });
          }
        } else {
          // Get current user to update profile table if needed
          const { data: { user } } = await supabase.auth.getUser();
          
          if (user) {
            // Update password in custom users table for consistency (if user exists there)
            const { error: dbUpdateError } = await supabase
              .from('users')
              .update({ 
                password: formData.password,
                updated_at: new Date().toISOString()
              })
              .eq('id', user.id);
            
            if (dbUpdateError) {
              console.warn('Failed to update password in users table:', dbUpdateError);
              // Don't fail the whole process for this
            }
          }
          
          setIsSuccess(true);
          // Clear the URL hash to prevent reuse
          window.history.replaceState({}, document.title, window.location.pathname);
          
          // Redirect to login after 3 seconds
          setTimeout(() => {
            window.location.href = '/';
          }, 3000);
        }
      } catch (error) {
        console.error('Password reset error:', error);
        setErrors({ submit: 'Une erreur inattendue est survenue lors de la réinitialisation du mot de passe' });
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setErrors(newErrors);
    }
  };

  if (!isValidSession && !errors.submit) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="bg-white rounded-xl shadow-xl p-8">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
                <svg className="animate-spin h-6 w-6 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Vérification en cours...</h3>
              <p className="text-sm text-gray-500">
                Veuillez patienter pendant que nous vérifions votre lien de réinitialisation.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="bg-green-50 rounded-xl shadow-xl p-8">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Mot de passe réinitialisé avec succès!</h3>
              <p className="text-sm text-gray-500 mb-4">
                Votre nouveau mot de passe a été enregistré. Vous pouvez maintenant vous connecter avec ce nouveau mot de passe.
              </p>
              <p className="text-xs text-gray-400 mb-4">
                Pour votre sécurité, ce lien de réinitialisation ne peut plus être utilisé.
              </p>
              <p className="text-xs text-gray-400">
                Redirection automatique vers la connexion en cours...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (errors.submit && !isValidSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="bg-red-50 rounded-xl shadow-xl p-8">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.232 15.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Lien invalide</h3>
              <p className="text-sm text-gray-500 mb-6">
                {errors.submit}
              </p>
              <button
                onClick={() => window.location.href = '/'}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Nouveau mot de passe
          </h2>
          <p className="text-gray-600">
            Choisissez un nouveau mot de passe sécurisé pour votre compte
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-xl overflow-hidden">
          {errors.submit && (
            <div className="bg-red-50 border-l-4 border-red-400 p-4">
              <p className="text-red-700">{errors.submit}</p>
            </div>
          )}
          
          <div className="p-6">
            <PasswordInput
              id="password"
              name="password"
              label="Nouveau mot de passe"
              value={formData.password}
              onChange={handleChange}
              required
              error={errors.password}
              showStrength={true}
              showRequirements={true}
            />
            
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              label="Confirmer le mot de passe"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              error={errors.confirmPassword}
            />
            
            <button
              type="submit"
              disabled={isSubmitting}
              className={`
                w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg 
                transition-all duration-300 transform hover:scale-105 mt-6
                ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}
              `}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Mise à jour...
                </span>
              ) : (
                'Mettre à jour le mot de passe'
              )}
            </button>
          </div>
        </form>
        
        <p className="text-center text-gray-500 text-sm">
          <button 
            onClick={() => window.location.href = '/'}
            className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            Retour à la connexion
          </button>
        </p>
      </div>
    </div>
  );
};

export default PasswordReset;
