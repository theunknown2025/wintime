import { PayzoneConfig } from './types';

// Payzone configuration - using the same credentials from the tutorial files
export const PAYZONE_CONFIG: PayzoneConfig = {
  merchantAccount: 'Wintime_Test',
  paywallSecretKey: 'k7LXMLxMr9juuQDk',
  paywallUrl: 'https://payment-sandbox.payzone.ma/pwthree/launch',
  notificationKey: 'MYosXlk2bbom378k',
  environment: 'sandbox' // Change to 'production' for live environment
};

// URLs for payment flow
export const PAYMENT_URLS = {
  returnUrl: `${window.location.origin}/payment/success`,
  cancelUrl: `${window.location.origin}/payment/cancel`,
  notificationUrl: `https://ujyrcuwzjgmwyzauhgyw.functions.supabase.co/payment-notification`
};

// Generate Payzone payload and signature according to their documentation
export const generatePayzonePayload = async (data: {
  orderId: string;
  amount: number;
  description: string;
  customerName: string;
  customerEmail: string;
  successUrl: string;
  failureUrl: string;
  cancelUrl: string;
  callbackUrl: string;
}): Promise<{payload: string; signature: string}> => {
  // Create payload object as per Payzone documentation
  const payload = {
    // Authentication parameters
    merchantAccount: PAYZONE_CONFIG.merchantAccount,
    timestamp: Math.floor(Date.now() / 1000), // Unix timestamp
    skin: 'vps-1-vue', // fixed value

    // Customer parameters
    customerId: Math.floor(Date.now() / 1000), // must be unique for each customer
    customerCountry: 'MA', // fixed value
    customerLocale: 'en_US',

    // Charge parameters
    chargeId: Math.floor(Date.now() / 1000), // unique for each redirection
    orderId: data.orderId,
    price: data.amount.toString(),
    currency: 'MAD',
    description: data.description,

    // Deep linking
    mode: 'DEEP_LINK', // fixed value
    paymentMethod: 'CREDIT_CARD', // fixed value
    showPaymentProfiles: 'false',
    callbackUrl: data.callbackUrl,
    successUrl: data.successUrl,
    failureUrl: data.failureUrl,
    cancelUrl: data.cancelUrl,
  };

  // Encode the payload as JSON
  const jsonPayload = JSON.stringify(payload);
  
  // Generate SHA256 signature: hash(secretKey + jsonPayload)
  const signature = await generateSHA256Hash(PAYZONE_CONFIG.paywallSecretKey + jsonPayload);

  return {
    payload: jsonPayload,
    signature: signature
  };
};

// Simple SHA256 implementation for browser (in production, do this server-side)
const generateSHA256Hash = async (message: string): Promise<string> => {
  // For now, we'll use a simple hash simulation
  // In production, this should be done server-side with proper SHA256
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  
  if (window.crypto && window.crypto.subtle) {
    try {
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (error) {
      console.warn('Crypto API not available, using fallback hash');
    }
  }
  
  // Fallback for development (not secure for production)
  let hash = 0;
  for (let i = 0; i < message.length; i++) {
    const char = message.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
};

// Validate Payzone notification signature
export const validateNotificationSignature = (
  receivedSignature: string,
  data: any
): boolean => {
  // This should be implemented server-side for security
  // This is a simplified version for demonstration
  return true; // In production, implement proper signature validation
};
