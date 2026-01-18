import React from 'react';
import { FileText } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

interface StepThreeRecapProps {
  locationType?: 'domiciliation' | 'bail';
  domiciliationTrustUs?: boolean;
  domiciliationFileName?: string;
  bailAssistance?: boolean;
  bailFileName?: string;
  onEdit?: () => void;
}

const StepThreeRecap: React.FC<StepThreeRecapProps> = ({
  locationType,
  domiciliationTrustUs,
  domiciliationFileName,
  bailAssistance,
  bailFileName,
  onEdit
}) => {
  return (
    <AccordionItem value="step-3">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          <span>DOCUMENTS CRÉATION</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="mb-4">
                <p className="font-semibold">Type de local:</p>
                <p>{locationType === 'domiciliation' ? 'Domiciliation' : 'Bail commercial'}</p>
              </div>

              {locationType === 'domiciliation' && (
                <div className="mb-4">
                  <p className="font-semibold">Service de domiciliation:</p>
                  <p>{domiciliationTrustUs ? 'Faire confiance à Wintime' : 'Document fourni'}</p>
                  {!domiciliationTrustUs && domiciliationFileName && (
                    <p className="text-sm text-gray-600">
                      Document: {domiciliationFileName}
                    </p>
                  )}
                </div>
              )}

              {locationType === 'bail' && (
                <div className="mb-4">
                  <p className="font-semibold">Bail commercial:</p>
                  <p>{bailAssistance ? 'Assistance requise' : 'Document fourni'}</p>
                  {!bailAssistance && bailFileName && (
                    <p className="text-sm text-gray-600">
                      Document: {bailFileName}
                    </p>
                  )}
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

export default StepThreeRecap; 