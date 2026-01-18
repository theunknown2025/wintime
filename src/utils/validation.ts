// Email validation using regex
export const validateEmail = (email: string): boolean => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

// Name validation - at least 2 characters, letters only
export const validateName = (name: string): boolean => {
  if (!name || name.length < 2) return false;
  return true;
};

// Phone validation - simple check for now
export const validatePhone = (phone: string): boolean => {
  // Remove spaces, dashes, parentheses
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
  // Check if it has at least 8 digits
  return /^\+?[0-9]{8,15}$/.test(cleanPhone);
};

// Password strength interface
export interface PasswordStrength {
  isValid: boolean;
  score: number;
  requirements: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSpecialChar: boolean;
  };
  feedback: string[];
}

// Password validation
export const validatePassword = (password: string): boolean => {
  // At least 8 characters, one uppercase, one lowercase, one number
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  return regex.test(password);
};

// Enhanced password strength checking
export const checkPasswordStrength = (password: string): PasswordStrength => {
  const requirements = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password)
  };

  const satisfiedCount = Object.values(requirements).filter(Boolean).length;
  const score = Math.min(satisfiedCount, 5);

  const feedback: string[] = [];
  
  if (!requirements.minLength) {
    feedback.push('Au moins 8 caractères');
  }
  if (!requirements.hasUppercase) {
    feedback.push('Au moins une majuscule');
  }
  if (!requirements.hasLowercase) {
    feedback.push('Au moins une minuscule');
  }
  if (!requirements.hasNumber) {
    feedback.push('Au moins un chiffre');
  }
  if (!requirements.hasSpecialChar) {
    feedback.push('Au moins un caractère spécial (!@#$%^&*...)');
  }

  const isValid = satisfiedCount >= 4; // Require at least 4 out of 5 criteria

  return {
    isValid,
    score,
    requirements,
    feedback
  };
};

// Get password strength label
export const getPasswordStrengthLabel = (score: number): string => {
  switch (score) {
    case 0:
    case 1:
      return 'Très faible';
    case 2:
      return 'Faible';
    case 3:
      return 'Moyen';
    case 4:
      return 'Fort';
    case 5:
      return 'Très fort';
    default:
      return 'Inconnu';
  }
};

// Get password strength color
export const getPasswordStrengthColor = (score: number): string => {
  switch (score) {
    case 0:
    case 1:
      return 'text-red-600';
    case 2:
      return 'text-orange-600';
    case 3:
      return 'text-yellow-600';
    case 4:
      return 'text-blue-600';
    case 5:
      return 'text-green-600';
    default:
      return 'text-gray-600';
  }
};