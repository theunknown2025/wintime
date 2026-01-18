import React from 'react';
import SubscriptionForm from './SubscriptionForm';
import { PeopleIllustration } from './Illustrations';

interface SubscriptionPageProps {
  onShowLogin?: () => void;
}

const SubscriptionPage: React.FC<SubscriptionPageProps> = ({ onShowLogin }) => {
  return (
    <div 
      className="min-h-screen relative overflow-hidden"
      style={{
        backgroundImage: 'url(/images/Image1.svg)',
        backgroundSize: '30%',
        backgroundPosition: 'center',
        backgroundRepeat: 'repeat'
      }}
    >
      {/* Main Container */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-7xl mx-auto">
          {/* Main Layout - Two columns: Illustration and Form */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            {/* Left Side - Logo on top of illustration, both centered */}
            <div className="hidden lg:flex flex-col items-center justify-center relative h-[600px]">
              {/* Logo centered above illustration */}
              <img 
                src="/images/logo-02.png" 
                alt="Wintime Logo" 
                className="w-36 h-36 mb-6"
              />
              <div 
                className="w-full h-full hover:scale-105 transition-transform duration-300 ease-in-out"
                style={{
                  animation: 'float 3s ease-in-out infinite'
                }}
              >
                <PeopleIllustration className="w-full h-full" />
              </div>
            </div>

            {/* Right Side - Form (wider) */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-2xl mx-auto">
                {/* Form Header */}
                <div className="text-center mb-8">
                  <h2 className="text-3xl font-bold text-gray-800 mb-2">
                    Créez votre compte
                  </h2>
                  <p className="text-gray-600 text-sm">
                    Inscrivez-vous pour accéder à tous nos services et profiter d'une expérience personnalisée.
                  </p>
                </div>

                {/* Form */}
                <SubscriptionForm />
                
                {/* Login Link */}
                {onShowLogin && (
                  <div className="text-center mt-6">
                    <p className="text-gray-600 text-sm">
                      Vous avez déjà un compte?{' '}
                      <button
                        onClick={onShowLogin}
                        className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                      >
                        Connectez-vous
                      </button>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CSS for floating animation */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes float {
            0%, 100% {
              transform: translateY(0px);
            }
            50% {
              transform: translateY(-10px);
            }
          }
        `
      }} />
    </div>
  );
};

export default SubscriptionPage; 