import React from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../../ui/accordion';
import ClientInfoFetcher from './ClientInfoFetcher';
import SecteurActiviteFetcher from './SecteurActiviteFetcher';
import DocumentCreationFetcher from './DocumentCreationFetcher';
import ActionnairesFetcher from './ActionnairesFetcher';
import GeranceFetcher from './GeranceFetcher';
import ComplementaryElementsFetcher from './ComplementaryElementsFetcher';
import PaymentFetcher from './PaymentFetcher';

interface DemandeDetails {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure: string;
  meeting_date: string | null;
  city: string;
  timeframe: string;
  status: string;
  step: string;
  created_at: string;
  updated_at: string;
  capital_social: number | null;
  step7_completed: boolean;
  edited_by: string | null;
  users: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
  secteurActivite?: any;
  complementaryElements?: any;
  associes?: any;
  actionnaires?: any;
  gerance?: any;
  president?: any;
  documentCreation?: {
    has_certificate: boolean;
    certificate_file?: string;
    company_names: string[];
    location_type: 'domiciliation' | 'bail';
    domiciliation_trust_us: boolean;
    domiciliation_file?: string;
    bail_assistance: boolean;
    bail_file?: string;
  };
}

interface VersionEntrepriseProps {
  demande: DemandeDetails;
  accordionValue: string[];
  onAccordionValueChange: (value: string[]) => void;
}

const VersionEntreprise: React.FC<VersionEntrepriseProps> = ({ demande, accordionValue, onAccordionValueChange }) => {
  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  return (
    <div className="space-y-6">
      <Accordion 
        type="multiple" 
        className="w-full space-y-4"
        value={accordionValue}
        onValueChange={onAccordionValueChange}
      >
        {/* Step 1: Forme Juridique */}
        <AccordionItem value="forme-juridique" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">⚖️</span>
              Forme Juridique
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div><strong>Forme juridique:</strong> {demande.forme_juridique}</div>
              <div><strong>Structure:</strong> {demande.structure}</div>
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Step 2: Information Création */}
        <AccordionItem value="info-creation" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-green-100 text-green-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">🏗️</span>
              Information Création
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <div className="grid grid-cols-1 gap-2 text-sm">
              <div><strong>Ville:</strong> {demande.city}</div>
              {demande.meeting_date && (
                <div><strong>Date de rendez-vous:</strong> {formatDate(demande.meeting_date)}</div>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Step 3: Secteur d'activité */}
        <AccordionItem value="secteur-activite" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-blue-100 text-blue-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">🏢</span>
              Secteur d'Activité
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <SecteurActiviteFetcher demandeId={demande.id} />
          </AccordionContent>
        </AccordionItem>

        {/* Step 4: Documents Création */}
        <AccordionItem value="documents-creation" className="border rounded-lg">
          <AccordionTrigger className="px-4 py-3 hover:no-underline">
            <h3 className="text-lg font-semibold flex items-center">
              <span className="bg-yellow-100 text-yellow-800 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold mr-2">📄</span>
              Documents Création
            </h3>
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-4">
            <DocumentCreationFetcher demandeId={demande.id} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
};

export default VersionEntreprise; 