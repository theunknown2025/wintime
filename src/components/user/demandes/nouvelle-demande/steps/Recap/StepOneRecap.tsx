import React from 'react';
import { FileText } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

interface StepOneRecapProps {
  companyNames?: string[];
  onEdit?: () => void;
}

const StepOneRecap: React.FC<StepOneRecapProps> = ({ companyNames = [], onEdit }) => {
  return (
    <AccordionItem value="step-1">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          <span>NOMS DE L'ENTREPRISE</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <p className="font-semibold mb-2">Propositions de noms:</p>
              <ul className="list-disc list-inside space-y-1">
                {companyNames.map((name, index) => (
                  <li key={index}>{name}</li>
                ))}
              </ul>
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

export default StepOneRecap; 