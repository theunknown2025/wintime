import React, { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Accordion } from '../../../../../../components/ui/accordion';
import { supabase } from '../../../../../../utils/supabaseClient';
import { fileUploadService } from '../../../../../../utils/fileUploadService';
import { getUserDemandes } from '../../../../../../services/demandeService';
import { getSecteurActivite } from '../../../../../../services/secteurActiviteService';
import { User } from '../../../../../../utils/userService';
import { getSarlauAssocieByDemandeId } from '../../../../../../services/sarlauService';
import { getSarlAssocies, getCapitalSocial } from '../../../../../../services/sarlService';
import { getSarlGeranceByDemandeId } from '../../../../../../services/sarlGeranceService';
import { getComplementaryElements } from '../../../../../../services/complementaryElementsService';
import { getPaymentInfo } from '../../../../../../services/paymentService';
import { toast } from 'sonner';

import StepZeroRecap from './StepZeroRecap';
import StepOneRecap from './StepOneRecap';
import StepInformationCreationRecap from './StepInformationCreationRecap';
import StepTwoRecap from './StepTwoRecap';
import StepThreeRecap from './StepThreeRecap';
import StepFiveRecap from './StepFiveRecap';
import StepSixRecap from './StepSixRecap';
import StepSevenRecap from './StepSevenRecap';
import StepEightRecap from './StepEightRecap';

interface RecapProps {
  formData: {
    formeJuridique: string;
    structure: string;
    city?: string;
    timeframe?: string;
    companyNames?: string[];
    locationType?: 'domiciliation' | 'bail';
    domiciliationTrustUs?: boolean;
    bailAssistance?: boolean;
    complementaryElements?: Array<{
      id: string;
      name: string;
      description: string;
      filePath?: string;
    }>;
    accountingService?: boolean;
    paymentMethod?: string;
    paymentAmount?: number;
    paymentStatus?: string;
  };
  onPrevious: () => void;
  onSubmit: () => void;
  onEditStep?: (step: number) => void;
  user: User;
  demandeId?: string | null;
}

