import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { PaymentCallback } from './';

const PaymentCancel: React.FC = () => {
  const navigate = useNavigate();

  const handlePaymentComplete = () => {
    // Navigate back to the payment step
    const demandeId = new URLSearchParams(window.location.search).get('demandeId');
    if (demandeId) {
      navigate(`/dashboard/demandes?view=nouvelle&continue=${demandeId}`);
    } else {
      navigate('/dashboard/demandes');
    }
  };

  return (
    <PaymentCallback onPaymentComplete={handlePaymentComplete} />
  );
};

export default PaymentCancel;
