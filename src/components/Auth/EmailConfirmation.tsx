import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';

const EmailConfirmation: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleEmailConfirmation = async () => {
      try {
        // Get the URL parameters
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        const type = urlParams.get('type');

        if (type === 'email_confirmed' || type === 'signup') {
          // Email has been confirmed
          setStatus('success');
          setMessage('Votre email a été confirmé avec succès! Vous pouvez maintenant vous connecter.');
          
          // Redirect to login after 3 seconds
          setTimeout(() => {
            window.location.href = '/';
          }, 3000);
        } else if (type === 'recovery') {
          // Password reset
          setStatus('success');
          setMessage('Redirection vers la page de réinitialisation du mot de passe...');
          
          // Redirect to password reset page
          setTimeout(() => {
            window.location.href = '/reset-password';
          }, 2000);
        } else {
          setStatus('error');
          setMessage('Lien de confirmation invalide ou expiré.');
        }
      } catch (error) {
        console.error('Email confirmation error:', error);
        setStatus('error');
        setMessage('Une erreur est survenue lors de la confirmation de votre email.');
      }
    };

    handleEmailConfirmation();
  }, []);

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
              {status === 'loading' && 'Confirmation en cours...'}
              {status === 'success' && 'Confirmation réussie!'}
              {status === 'error' && 'Erreur de confirmation'}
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
                  Retour à l'accueil
                </button>
                <p className="text-sm text-gray-500">
                  Besoin d'aide? Contactez notre support.
                </p>
              </div>
            )}
            
            {status === 'loading' && (
              <p className="text-sm text-gray-500">
                Veuillez patienter pendant que nous confirmons votre email...
              </p>
            )}
            
            {status === 'success' && (
              <p className="text-sm text-gray-500">
                Redirection automatique en cours...
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmailConfirmation;
