import React from 'react';
import { Briefcase } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

const secteurLabels: Record<string, string> = {
  'e-commerce': 'E-commerce',
  'import-export': 'Import & Export',
  'alimentation-restauration': 'Alimentation & Restauration',
  'consultants': 'Consultants',
  'information-web': 'Information & Web',
  'automobile-transport': 'Automobile & Transport',
  'commerce': 'Commerce',
  'services-entreprises': 'Services aux entreprises',
  'autres': 'Autres'
};

interface StepTwoRecapProps {
  secteur: string;
  autre_secteur?: string | null;
  description: string;
  onEdit?: () => void;
}

const StepTwoRecap: React.FC<StepTwoRecapProps> = ({ 
  secteur, 
  autre_secteur, 
  description, 
  onEdit 
}) => {
  return (
    <AccordionItem value="step-2">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <Briefcase className="h-5 w-5" />
          <span>SECTEUR D'ACTIVITÉ</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="mb-4">
                <p className="font-semibold">Secteur:</p>
                <p>{secteur === 'autres' ? autre_secteur : secteurLabels[secteur] || secteur}</p>
              </div>
              <div>
                <p className="font-semibold">Description de l'activité:</p>
                <p className="whitespace-pre-wrap">{description}</p>
              </div>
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

export default StepTwoRecap; 