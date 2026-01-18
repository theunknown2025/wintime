import React, { useState } from 'react';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { checkPasswordStrength, getPasswordStrengthLabel, getPasswordStrengthColor } from '../../utils/validation';

interface PasswordInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  error?: string;
  showStrength?: boolean;
  showRequirements?: boolean;
  name: string;
}

const PasswordInput: React.FC<PasswordInputProps> = ({
  id,
  label,
  value,
  onChange,
  required = false,
  error,
  showStrength = false,
  showRequirements = false,
  name,
}) => {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const passwordStrength = checkPasswordStrength(value);
  
  const getStrengthBarColor = (score: number) => {
    switch (score) {
      case 0:
      case 1:
        return 'bg-red-500';
      case 2:
        return 'bg-orange-500';
      case 3:
        return 'bg-yellow-500';
      case 4:
        return 'bg-blue-500';
      case 5:
        return 'bg-green-500';
      default:
        return 'bg-gray-200';
    }
  };
  
  return (
    <div className="mb-6 relative">
      <div className="relative">
        <input
          id={id}
          name={name}
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required={required}
          className={`
            peer w-full px-4 py-3 pr-10 rounded-lg border bg-white/5 backdrop-blur-sm transition-all duration-300 ease-in-out
            ${focused || value ? 'pt-6 pb-2' : ''}
            ${error ? 'border-red-400' : focused ? 'border-blue-400 shadow-sm shadow-blue-300/20' : 'border-gray-300'}
            outline-none
          `}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <label
          htmlFor={id}
          className={`
            absolute left-4 transition-all duration-200 ease-in-out pointer-events-none
            ${focused || value 
              ? 'text-xs top-2 text-blue-500' 
              : 'text-gray-500 top-1/2 -translate-y-1/2'}
          `}
        >
          {label}{required && <span className="text-red-500 ml-1">*</span>}
        </label>
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
        >
          {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
        </button>
      </div>
      
      {showStrength && value && (
        <div className="mt-2">
          <div className="flex justify-between items-center mb-1">
            <div className="grid grid-cols-5 gap-1 flex-grow mr-2">
              {[1, 2, 3, 4, 5].map((level) => (
                <div 
                  key={level}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    level <= passwordStrength.score ? getStrengthBarColor(passwordStrength.score) : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
            <span className={`text-xs font-medium ${getPasswordStrengthColor(passwordStrength.score)}`}>
              {getPasswordStrengthLabel(passwordStrength.score)}
            </span>
          </div>
        </div>
      )}

      {showRequirements && (focused || value) && (
        <div className="mt-3 p-3 bg-gray-50 rounded-lg border">
          <p className="text-xs font-medium text-gray-700 mb-2">Exigences du mot de passe :</p>
          <div className="grid grid-cols-1 gap-1">
            {Object.entries({
              minLength: 'Au moins 8 caractères',
              hasUppercase: 'Au moins une majuscule (A-Z)',
              hasLowercase: 'Au moins une minuscule (a-z)',
              hasNumber: 'Au moins un chiffre (0-9)',
              hasSpecialChar: 'Au moins un caractère spécial (!@#$%...)'
            }).map(([key, label]) => (
              <div key={key} className="flex items-center text-xs">
                <div className={`w-3 h-3 rounded-full mr-2 flex items-center justify-center ${
                  passwordStrength.requirements[key as keyof typeof passwordStrength.requirements]
                    ? 'bg-green-500' 
                    : 'bg-gray-300'
                }`}>
                  {passwordStrength.requirements[key as keyof typeof passwordStrength.requirements] && (
                    <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
                <span className={
                  passwordStrength.requirements[key as keyof typeof passwordStrength.requirements]
                    ? 'text-green-700' 
                    : 'text-gray-600'
                }>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {error && (
        <div className="text-red-500 text-xs mt-1 absolute -bottom-5 left-0 animate-fadeIn">
          {error}
        </div>
      )}
    </div>
  );
};

export default PasswordInput;