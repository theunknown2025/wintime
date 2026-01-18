import React from 'react';

interface StepIndicatorProps {
  steps: string[];
  activeStep: number;
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ steps, activeStep }) => {
  return (
    <div className="flex items-center justify-center w-full mb-4">
      {steps.map((step, index) => (
        <React.Fragment key={index}>
          <div className="flex flex-col items-center">
            <div 
              className={`
                w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium
                transition-all duration-300 ease-in-out shadow-md
                ${activeStep >= index 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 text-gray-600'}
              `}
            >
              {index + 1}
            </div>
            <div className="text-sm font-medium mt-2 text-center max-w-[120px]">
              {step}
            </div>
          </div>
          
          {index < steps.length - 1 && (
            <div 
              className={`
                h-0.5 flex-1 mx-2 transition-all duration-500 ease-in-out
                ${activeStep > index ? 'bg-blue-600' : 'bg-gray-300'}
              `}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

export default StepIndicator;