import React from 'react';

interface Step {
  title: string;
  description: string;
}

interface FD_ProgressBarProps {
  steps: Step[];
  currentStep: number;
}

const FD_ProgressBar: React.FC<FD_ProgressBarProps> = ({ steps, currentStep }) => {
  return (
    <div className="py-6">
      {/* Desktop version */}
      <div className="hidden sm:block">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const isCompleted = index < currentStep;
            const isCurrent = index === currentStep;
            
            return (
              <React.Fragment key={index}>
                <div className="flex flex-col items-center flex-1">
                  <div className="flex items-center mb-2 w-full">
                    <div
                      className={`flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full
                        ${isCompleted
                          ? 'bg-blue-600 text-white'
                          : isCurrent
                          ? 'border-2 border-blue-600 text-blue-600 bg-blue-50'
                          : 'border border-gray-300 text-gray-500 bg-white'
                        }
                      `}
                    >
                      {isCompleted ? (
                        <svg 
                          xmlns="http://www.w3.org/2000/svg" 
                          className="h-6 w-6 text-white" 
                          viewBox="0 0 20 20" 
                          fill="currentColor"
                        >
                          <path 
                            fillRule="evenodd" 
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                            clipRule="evenodd" 
                          />
                        </svg>
                      ) : (
                        <span className="font-semibold">{index + 1}</span>
                      )}
                    </div>
                    
                    {/* Connector line */}
                    {index < steps.length - 1 && (
                      <div 
                        className={`h-0.5 flex-grow mx-2 ${
                          isCompleted ? 'bg-blue-600' : 'bg-gray-300'
                        }`}
                      />
                    )}
                  </div>
                  
                  <div className="text-center mt-2">
                    <span 
                      className={`text-xs font-semibold block
                        ${isCurrent ? 'text-blue-700' : isCompleted ? 'text-blue-600' : 'text-gray-500'}
                      `}
                    >
                      {step.title}
                    </span>
                    <p className="text-xs text-gray-500 mt-1">{step.description}</p>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
      
      {/* Mobile version */}
      <div className="sm:hidden">
        <div className="space-y-4">
          {steps.map((step, index) => {
            const isCompleted = index < currentStep;
            const isCurrent = index === currentStep;
            
            return (
              <div 
                key={index}
                className={`flex items-center p-3 rounded-lg border ${
                  isCurrent ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200'
                }`}
              >
                <div
                  className={`flex-shrink-0 h-8 w-8 flex items-center justify-center rounded-full mr-3 ${
                    isCompleted
                      ? 'bg-blue-600 text-white'
                      : isCurrent
                      ? 'border-2 border-blue-600 text-blue-600'
                      : 'border border-gray-300 text-gray-500'
                  }`}
                >
                  {isCompleted ? (
                    <svg 
                      xmlns="http://www.w3.org/2000/svg" 
                      className="h-5 w-5 text-white" 
                      viewBox="0 0 20 20" 
                      fill="currentColor"
                    >
                      <path 
                        fillRule="evenodd" 
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                        clipRule="evenodd" 
                      />
                    </svg>
                  ) : (
                    <span className="text-sm font-semibold">{index + 1}</span>
                  )}
                </div>
                <div className="flex-1">
                  <span 
                    className={`text-sm font-medium block ${
                      isCurrent ? 'text-blue-700' : isCompleted ? 'text-blue-600' : 'text-gray-500'
                    }`}
                  >
                    {step.title}
                  </span>
                  <p className="text-xs text-gray-500">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FD_ProgressBar;

