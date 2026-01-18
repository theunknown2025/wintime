import React from 'react';
import { Users, UserCheck } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

interface GerantNonAssocie {
  nom: string;
  prenom: string;
  nationalite: string;
}

interface StepSixRecapProps {
  hasGerantsNonAssocies: string;
  nombreGerants?: number;
  gerants?: GerantNonAssocie[];
  typeGerance?: string;
  onEdit?: () => void;
}

const StepSixRecap: React.FC<StepSixRecapProps> = ({
  hasGerantsNonAssocies,
  nombreGerants = 0,
  gerants = [],
  typeGerance,
  onEdit
}) => {
  return (
    <AccordionItem value="step-6">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <UserCheck className="h-5 w-5" />
          <span>GÉRANCE</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="mb-4">
                <p className="font-semibold">Gérants non associés:</p>
                <p>{hasGerantsNonAssocies === 'oui' ? 'Oui' : 'Non'}</p>
              </div>

              {hasGerantsNonAssocies === 'oui' && (
                <>
                  <div className="mb-4">
                    <p className="font-semibold">Nombre de gérants:</p>
                    <p>{nombreGerants}</p>
                  </div>

                  <div className="mb-4">
                    <p className="font-semibold">Liste des gérants:</p>
                    <ul className="list-disc list-inside space-y-2">
                      {gerants.map((gerant, index) => (
                        <li key={index}>
                          {gerant.nom} {gerant.prenom} - {gerant.nationalite}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {typeGerance && (
                    <div>
                      <p className="font-semibold">Type de gérance:</p>
                      <p className="capitalize">{typeGerance}</p>
                      <p className="text-sm text-gray-600 mt-1">
                        {typeGerance === 'conjointe' 
                          ? 'Seul l\'accord des co-gérants peut engager la société vis-à-vis des tiers.'
                          : 'Chaque co-gérant peut engager seul la société vis-à-vis des tiers.'}
                      </p>
                    </div>
                  )}
                </>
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

export default StepSixRecap; 