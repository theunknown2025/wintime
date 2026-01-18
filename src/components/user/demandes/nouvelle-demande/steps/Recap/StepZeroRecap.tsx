import React from 'react';
import { Building } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

const formeJuridiqueLabels: Record<string, string> = {
  'sas': 'SAS',
  'sarl': 'SARL',
  'sa': 'SA',
  'sci': 'SCI',
  'succursale': 'Succursale'
};

const structureLabels: Record<string, string> = {
  'seul': 'En tant qu\'entrepreneur individuel',
  'plusieurs': 'En tant que société avec plusieurs associés'
};

interface StepZeroRecapProps {
  formeJuridique: string;
  structure: string;
  companyNames?: string[];
  onEdit?: () => void;
}

const StepZeroRecap: React.FC<StepZeroRecapProps> = ({ 
  formeJuridique, 
  structure, 
  companyNames = [],
  onEdit 
}) => {
  const getFormeJuridiqueLabel = (forme: string) => {
    switch (forme.toLowerCase()) {
      case 'sarl': return 'SARL (Société à Responsabilité Limitée)';
      case 'sas': return 'SAS (Société par Actions Simplifiée)';
      case 'sarlau': return 'SARL AU (Société à Responsabilité Limitée à Associé Unique)';
      case 'sasau': return 'SAS AU (Société par Actions Simplifiée à Associé Unique)';
      case 'sa': return 'SA (Société Anonyme)';
      case 'sci': return 'SCI (Société Civile Immobilière)';
      case 'succursale': return 'Succursale';
      default: return forme.toUpperCase();
    }
  };

  const getStructureLabel = (struct: string) => {
    switch (struct.toLowerCase()) {
      case 'seul': return 'Entrepreneur seul';
      case 'plusieurs': return 'Plusieurs associés';
      default: return struct;
    }
  };

  return (
    <AccordionItem value="step-zero">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          <span>FORME JURIDIQUE</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold">Forme juridique:</p>
                  <p>{getFormeJuridiqueLabel(formeJuridique)}</p>
                </div>
                {structure && (
                  <div>
                    <p className="font-semibold">Structure:</p>
                    <p>{getStructureLabel(structure)}</p>
                  </div>
                )}
              </div>
              {companyNames && companyNames.length > 0 && companyNames.some(name => name.trim()) && (
                <div className="mt-4">
                  <p className="font-semibold mb-2">Propositions de noms:</p>
                  <ul className="list-disc list-inside space-y-1">
                    {companyNames.filter(name => name.trim()).map((name, index) => (
                      <li key={index}>{name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {onEdit && (
              <button
                onClick={onEdit}
                className="text-blue-600 hover:text-blue-800"
              >
                Modifier
              </button>
            )}
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
};

export default StepZeroRecap; 