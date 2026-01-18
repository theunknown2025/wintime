import React, { useState } from 'react';

interface Step {
  title: string;
  description: string;
  longDescription: string;
}

interface ProgressBarProps {
  steps: Step[];
  currentStep: number;
  onStepClick?: (stepIndex: number) => void;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ steps, currentStep, onStepClick }) => {
  const isClickable = !!onStepClick;
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  
  // Function to chunk steps into rows of 5
  const chunkSteps = (stepsArray: Step[], chunkSize: number = 5) => {
    const result = [];
    for (let i = 0; i < stepsArray.length; i += chunkSize) {
      result.push(stepsArray.slice(i, i + chunkSize));
    }
    return result;
  };
  
  const stepRows = chunkSteps(steps);

  return (
    <div className="py-6">
      {/* Desktop version */}
      <div className="hidden sm:block">
        {stepRows.map((row, rowIndex) => (
          <div key={`row-${rowIndex}`} className="mb-8 relative">
            {/* Row connector from previous row */}
            {rowIndex > 0 && (
              <div className="absolute -top-4 left-4 w-0.5 h-4 bg-gray-300"></div>
            )}
            
            {/* Steps in current row */}
            <div className="grid grid-cols-5 gap-4">
              {row.map((step, colIndex) => {
                const stepIndex = rowIndex * 5 + colIndex;
                const isCompleted = stepIndex < currentStep;
                const isCurrent = stepIndex === currentStep;
                
                return (
                  <div 
                    key={stepIndex} 
                    className={`flex flex-col ${isClickable ? 'cursor-pointer' : ''} ${!isClickable && stepIndex > 1 ? 'opacity-60' : ''}`}
                    onClick={() => isClickable && onStepClick(stepIndex)}
                  >
                    <div className="flex items-center mb-2">
                      <div
                        className={`flex-shrink-0 h-8 w-8 flex items-center justify-center rounded-full
                          ${isCompleted
                            ? 'bg-blue-600'
                            : isCurrent
                            ? 'border-2 border-blue-600 text-blue-600'
                            : 'border border-gray-300 text-gray-500'
                          }
                        `}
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
                          <span>{stepIndex + 1}</span>
                        )}
                      </div>
                      
                      {/* Horizontal connector */}
                      {colIndex < row.length - 1 && (
                        <div className={`h-0.5 bg-gray-300 flex-grow mx-2`}></div>
                      )}
                    </div>
                    
                    <div className="pl-1 relative">
                      <span 
                        className={`text-xs font-semibold tracking-wide uppercase block
                          ${isCurrent ? 'text-blue-700' : isCompleted ? 'text-blue-600' : 'text-gray-500'}
                        `}
                      >
                        {step.title}
                      </span>
                      <div className="flex items-center space-x-1">
                        <p className="text-xs text-gray-500 truncate">{step.description}</p>
                        <div 
                          className="relative inline-flex"
                          onMouseEnter={() => setHoveredStep(stepIndex)}
                          onMouseLeave={() => setHoveredStep(null)}
                        >
                          <div className="w-3 h-3 rounded-full bg-gray-400 flex items-center justify-center cursor-help">
                            <span className="text-white text-[8px] font-bold">i</span>
                          </div>
                          
                          {/* Tooltip */}
                          {hoveredStep === stepIndex && (
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 z-50">
                              <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 max-w-xs shadow-lg">
                                <div className="whitespace-normal">{step.longDescription}</div>
                                {/* Arrow */}
                                <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {/* Vertical connector to next row */}
            {rowIndex < stepRows.length - 1 && (
              <div className="absolute left-4 -bottom-4 h-4 w-0.5 bg-gray-300"></div>
            )}
          </div>
        ))}
      </div>
      
      {/* Mobile version - 2 columns grid */}
      <div className="sm:hidden">
        <div className="grid grid-cols-2 gap-3">
          {steps.map((step, index) => {
            const isCompleted = index < currentStep;
            const isCurrent = index === currentStep;
            
            return (
              <div 
                key={index} 
                className={`p-3 rounded-md border ${
                  isCurrent ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-200'
                } ${isClickable ? 'cursor-pointer' : ''} ${!isClickable && index > 1 ? 'opacity-60' : ''}`}
                onClick={() => isClickable && onStepClick(index)}
              >
                <div className="flex items-center mb-1">
                  <div
                    className={`flex-shrink-0 h-6 w-6 flex items-center justify-center rounded-full mr-2 ${
                      isCompleted
                        ? 'bg-blue-600'
                        : isCurrent
                        ? 'border-2 border-blue-600 text-blue-600'
                        : 'border border-gray-300 text-gray-500'
                    }`}
                  >
                    {isCompleted ? (
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-4 w-4 text-white" 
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
                      <span className="text-xs">{index + 1}</span>
                    )}
                  </div>
                  <span 
                    className={`text-xs font-medium truncate ${
                      isCurrent ? 'text-blue-700' : isCompleted ? 'text-blue-600' : 'text-gray-500'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                <div className="ml-8 relative">
                  <div className="flex items-center space-x-1">
                    <span className="text-xs text-gray-500 line-clamp-2 flex-1">{step.description}</span>
                    <div 
                      className="relative inline-flex"
                      onMouseEnter={() => setHoveredStep(index)}
                      onMouseLeave={() => setHoveredStep(null)}
                    >
                      <div className="w-3 h-3 rounded-full bg-gray-400 flex items-center justify-center cursor-help">
                        <span className="text-white text-[8px] font-bold">i</span>
                      </div>
                      
                      {/* Tooltip */}
                      {hoveredStep === index && (
                        <div className="absolute bottom-full right-0 mb-2 z-50">
                          <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 max-w-xs shadow-lg">
                            <div className="whitespace-normal">{step.longDescription}</div>
                            {/* Arrow */}
                            <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ProgressBar; 