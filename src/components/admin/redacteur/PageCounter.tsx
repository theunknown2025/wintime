import React from 'react';

interface PageCounterProps {
  pageCount: number;
  wordCount: number;
  characterCount?: number;
  estimatedReadingTime?: number;
  className?: string;
}

const PageCounter: React.FC<PageCounterProps> = ({
  pageCount,
  wordCount,
  characterCount,
  estimatedReadingTime,
  className = ''
}) => {
  // Calculate reading time (average 250 words per minute)
  const readingTime = estimatedReadingTime || Math.ceil(wordCount / 250);
  
  // Estimate words per page (standard A4: ~250-300 words)
  const wordsPerPage = 250;
  const estimatedWordsForPages = Math.round(pageCount * wordsPerPage);

  return (
    <div className={`bg-gradient-to-r from-blue-50 to-blue-50 border border-gray-200 rounded-lg p-4 ${className}`}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Page Count */}
        <div className="text-center">
          <div className="flex items-center justify-center mb-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14,2 14,8 20,8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10,9 9,9 8,9"></polyline>
            </svg>
          </div>
          <div className="text-2xl font-bold text-blue-600">{pageCount}</div>
          <div className="text-sm text-gray-600">Page{pageCount > 1 ? 's' : ''}</div>
        </div>

        {/* Word Count */}
        <div className="text-center">
          <div className="flex items-center justify-center mb-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600">
              <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
            </svg>
          </div>
          <div className="text-2xl font-bold text-green-600">{wordCount.toLocaleString()}</div>
          <div className="text-sm text-gray-600">Mots</div>
        </div>

        {/* Character Count (if provided) */}
        {characterCount !== undefined && (
          <div className="text-center">
            <div className="flex items-center justify-center mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-600">
                <path d="M4 7V4a2 2 0 0 1 2-2h8.5L20 7.5V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3"></path>
                <polyline points="14,2 14,8 20,8"></polyline>
                <path d="M10 20v-1a2 2 0 1 1 4 0v1a2 2 0 1 1-4 0Z"></path>
              </svg>
            </div>
            <div className="text-2xl font-bold text-blue-600">{characterCount.toLocaleString()}</div>
            <div className="text-sm text-gray-600">Caractères</div>
          </div>
        )}

        {/* Reading Time */}
        <div className="text-center">
          <div className="flex items-center justify-center mb-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-orange-600">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12,6 12,12 16,14"></polyline>
            </svg>
          </div>
          <div className="text-2xl font-bold text-orange-600">{readingTime}</div>
          <div className="text-sm text-gray-600">Min de lecture</div>
        </div>
      </div>

      {/* Additional Statistics */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex justify-between items-center text-sm text-gray-600">
          <span>Format A4 • ~{wordsPerPage} mots/page</span>
          <span>
            {wordCount > estimatedWordsForPages 
              ? `+${wordCount - estimatedWordsForPages} mots au-dessus de la moyenne`
              : `${estimatedWordsForPages - wordCount} mots sous la moyenne`
            }
          </span>
        </div>
        
        {/* Progress bar for page density */}
        <div className="mt-2">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Densité de page</span>
            <span>{Math.round((wordCount / (pageCount * wordsPerPage)) * 100)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ 
                width: `${Math.min(100, (wordCount / (pageCount * wordsPerPage)) * 100)}%` 
              }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PageCounter; 