const Recap: React.FC<RecapProps> = ({
  formData,
  onPrevious,
  onSubmit,
  onEditStep,
  user,
  demandeId
}) => {
  const [loading, setLoading] = useState(true);
  const [secteurData, setSecteurData] = useState<{
    secteur: string;
    autre_secteur?: string | null;
    description: string;
  } | null>(null);
  
  const [informationCreationData, setInformationCreationData] = useState<{
    city?: string;
    timeframe?: string;
  }>({});
  
  const [capitalData, setCapitalData] = useState<{
    capitalSocial?: number;
    personnesPhysiques?: any[];
    personnesMorales?: any[];
    sarlauData?: any;
  }>({});

  const [geranceData, setGeranceData] = useState<{
    hasGerantsNonAssocies: string;
    nombreGerants?: number;
    gerants?: any[];
    typeGerance?: string;
  }>({
    hasGerantsNonAssocies: 'non'
  });

  const [savedFiles, setSavedFiles] = useState<{
    domiciliationFileName?: string;
    bailFileName?: string;
  }>({
    domiciliationFileName: undefined,
    bailFileName: undefined
  });

  const [complementaryData, setComplementaryData] = useState<{
    elements?: Array<{
      id: string;
      name: string;
      description: string;
      filePath?: string;
    }>;
    accountingService?: boolean | null;
  }>({});

  const [paymentData, setPaymentData] = useState<{
    paymentMethod?: string;
    paymentAmount?: number;
    paymentStatus?: string;
  }>({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        console.log('🔍 [Recap/index.tsx] Received demandeId prop:', demandeId);
        console.log('🔍 [Recap/index.tsx] Forme juridique:', formData.formeJuridique);
        
        if (!user.id) {
          console.error('User ID not defined');
          return;
        }

        // Use the specific demandeId if provided, otherwise fall back to finding a draft
        let targetDemandeId = demandeId;
        console.log('🎯 [Recap/index.tsx] Target demandeId to fetch:', targetDemandeId);
        
        if (!targetDemandeId) {
          const { demandes, error: demandesError } = await getUserDemandes(user.id);
          if (demandesError) throw demandesError;
          
          if (demandes && demandes.length > 0) {
            const draftDemande = demandes.find(d => d.status === 'draft');
            targetDemandeId = draftDemande?.id;
          }
        }

        if (!targetDemandeId) {
          console.error('No demande ID available');
          return;
        }

        // Fetch the specific demande to get its data
        console.log('🔍 [Recap/index.tsx] Fetching demande data for ID:', targetDemandeId);
        const { data: demandeData, error: demandeError } = await supabase
          .from('demandes')
          .select('*')
          .eq('id', targetDemandeId)
          .single();

        if (demandeError) {
          console.error('❌ [Recap/index.tsx] Error fetching demande:', demandeError);
          return;
        }

        console.log('✅ [Recap/index.tsx] Fetched demande data:', {
          id: demandeData.id,
          forme_juridique: demandeData.forme_juridique,
          structure: demandeData.structure,
          city: demandeData.city,
          capital_social: demandeData.capital_social
        });

        // Get information création data from the main demande record
        setInformationCreationData({
          city: demandeData.city || formData.city,
          timeframe: demandeData.timeframe || formData.timeframe
        });

        // Get secteur activité data
        try {
          const secteurActiviteData = await getSecteurActivite(targetDemandeId);
          if (secteurActiviteData) {
            setSecteurData(secteurActiviteData);
          }
        } catch (secteurError) {
          console.error('Error fetching secteur activité:', secteurError);
        }

        // Get capital and associates data based on forme juridique
        try {
          if (formData.formeJuridique.toLowerCase() === 'sarlau') {
            const { data: sarlauData } = await getSarlauAssocieByDemandeId(targetDemandeId);
            if (sarlauData) {
              setCapitalData({ sarlauData });
            }
          } else if (formData.formeJuridique.toLowerCase() === 'sarl') {
            const capitalSocial = await getCapitalSocial(targetDemandeId);
            if (capitalSocial !== null) {
              setCapitalData(prev => ({ ...prev, capitalSocial }));
            }
            const { personnesMorales, personnesPhysiques } = await getSarlAssocies(targetDemandeId);
            setCapitalData({ personnesMorales, personnesPhysiques });
          }
        } catch (capitalError) {
          console.error('Error fetching capital data:', capitalError);
        }

        // Get gérance data
        try {
          const { data: geranceData } = await getSarlGeranceByDemandeId(targetDemandeId);
          if (geranceData) {
            setGeranceData({
              hasGerantsNonAssocies: geranceData.has_gerants_non_associes ? 'oui' : 'non',
              nombreGerants: geranceData.nombre_gerants || undefined,
              gerants: geranceData.gerants || [],
              typeGerance: geranceData.type_gerance || undefined
            });
          }
        } catch (geranceError) {
          console.error('Error fetching gérance data:', geranceError);
        }

        // Get document creation data
        const { data: docData, error: docError } = await supabase
          .from('document_creation')
          .select('*')
          .eq('demande_id', targetDemandeId)
          .single();

        if (docError && docError.code !== 'PGRST116') {
          throw docError;
        }

        const files: { domiciliationFileName?: string; bailFileName?: string } = {
          domiciliationFileName: undefined,
          bailFileName: undefined
        };
        if (docData) {
          if (docData.domiciliation_file) {
            files.domiciliationFileName = docData.domiciliation_file.split('/').pop() || undefined;
          }
          if (docData.bail_file) {
            files.bailFileName = docData.bail_file.split('/').pop() || undefined;
          }
          setSavedFiles(files);
        }

        // Get complementary elements (Step 7) and accounting services
        try {
          const { success, data, error } = await getComplementaryElements(targetDemandeId);
          if (success && data) {
            setComplementaryData({
              elements: (data.elements || []).map((el: any) => ({
                id: el.id || '',
                name: el.name,
                description: el.description,
                filePath: el.file_path
              })),
              accountingService: data.accountingService
            });
          } else if (error) {
            console.error('Error fetching complementary elements:', error);
          }
        } catch (compError) {
          console.error('Unexpected error fetching complementary elements:', compError);
        }

        // Get payment information (Step 8)
        try {
          const { data: paymentInfo, error: paymentError } = await getPaymentInfo(targetDemandeId);
          if (!paymentError && paymentInfo) {
            setPaymentData({
              paymentMethod: paymentInfo.payment_method,
              paymentAmount: paymentInfo.amount,
              paymentStatus: paymentInfo.status
            });
          }
        } catch (paymentError) {
          console.error('Error fetching payment info:', paymentError);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error("Une erreur est survenue lors du chargement des données");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user.id, formData.formeJuridique, formData.city, formData.timeframe, demandeId]);

  if (loading) {
    return <div>Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onPrevious}
          className="flex items-center text-gray-600 hover:text-gray-800"
        >
          <ArrowLeft className="h-5 w-5 mr-2" />
          Retour
        </button>
        <button
          onClick={onSubmit}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Valider et soumettre
        </button>
      </div>

      <Accordion type="single" collapsible className="space-y-4">
        {/* Step 1: Forme Juridique */}
        <StepZeroRecap
          formeJuridique={formData.formeJuridique}
          structure={formData.structure}
          companyNames={formData.companyNames}
          onEdit={() => onEditStep?.(1)}
        />

        {/* Step 2: Information Création */}
        <StepInformationCreationRecap
          city={informationCreationData.city}
          timeframe={informationCreationData.timeframe}
          onEdit={() => onEditStep?.(2)}
        />

        {/* Step 3: Secteur d'Activité */}
        {secteurData && (
          <StepTwoRecap
            secteur={secteurData.secteur}
            autre_secteur={secteurData.autre_secteur}
            description={secteurData.description}
            onEdit={() => onEditStep?.(3)}
          />
        )}

        {/* Step 4: Documents Création */}
        <StepThreeRecap
          locationType={formData.locationType}
          domiciliationTrustUs={formData.domiciliationTrustUs}
          domiciliationFileName={savedFiles.domiciliationFileName}
          bailAssistance={formData.bailAssistance}
          bailFileName={savedFiles.bailFileName}
          onEdit={() => onEditStep?.(4)}
        />

        {/* Step 5: Actionnaires/Associés */}
        <StepFiveRecap
          formeJuridique={formData.formeJuridique}
          capitalSocial={capitalData.capitalSocial}
          personnesPhysiques={capitalData.personnesPhysiques}
          personnesMorales={capitalData.personnesMorales}
          sarlauData={capitalData.sarlauData}
          onEdit={() => onEditStep?.(5)}
        />

        {/* Step 6: Gérance (only for SARL/SAS) */}
        <StepSixRecap
          hasGerantsNonAssocies={geranceData.hasGerantsNonAssocies}
          nombreGerants={geranceData.nombreGerants}
          gerants={geranceData.gerants}
          typeGerance={geranceData.typeGerance}
          onEdit={() => onEditStep?.(6)}
        />

        {/* Step 7: Eléments complémentaires */}
        <StepSevenRecap
          complementaryElements={
            complementaryData.elements && complementaryData.elements.length > 0
              ? complementaryData.elements
              : formData.complementaryElements
          }
          accountingService={
            complementaryData.accountingService !== undefined
              ? complementaryData.accountingService
              : formData.accountingService
          }
          onEdit={() => onEditStep?.(7)}
        />

        {/* Step 8: Paiement */}
        <StepEightRecap
          paymentMethod={paymentData.paymentMethod || formData.paymentMethod}
          paymentAmount={paymentData.paymentAmount ?? formData.paymentAmount}
          paymentStatus={paymentData.paymentStatus || formData.paymentStatus}
          onEdit={() => onEditStep?.(8)}
        />
      </Accordion>
    </div>
  );
};

export default Recap; 