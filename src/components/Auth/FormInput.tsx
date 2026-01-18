import React, { useState } from 'react';

interface FormInputProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
  error?: string;
  name: string;
}

const FormInput: React.FC<FormInputProps> = ({
  id,
  label,
  type,
  value,
  onChange,
  required = false,
  error,
  name,
}) => {
  const [focused, setFocused] = useState(false);
  
  return (
    <div className="mb-4 relative">
      <div className="relative">
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          required={required}
          className={`
            peer w-full px-4 py-3 rounded-lg border bg-white/5 backdrop-blur-sm transition-all duration-300 ease-in-out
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
      </div>
      {error && (
        <div className="text-red-500 text-xs mt-1 absolute -bottom-5 left-0 animate-fadeIn">
          {error}
        </div>
      )}
    </div>
  );
};

export default FormInput;