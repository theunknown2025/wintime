import React from 'react';
import { Users, Building } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

interface StepFiveRecapProps {
  formeJuridique: string;
  capitalSocial?: number;
  personnesPhysiques?: Array<{
    nom: string;
    prenom: string;
    pourcentage: number;
    nationalite: string;
    role?: string;
    isGerant?: boolean;
  }>;
  personnesMorales?: Array<{
    nomSociete: string;
    pourcentage: number;
    numeroRC: string;
    activite: string;
    isPresident?: boolean;
    representant?: {
      nom: string;
      prenom: string;
    };
  }>;
  sarlauData?: {
    nom: string;
    prenom: string;
    nationalite: string;
    isGerant: boolean;
  };
  onEdit?: () => void;
}

const StepFiveRecap: React.FC<StepFiveRecapProps> = ({
  formeJuridique,
  capitalSocial,
  personnesPhysiques = [],
  personnesMorales = [],
  sarlauData,
  onEdit
}) => {
  const formatCapital = (value?: number) => {
    if (!value) return '0';
    return new Intl.NumberFormat('fr-FR').format(value);
  };

  const renderSarlauContent = () => {
    if (!sarlauData) return null;
    return (
      <div className="space-y-4">
        <div>
          <p className="font-semibold">Capital Social:</p>
          <p>{formatCapital(capitalSocial)} MAD</p>
        </div>
        <div>
          <p className="font-semibold">Associé Unique:</p>
          <p>{sarlauData.nom} {sarlauData.prenom}</p>
          <p>Nationalité: {sarlauData.nationalite}</p>
          <p>Rôle: {sarlauData.isGerant ? 'Gérant' : 'Non gérant'}</p>
        </div>
      </div>
    );
  };

  const renderSarlSasContent = () => {
    return (
      <div className="space-y-4">
        <div>
          <p className="font-semibold">Capital Social:</p>
          <p>{formatCapital(capitalSocial)} MAD</p>
        </div>
        
        {personnesPhysiques.length > 0 && (
          <div>
            <p className="font-semibold mb-2">Personnes Physiques:</p>
            <ul className="list-disc list-inside space-y-2">
              {personnesPhysiques.map((personne, index) => (
                <li key={index}>
                  {personne.nom} {personne.prenom} ({personne.pourcentage}%) - 
                  {personne.role || (personne.isGerant ? 'Gérant' : 'Associé')}
                </li>
              ))}
            </ul>
          </div>
        )}

        {personnesMorales.length > 0 && (
          <div>
            <p className="font-semibold mb-2">Personnes Morales:</p>
            <ul className="list-disc list-inside space-y-2">
              {personnesMorales.map((societe, index) => (
                <li key={index}>
                  {societe.nomSociete} ({societe.pourcentage}%) - 
                  {societe.isPresident ? 'Président' : 'Actionnaire'}
                  {societe.representant && (
                    <span className="text-sm text-gray-600">
                      <br />Représentée par: {societe.representant.nom} {societe.representant.prenom}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  return (
    <AccordionItem value="step-5">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          <span>ACTIONNAIRES/ASSOCIÉS</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              {formeJuridique.toLowerCase() === 'sarlau' 
                ? renderSarlauContent()
                : renderSarlSasContent()
              }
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

export default StepFiveRecap; 