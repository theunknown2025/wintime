import { supabase } from '../utils/supabaseClient';

const PAYMENT_PROOF_BUCKET = 'payment-proofs';

export interface PaymentData {
  demande_id: string;
  payment_method: 'card' | 'transfer';
  amount: number;
  payment_proof?: File;
}

/**
 * Upload payment proof file to storage
 */
export const uploadPaymentProof = async (file: File, demandeId: string): Promise<{ filePath: string | null; error: any }> => {
  try {
    const timestamp = Date.now();
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filePath = `${demandeId}/${timestamp}-${cleanFileName}`;
    
    const { data, error } = await supabase.storage
      .from(PAYMENT_PROOF_BUCKET)
      .upload(filePath, file);
      
    if (error) {
      console.error('Error uploading payment proof:', error);
      return { filePath: null, error };
    }
    
    return { filePath: data.path, error: null };
  } catch (error) {
    console.error('Error uploading payment proof:', error);
    return { filePath: null, error };
  }
};

/**
 * Get signed URL for payment proof file
 */
export const getSignedUrlForPaymentProof = async (filePath: string) => {
  try {
    const { data, error } = await supabase.storage
      .from(PAYMENT_PROOF_BUCKET)
      .createSignedUrl(filePath, 3600); // 1 hour expiry
      
    if (error) {
      console.error('Error creating signed URL for payment proof:', error);
      return { signedUrl: null, error };
    }
    
    return { signedUrl: data.signedUrl, error: null };
  } catch (error) {
    console.error('Error creating signed URL for payment proof:', error);
    return { signedUrl: null, error };
  }
};

/**
 * Extract file path from payment proof URL or return the path if it's already a path
 */
export const extractPaymentProofFilePath = (urlOrPath: string): string => {
  if (!urlOrPath) return '';
  
  // If it's already a file path (doesn't contain http/https), return as is
  if (!urlOrPath.includes('http')) {
    return urlOrPath;
  }
  
  // If it's a full URL, try to extract the file path
  const bucketUrl = `${PAYMENT_PROOF_BUCKET}/`;
  const bucketIndex = urlOrPath.indexOf(bucketUrl);
  if (bucketIndex === -1) {
    // Fallback: try to extract from the end of the URL
    const urlParts = urlOrPath.split('/');
    const bucketIndex = urlParts.indexOf(PAYMENT_PROOF_BUCKET);
    if (bucketIndex !== -1 && bucketIndex < urlParts.length - 1) {
      return urlParts.slice(bucketIndex + 1).join('/');
    }
    return '';
  }
  
  return urlOrPath.substring(bucketIndex + bucketUrl.length);
};

/**
 * Save payment information to payments table
 */
export const savePaymentInfo = async (paymentData: PaymentData): Promise<{ error: any }> => {
  try {
    let payment_proof_url = null;
    
    // Upload payment proof if provided
    if (paymentData.payment_proof) {
      const uploadResult = await uploadPaymentProof(paymentData.payment_proof, paymentData.demande_id);
      if (uploadResult.error) {
        return { error: uploadResult.error };
      }
      payment_proof_url = uploadResult.filePath;
    }
    
    // Check if payment record already exists for this demande
    const { data: existingPayment } = await supabase
      .from('payments')
      .select('id')
      .eq('demande_id', paymentData.demande_id)
      .maybeSingle();
    
    const bankInfo = getBankInfo();
    
    if (existingPayment) {
      // Update existing payment record
      const { error } = await supabase
        .from('payments')
        .update({
          payment_method: paymentData.payment_method,
          amount: paymentData.amount,
          status: paymentData.payment_method === 'card' || paymentData.payment_proof ? 'completed' : 'pending',
          payment_proof_url: payment_proof_url,
          bank_info: paymentData.payment_method === 'transfer' ? bankInfo : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingPayment.id);
        
      if (error) {
        console.error('Error updating payment info:', error);
        return { error };
      }
    } else {
      // Insert new payment record
      const { error } = await supabase
        .from('payments')
        .insert([{
          demande_id: paymentData.demande_id,
          payment_method: paymentData.payment_method,
          amount: paymentData.amount,
          status: paymentData.payment_method === 'card' || paymentData.payment_proof ? 'completed' : 'pending',
          payment_proof_url: payment_proof_url,
          bank_info: paymentData.payment_method === 'transfer' ? bankInfo : null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }]);
        
      if (error) {
        console.error('Error saving payment info:', error);
        return { error };
      }
    }
    
    // Update demandes table with payment status
    const paymentStatus = paymentData.payment_method === 'card' || paymentData.payment_proof ? 'completed' : 'pending';
    const { error: demandeError } = await supabase
      .from('demandes')
      .update({
        payment_status: paymentStatus,
        payment_method: paymentData.payment_method,
        payment_amount: paymentData.amount,
        updated_at: new Date().toISOString()
      })
      .eq('id', paymentData.demande_id);
    
    if (demandeError) {
      console.error('Error updating demande payment status:', demandeError);
      return { error: demandeError };
    }
    
    // Update progress table if payment is completed
    if (paymentStatus === 'completed') {
      const { error: progressError } = await supabase
        .from('demande_progress')
        .update({
          paiement: true,
          updated_at: new Date().toISOString()
        })
        .eq('demande_id', paymentData.demande_id);
      
      if (progressError) {
        console.error('Error updating demande progress:', progressError);
        // Don't return error here as payment was saved successfully
      }
    }
    
    return { error: null };
  } catch (error) {
    console.error('Error saving payment info:', error);
    return { error };
  }
};

/**
 * Get payment information for a demande
 */
export const getPaymentInfo = async (demandeId: string) => {
  try {
    const { data, error } = await supabase
      .from('payments')
      .select('payment_method, amount, status, payment_proof_url, bank_info')
      .eq('demande_id', demandeId)
      .maybeSingle();
      
    if (error) {
      console.error('Error getting payment info:', error);
      return { data: null, error };
    }
    
    return { data, error: null };
  } catch (error) {
    console.error('Error getting payment info:', error);
    return { data: null, error };
  }
};

/**
 * Bank information for wire transfer
 */
export const getBankInfo = () => {
  return {
    bankName: "Banque Populaire",
    accountName: "WINTIME SARL AU",
    accountNumber: "135640000012340000000123",
    swiftCode: "BCPOMAMC",
    iban: "MA64 1356 4000 0012 3400 0000 0123",
    branch: "Agence Hassan II - Casablanca"
  };
}; 