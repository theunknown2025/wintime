import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../ui/accordion';
import ActionnairesFetcher from './EntrepriseDisplay/ActionnairesFetcher';
import GeranceFetcher from './EntrepriseDisplay/GeranceFetcher';
import ComplementaryElementsFetcher from './EntrepriseDisplay/ComplementaryElementsFetcher';
import PaymentFetcher from './EntrepriseDisplay/PaymentFetcher';

interface UnifiedDemandeSectionsProps {
  // We reuse the DemandeDetails shape from ListDemandes without re-declaring it
  // to keep this component flexible.
  demande: any;
  accordionValue: string[];
  onAccordionValueChange: (value: string[]) => void;
  showHeader?: boolean;
}

const UnifiedDemandeSections: React.FC<UnifiedDemandeSectionsProps> = ({
  demande,
  accordionValue,
  onAccordionValueChange,
  showHeader = true,
}) => {
  const baseDemande = demande._originalDemande || demande;
  const formeJuridique = baseDemande.forme_juridique;
  const structure = baseDemande.structure;
  const demandeId = baseDemande.id;
  const capitalSocial = baseDemande.capital_social as number | null | undefined;

  return (
    <div className="mt-6">
      {showHeader && (
        <h2 className="text-lg font-semibold mb-3">
          Sections communes
          <span className="ml-2 text-sm font-normal text-gray-500">
            (Actionnaires/Associés, Gérance, Éléments complémentaires, Paiement)
          </span>
        </h2>
      )}
      <Accordion
        type="multiple"
        className="w-full space-y-4"
        value={accordionValue}
        onValueChange={onAccordionValueChange}
      >
        {/* Actionnaires / Associés */}
        <AccordionItem value="actionnaires-associes" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-orange-100 text-orange-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">
                👥
              </span>
              Actionnaires/Associés
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            {typeof capitalSocial === 'number' && (
              <div className="mb-3 text-sm">
                <span className="font-semibold">Capital social:</span>{' '}
                <span className="font-medium text-gray-900">
                  {capitalSocial.toLocaleString('fr-FR')} MAD
                </span>
              </div>
            )}
            <ActionnairesFetcher
              demandeId={demandeId}
              formeJuridique={formeJuridique}
              structure={structure}
            />
          </AccordionContent>
        </AccordionItem>

        {/* Gérance */}
        <AccordionItem value="gerance" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-indigo-100 text-indigo-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">
                👔
              </span>
              Gérance
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <GeranceFetcher
              demandeId={demandeId}
              formeJuridique={formeJuridique}
              structure={structure}
            />
          </AccordionContent>
        </AccordionItem>

        {/* Éléments complémentaires */}
        <AccordionItem value="elements-complementaires" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-pink-100 text-pink-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">
                ⚙️
              </span>
              Éléments complémentaires
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <ComplementaryElementsFetcher demandeId={demandeId} />
          </AccordionContent>
        </AccordionItem>

        {/* Paiement */}
        <AccordionItem value="paiement" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-red-100 text-red-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">
                💳
              </span>
              Paiement
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <PaymentFetcher demandeId={demandeId} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default UnifiedDemandeSections;


