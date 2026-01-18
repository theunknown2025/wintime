import React, { useState } from 'react';
import FormInput from './FormInput';
import PasswordInput from './PasswordInput';
import { validateEmail } from '../../utils/validation';
import { userService } from '../../utils/userService';

interface LoginFormProps {
  onBackToSignup: () => void;
  onLoginSuccess?: (user: any) => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onBackToSignup, onLoginSuccess }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmailVerification, setShowEmailVerification] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [passwordResetSent, setPasswordResetSent] = useState(false);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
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
    
    if (!validateEmail(formData.email)) {
      newErrors.email = 'Email invalide';
    }
    if (!formData.password) {
      newErrors.password = 'Mot de passe requis';
    }
    
    if (Object.keys(newErrors).length === 0) {
      setIsSubmitting(true);
      
      try {
        const response = await userService.login(formData.email, formData.password);

        if (response.error) {
          if (response.needsEmailConfirmation) {
            setShowEmailVerification(true);
          } else {
            setErrors(prev => ({ ...prev, submit: response.error.message }));
          }
          return;
        }

        if (response.user && onLoginSuccess) {
          onLoginSuccess(response.user);
        }
      } catch (error) {
        setErrors(prev => ({ ...prev, submit: 'Une erreur est survenue lors de la connexion' }));
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setErrors(newErrors);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const response = await userService.loginWithGoogle();
      if (response.error) {
        setErrors(prev => ({ ...prev, submit: response.error.message }));
      }
      // Note: Google login will redirect, so no further action needed here
    } catch (error) {
      setErrors(prev => ({ ...prev, submit: 'Erreur lors de la connexion avec Google' }));
    }
  };

  const handleResendVerification = async () => {
    try {
      const response = await userService.resendEmailConfirmation(formData.email);
      if (response.error) {
        setErrors(prev => ({ ...prev, submit: response.error.message }));
      } else {
        setErrors(prev => ({ ...prev, submit: 'Email de confirmation renvoyé avec succès' }));
      }
    } catch (error) {
      setErrors(prev => ({ ...prev, submit: 'Erreur lors de l\'envoi de l\'email de confirmation' }));
    }
  };

  const handleForgotPassword = async () => {
    if (!validateEmail(formData.email)) {
      setErrors(prev => ({ ...prev, email: 'Veuillez entrer un email valide' }));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await userService.resetPassword(formData.email);
      if (response.error) {
        setErrors(prev => ({ ...prev, submit: response.error.message }));
      } else if (response.message) {
        // Show success message and close modal
        setErrors(prev => ({ ...prev, submit: response.message }));
        setPasswordResetSent(true);
        setShowForgotPassword(false);
      }
    } catch (error) {
      setErrors(prev => ({ ...prev, submit: 'Erreur lors de l\'envoi de l\'email de réinitialisation' }));
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Email verification modal
  if (showEmailVerification) {
    return (
      <div className="w-full max-w-md mx-auto">
        <div className="bg-white rounded-xl shadow-xl overflow-hidden p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 mb-4">
              <svg className="h-6 w-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.232 15.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Vérification email requise</h3>
            <p className="text-sm text-gray-500 mb-6">
              Veuillez vérifier votre email avant de vous connecter. Un email de confirmation a été envoyé à <strong>{formData.email}</strong>.
            </p>
            <div className="space-y-3">
              <button
                onClick={handleResendVerification}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Renvoyer l'email de confirmation
              </button>
              <button
                onClick={() => setShowEmailVerification(false)}
                className="w-full bg-gray-300 hover:bg-gray-400 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors"
              >
                Retour à la connexion
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Password reset confirmation
  if (passwordResetSent) {
    return (
      <div className="w-full max-w-md mx-auto">
        <div className="bg-white rounded-xl shadow-xl overflow-hidden p-6">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
              <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Email de réinitialisation envoyé</h3>
            <p className="text-sm text-gray-500 mb-6">
              Un email de réinitialisation a été envoyé à <strong>{formData.email}</strong>. Cliquez sur le lien dans l'email pour créer un nouveau mot de passe. Ce lien expirera dans 1 heure.
            </p>
            <button
              onClick={() => {
                setPasswordResetSent(false);
                setShowForgotPassword(false);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Retour à la connexion
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-xl overflow-hidden">
        {errors.submit && (
          <div className={`border-l-4 p-4 ${
            errors.submit.includes('succès') 
              ? 'bg-green-50 border-green-400' 
              : 'bg-red-50 border-red-400'
          }`}>
            <p className={errors.submit.includes('succès') ? 'text-green-700' : 'text-red-700'}>
              {errors.submit}
            </p>
          </div>
        )}
        
        <div className="p-6">
          <FormInput
            id="email"
            name="email"
            label="Email"
            type="email"
            value={formData.email}
            onChange={handleChange}
            required
            error={errors.email}
          />
          <PasswordInput
            id="password"
            name="password"
            label="Mot de passe"
            value={formData.password}
            onChange={handleChange}
            required
            error={errors.password}
          />
          
          <div className="flex justify-end mt-2 mb-4">
            <button
              type="button"
              onClick={() => setShowForgotPassword(true)}
              className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
            >
              Mot de passe oublié?
            </button>
          </div>
          
          <button
            type="submit"
            disabled={isSubmitting}
            className={`
              w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg 
              transition-all duration-300 transform hover:scale-105 mb-4
              ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}
            `}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Connexion...
              </span>
            ) : (
              'Se connecter'
            )}
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">Ou</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full mt-4 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center"
          >
            <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
              <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuer avec Google
          </button>
        </div>
      </form>
      
      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Réinitialiser le mot de passe</h3>
            <p className="text-sm text-gray-500 mb-4">
              Entrez votre email pour recevoir un lien de réinitialisation de mot de passe.
            </p>
            <FormInput
              id="reset-email"
              name="email"
              label="Email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              error={errors.email}
            />
            {errors.submit && (
              <div className={`border-l-4 p-3 mb-4 ${
                errors.submit.includes('envoyé') || errors.submit.includes('succès')
                  ? 'bg-green-50 border-green-400 text-green-700' 
                  : 'bg-red-50 border-red-400 text-red-700'
              }`}>
                <p className="text-sm">{errors.submit}</p>
              </div>
            )}
            <div className="flex space-x-3 mt-6">
              <button
                onClick={handleForgotPassword}
                disabled={isSubmitting}
                className={`flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors ${
                  isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {isSubmitting ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Envoi...
                  </span>
                ) : (
                  'Envoyer'
                )}
              </button>
              <button
                onClick={() => {
                  setShowForgotPassword(false);
                  setErrors({});
                }}
                disabled={isSubmitting}
                className={`flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors ${
                  isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
      
      <p className="text-center text-gray-500 text-sm mt-8">
        Pas encore de compte? <button onClick={onBackToSignup} className="text-blue-600 hover:text-blue-800 font-medium transition-colors">Inscrivez-vous</button>
      </p>
    </div>
  );
};

export default LoginForm;