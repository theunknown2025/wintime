export interface PayzoneConfig {
  merchantAccount: string;
  paywallSecretKey: string;
  paywallUrl: string;
  notificationKey: string;
  environment: 'sandbox' | 'production';
}

export interface PaymentData {
  amount: number;
  orderId: string;
  customerName: string;
  customerEmail: string;
  description: string;
  returnUrl: string;
  cancelUrl: string;
  notificationUrl: string;
}

export interface PaymentResponse {
  success: boolean;
  orderId?: string;
  transactionId?: string;
  amount?: number;
  error?: string;
  status?: 'success' | 'failed' | 'cancelled' | 'pending';
}

export interface PayzoneFormData {
  payload: string;
  signature: string;
}
