import React from 'react';

interface IllustrationProps {
  className?: string;
}

// Use the actual SVG file provided by the user
export const PeopleIllustration: React.FC<IllustrationProps> = ({ className = "" }) => (
  <div className={`relative ${className}`}>
    <img 
      src="/images/people_no_background.svg" 
      alt="People illustration" 
      className="w-full h-full object-contain"
    />
  </div>
);

// Background pattern component
export const BackgroundPattern: React.FC<IllustrationProps> = ({ className = "" }) => (
  <div className={`absolute inset-0 ${className}`}>
    <div className="absolute inset-0 opacity-5">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" className="text-blue-200"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>
    </div>
  </div>
);

// Export the people illustration as both woman and man for backward compatibility
export const WomanIllustration = PeopleIllustration;
export const ManIllustration = PeopleIllustration; 