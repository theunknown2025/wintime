import { supabase } from '../../../../../../utils/supabaseClient';

export interface PaymentTransaction {
  id?: string;
  demande_id: string;
  transaction_id: string;
  payzone_order_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';
  payment_method: string;
  customer_name: string;
  customer_email: string;
  payzone_response?: any;
  created_at?: string;
  updated_at?: string;
}

/**
 * Save payment transaction details
 */
export const savePaymentTransaction = async (transaction: PaymentTransaction): Promise<{ error: any }> => {
  try {
    // Insert payment transaction record
    const { error: transactionError } = await supabase
      .from('payment_transactions')
      .insert([{
        demande_id: transaction.demande_id,
        transaction_id: transaction.transaction_id,
        payzone_order_id: transaction.payzone_order_id,
        amount: transaction.amount,
        currency: transaction.currency,
        status: transaction.status,
        payment_method: transaction.payment_method,
        customer_name: transaction.customer_name,
        customer_email: transaction.customer_email,
        payzone_response: transaction.payzone_response,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);

    if (transactionError) {
      console.error('Error saving payment transaction:', transactionError);
      return { error: transactionError };
    }

    // Update demandes table with payment status
    const { error: demandeError } = await supabase
      .from('demandes')
      .update({
        payment_status: transaction.status === 'completed' ? 'completed' : transaction.status,
        payment_method: 'card',
        payment_amount: transaction.amount,
        updated_at: new Date().toISOString()
      })
      .eq('id', transaction.demande_id);

    if (demandeError) {
      console.error('Error updating demande payment status:', demandeError);
      return { error: demandeError };
    }

    // Update progress table to mark payment step as completed
    if (transaction.status === 'completed') {
      const { error: progressError } = await supabase
        .from('demande_progress')
        .update({
          paiement: true,
          updated_at: new Date().toISOString()
        })
        .eq('demande_id', transaction.demande_id);

      if (progressError) {
        console.error('Error updating demande progress:', progressError);
        return { error: progressError };
      }
    }

    return { error: null };
  } catch (error) {
    console.error('Error saving payment transaction:', error);
    return { error };
  }
};

/**
 * Get payment transaction details for a demande
 */
export const getPaymentTransaction = async (demandeId: string) => {
  try {
    const { data, error } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('demande_id', demandeId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error getting payment transaction:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error getting payment transaction:', error);
    return { data: null, error };
  }
};

/**
 * Get all payment transactions for a demande (for history)
 */
export const getPaymentTransactionHistory = async (demandeId: string) => {
  try {
    const { data, error } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('demande_id', demandeId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error getting payment transaction history:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error getting payment transaction history:', error);
    return { data: null, error };
  }
};

/**
 * Update payment status (for webhook notifications)
 */
export const updatePaymentStatus = async (
  transactionId: string, 
  status: PaymentTransaction['status'],
  payzoneResponse?: any
): Promise<{ error: any }> => {
  try {
    const { error } = await supabase
      .from('payment_transactions')
      .update({
        status: status,
        payzone_response: payzoneResponse,
        updated_at: new Date().toISOString()
      })
      .eq('transaction_id', transactionId);

    if (error) {
      console.error('Error updating payment status:', error);
      return { error };
    }

    // Also update the demandes table
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .select('demande_id, amount')
      .eq('transaction_id', transactionId)
      .single();

    if (transaction) {
      await supabase
        .from('demandes')
        .update({
          payment_status: status === 'completed' ? 'completed' : status,
          updated_at: new Date().toISOString()
        })
        .eq('id', transaction.demande_id);

      // Update progress if payment completed
      if (status === 'completed') {
        await supabase
          .from('demande_progress')
          .update({
            paiement: true,
            updated_at: new Date().toISOString()
          })
          .eq('demande_id', transaction.demande_id);
      }
    }

    return { error: null };
  } catch (error) {
    console.error('Error updating payment status:', error);
    return { error };
  }
};

/**
 * Check if payment is completed for a demande
 */
export const isPaymentCompleted = async (demandeId: string): Promise<boolean> => {
  try {
    const { data, error } = await supabase
      .from('demandes')
      .select('payment_status')
      .eq('id', demandeId)
      .single();

    if (error || !data) {
      return false;
    }

    return data.payment_status === 'completed';
  } catch (error) {
    console.error('Error checking payment status:', error);
    return false;
  }
};
