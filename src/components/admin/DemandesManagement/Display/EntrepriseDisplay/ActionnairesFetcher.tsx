import React from 'react';
import SarlActionnairesFetcher from './SarlActionnairesFetcher';
import SarlauActionnairesFetcher from './SarlauActionnairesFetcher';
import SasActionnairesFetcher from './SasActionnairesFetcher';
import SasauActionnairesFetcher from './SasauActionnairesFetcher';

interface ActionnairesFetcherProps {
  demandeId: string;
  formeJuridique: string;
  structure: string;
}

const ActionnairesFetcher: React.FC<ActionnairesFetcherProps> = ({ 
  demandeId, 
  formeJuridique, 
  structure 
}) => {
  const isSarl = formeJuridique?.toLowerCase() === 'sarl';
  const isSas = formeJuridique?.toLowerCase() === 'sas';
  const isSeul = structure?.toLowerCase() === 'seul';

  if (isSarl) {
    if (isSeul) {
      // SARLAU - Single partner SARL
      return <SarlauActionnairesFetcher demandeId={demandeId} />;
    } else {
      // SARL - Multiple partners SARL
      return <SarlActionnairesFetcher demandeId={demandeId} />;
    }
  } else if (isSas) {
    if (isSeul) {
      // SASAU - Single partner SAS
      return <SasauActionnairesFetcher demandeId={demandeId} />;
    } else {
      // SAS - Multiple partners SAS
      return <SasActionnairesFetcher demandeId={demandeId} />;
    }
  }

  // Fallback for unknown types
  return (
    <div className="text-gray-500 text-sm">
      Type de société non reconnu: {formeJuridique} ({structure})
    </div>
  );
};

export default ActionnairesFetcher; 