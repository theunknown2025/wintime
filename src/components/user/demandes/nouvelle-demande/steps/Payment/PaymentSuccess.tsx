import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { PaymentCallback } from './';

const PaymentSuccess: React.FC = () => {
  const navigate = useNavigate();

  const handlePaymentComplete = () => {
    // Navigate to the user's demandes list
    navigate('/dashboard/demandes');
  };

  return (
    <PaymentCallback onPaymentComplete={handlePaymentComplete} />
  );
};

export default PaymentSuccess;
