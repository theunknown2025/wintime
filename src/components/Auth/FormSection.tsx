import React from 'react';

interface FormSectionProps {
  title: string;
  children: React.ReactNode;
}

const FormSection: React.FC<FormSectionProps> = ({ title, children }) => {
  return (
    <div className="mb-6 animate-fadeIn">
      <h2 className="text-xl font-medium text-gray-800 mb-4 border-b-2 border-blue-600 pb-2">{title}</h2>
      <div className="space-y-5">
        {children}
      </div>
    </div>
  );
};

export default FormSection;