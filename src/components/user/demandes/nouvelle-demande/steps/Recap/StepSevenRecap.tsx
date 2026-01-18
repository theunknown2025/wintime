import React from 'react';
import { FileText, Calculator, Plus } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

interface ComplementaryElement {
  id: string;
  name: string;
  description: string;
  filePath?: string;
}

interface StepSevenRecapProps {
  complementaryElements?: ComplementaryElement[];
  accountingService?: boolean;
  onEdit?: () => void;
}

const StepSevenRecap: React.FC<StepSevenRecapProps> = ({
  complementaryElements = [],
  accountingService = false,
  onEdit
}) => {
  return (
    <AccordionItem value="step-7">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <Plus className="h-5 w-5" />
          <span>ÉLÉMENTS COMPLÉMENTAIRES</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              {complementaryElements.length > 0 ? (
                <div className="mb-6">
                  <p className="font-semibold mb-2">Documents complémentaires:</p>
                  <ul className="list-disc list-inside space-y-3">
                    {complementaryElements.map((element) => (
                      <li key={element.id} className="text-gray-700">
                        <span className="font-medium">{element.name}</span>
                        {element.description && (
                          <p className="ml-6 text-sm text-gray-600">{element.description}</p>
                        )}
                        {element.filePath && (
                          <p className="ml-6 text-sm text-blue-600">
                            Document fourni: {element.filePath.split('/').pop()}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-gray-600 italic">Aucun document complémentaire requis</p>
              )}

              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-gray-600" />
                  <p className="font-semibold">Service de comptabilité:</p>
                </div>
                <p className="mt-1">
                  {accountingService ? 'Oui, je souhaite bénéficier du service' : 'Non, je ne souhaite pas bénéficier du service'}
                </p>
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

export default StepSevenRecap; 