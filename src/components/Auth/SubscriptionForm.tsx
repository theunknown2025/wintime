import React, { useState } from 'react';
import FormSection from './FormSection';
import FormInput from './FormInput';
import PasswordInput from './PasswordInput';
import TermsModal from './TermsModal';
import { validateEmail, validateName, validatePhone, validatePassword } from '../../utils/validation';
import { userService } from '../../utils/userService';

const SubscriptionForm: React.FC = () => {
  const [formData, setFormData] = useState({
    last_name: '',
    first_name: '',
    phone: '',
    address: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    const fieldValue = type === 'checkbox' ? checked : value;
    setFormData(prev => ({ ...prev, [name]: fieldValue }));
    
    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    
    // Special case for password confirmation
    if (name === 'confirmPassword' || name === 'password') {
      if (name === 'password' && formData.confirmPassword && formData.confirmPassword !== value) {
        setErrors(prev => ({ ...prev, confirmPassword: 'Les mots de passe ne correspondent pas' }));
      } else if (name === 'confirmPassword' && formData.password !== value) {
        setErrors(prev => ({ ...prev, confirmPassword: 'Les mots de passe ne correspondent pas' }));
      } else if (name === 'confirmPassword' && formData.password === value) {
        setErrors(prev => {
          const newErrors = { ...prev };
          delete newErrors.confirmPassword;
          return newErrors;
        });
      }
    }
  };
  
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    
    if (!validateName(formData.last_name)) {
      newErrors.last_name = 'Nom invalide';
    }
    if (!validateName(formData.first_name)) {
      newErrors.first_name = 'Prénom invalide';
    }
    if (!validatePhone(formData.phone)) {
      newErrors.phone = 'Numéro de téléphone invalide';
    }
    if (!formData.address) {
      newErrors.address = 'Adresse requise';
    }
    if (!validateEmail(formData.email)) {
      newErrors.email = 'Email invalide';
    }
    if (!validatePassword(formData.password)) {
      newErrors.password = 'Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre';
    }
    if (formData.confirmPassword !== formData.password) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }
    if (!formData.acceptTerms) {
      newErrors.acceptTerms = 'Vous devez accepter les termes et références';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validateForm()) {
      setIsSubmitting(true);
      
      try {
        // Remove confirmPassword before sending to API
        const { confirmPassword, ...userData } = formData;
        const response = await userService.register({
          ...userData,
          role: 'user' // Add missing role property
        });

        if (response.error) {
          setErrors(prev => ({ 
            ...prev, 
            submit: response.error?.message || 'Une erreur est survenue lors de l\'inscription' 
          }));
          setIsSubmitting(false);
          return;
        }

        setIsSubmitted(true);
      } catch (error) {
        setErrors(prev => ({ ...prev, submit: 'Une erreur est survenue lors de l\'inscription' }));
      } finally {
        setIsSubmitting(false);
      }
    }
  };
  
  if (isSubmitted) {
    return (
      <div className="flex flex-col items-center justify-center p-8 animate-fadeIn">
        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mb-4 animate-scaleIn">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold mb-2 text-gray-800">Inscription réussie!</h2>
        <p className="text-gray-600 text-center mb-6">Merci de vous être inscrit. Vous pouvez maintenant vous connecter avec vos identifiants.</p>
        <button
          onClick={() => {
            setIsSubmitted(false);
            setFormData({
              last_name: '',
              first_name: '',
              phone: '',
              address: '',
              email: '',
              password: '',
              confirmPassword: '',
              acceptTerms: false,
            });
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-all duration-300 transform hover:scale-105"
        >
          Retour au formulaire
        </button>
      </div>
    );
  }
  
  return (
    <>
      <form onSubmit={handleSubmit}>
        {errors.submit && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
            <p className="text-red-700">{errors.submit}</p>
          </div>
        )}
      
      <FormSection title="Informations personnelles">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          <FormInput
            id="last_name"
            name="last_name"
            label="Nom"
            type="text"
            value={formData.last_name}
            onChange={handleChange}
            required
            error={errors.last_name}
          />
          <FormInput
            id="first_name"
            name="first_name"
            label="Prénom"
            type="text"
            value={formData.first_name}
            onChange={handleChange}
            required
            error={errors.first_name}
          />
        </div>
        <FormInput
          id="phone"
          name="phone"
          label="Téléphone"
          type="tel"
          value={formData.phone}
          onChange={handleChange}
          required
          error={errors.phone}
        />
        <FormInput
          id="address"
          name="address"
          label="Adresse"
          type="text"
          value={formData.address}
          onChange={handleChange}
          required
          error={errors.address}
        />
      </FormSection>
      
      <FormSection title="Informations d'accès">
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
          showStrength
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
      </FormSection>
      
      {/* Terms and Conditions Checkbox */}
      <div className="mt-6">
        <div className="flex items-start">
          <input
            type="checkbox"
            id="acceptTerms"
            name="acceptTerms"
            checked={formData.acceptTerms}
            onChange={handleChange}
            className="mt-1 h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
          />
          <label htmlFor="acceptTerms" className="ml-2 text-sm text-gray-700">
            J'accepte les{' '}
            <button
              type="button"
              onClick={() => setIsTermsModalOpen(true)}
              className="text-blue-600 hover:text-blue-800 underline"
            >
              Termes et références
            </button>
          </label>
        </div>
        {errors.acceptTerms && (
          <p className="text-red-600 text-xs mt-1">{errors.acceptTerms}</p>
        )}
      </div>
      
      <div className="mt-8">
        <button
          type="submit"
          disabled={isSubmitting}
          className={`
            w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg 
            transition-all duration-300 transform hover:scale-105
            ${isSubmitting ? 'opacity-70 cursor-not-allowed' : ''}
          `}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Traitement...
            </span>
          ) : (
            'Créer votre compte'
          )}
        </button>
      </div>
    </form>

    {/* Terms Modal */}
    <TermsModal 
      isOpen={isTermsModalOpen}
      onClose={() => setIsTermsModalOpen(false)}
    />
    </>
  );
};

export default SubscriptionForm;