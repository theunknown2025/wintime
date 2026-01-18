import React from 'react';
import { MapPin } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

const cityLabels: Record<string, string> = {
  'casablanca': 'Casablanca',
  'rabat': 'Rabat',
  'marrakech': 'Marrakech',
  'tanger': 'Tanger',
  'fes': 'Fès',
  'dakhla': 'Dakhla',
  'agadir': 'Agadir'
};

const timeframeLabels: Record<string, string> = {
  'asap': 'Dès que possible',
  'month': 'Dans le mois',
  'year': 'Dans l\'année'
};

interface StepInformationCreationRecapProps {
  city?: string;
  timeframe?: string;
  onEdit?: () => void;
}

const StepInformationCreationRecap: React.FC<StepInformationCreationRecapProps> = ({ 
  city, 
  timeframe, 
  onEdit 
}) => {
  return (
    <AccordionItem value="step-information-creation">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          <span>INFORMATION CRÉATION</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {city && (
                  <div>
                    <p className="font-semibold">Ville:</p>
                    <p>{cityLabels[city] || city}</p>
                  </div>
                )}
                {timeframe && (
                  <div>
                    <p className="font-semibold">Délai:</p>
                    <p>{timeframeLabels[timeframe] || timeframe}</p>
                  </div>
                )}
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

export default StepInformationCreationRecap; 