import React, { useState, useEffect } from 'react';
import { User } from '../../../utils/userService';
import { supabase } from '../../../utils/supabaseClient';
import DashboardLayout from '../DashboardLayout';
import { 
  CreditCard, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Clock,
  Building,
  Calendar,
  DollarSign,
  Receipt
} from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { generateInvoice, generateQuote } from './invoiceGenerator';

interface PaymentsPageProps {
  user: User;
  onLogout: () => void;
}

interface DemandeWithPayment {
  id: string;
  forme_juridique: string;
  structure: string;
  city: string;
  created_at: string;
  payment_status: string | null;
  payment_amount: number | null;
  payment_method: string | null;
  payment_proof_url?: string | null;
  capital_social: number | null;
  transaction_id?: string;
  payzone_order_id?: string;
  transaction_date?: string;
}

const PaymentsPage: React.FC<PaymentsPageProps> = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [demandes, setDemandes] = useState<DemandeWithPayment[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDemandesWithPayments();
  }, [user.id]);

  const fetchDemandesWithPayments = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch all user's demandes
      const { data: demandesData, error: demandesError } = await supabase
        .from('demandes')
        .select('id, forme_juridique, structure, city, created_at, payment_status, payment_amount, payment_method, capital_social')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (demandesError) {
        throw demandesError;
      }

      if (!demandesData || demandesData.length === 0) {
        setDemandes([]);
        setLoading(false);
        return;
      }

      // Fetch payment transactions for each demande
      const demandeIds = demandesData.map(d => d.id);
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('payment_transactions')
        .select('demande_id, transaction_id, payzone_order_id, status, amount, created_at')
        .in('demande_id', demandeIds)
        .order('created_at', { ascending: false });

      if (transactionsError) {
        console.error('Error fetching transactions:', transactionsError);
      }

      // Fetch payments table data for payment status
      const { data: paymentsData, error: paymentsError } = await supabase
        .from('payments')
        .select('demande_id, status, payment_method, payment_proof_url')
        .in('demande_id', demandeIds);

      if (paymentsError) {
        console.error('Error fetching payments:', paymentsError);
      }

      // Merge demande data with transaction and payment data
      const demandesWithPayments: DemandeWithPayment[] = demandesData.map(demande => {
        const transaction = transactionsData?.find(t => t.demande_id === demande.id);
        const payment = paymentsData?.find(p => p.demande_id === demande.id);
        
        // Priority: payments.status > transaction.status > demande.payment_status
        const finalStatus = payment?.status || transaction?.status || demande.payment_status || 'pending';
        const finalPaymentMethod = payment?.payment_method || demande.payment_method;
        const finalPaymentProofUrl = payment?.payment_proof_url || null;
        
        // Debug logging
        console.log('Payment data for demande', demande.id, {
          finalStatus,
          finalPaymentMethod,
          finalPaymentProofUrl,
          paymentData: payment,
          demandePaymentStatus: demande.payment_status
        });
        
        return {
          ...demande,
          transaction_id: transaction?.transaction_id,
          payzone_order_id: transaction?.payzone_order_id,
          transaction_date: transaction?.created_at,
          payment_status: finalStatus,
          payment_amount: transaction?.amount || demande.payment_amount,
          payment_method: finalPaymentMethod,
          payment_proof_url: finalPaymentProofUrl,
        };
      });

      setDemandes(demandesWithPayments);
    } catch (err: any) {
      console.error('Error fetching demandes with payments:', err);
      setError('Erreur lors du chargement des données. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const getPaymentStatusBadge = (status: string | null, paymentMethod: string | null, paymentProofUrl: string | null | undefined) => {
    const lowerStatus = status?.toLowerCase() || '';
    
    // If payment is by transfer and proof is uploaded, show "En attente d'approbation"
    // This should show for: pending, proof_uploaded, or when status is null/empty but proof exists
    if (paymentMethod === 'transfer' && paymentProofUrl && 
        (lowerStatus === 'pending' || lowerStatus === 'proof_uploaded' || lowerStatus === '' || !status)) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
          <Clock className="h-3 w-3 mr-1" />
          En attente d'approbation
        </span>
      );
    }

    if (!status || lowerStatus === '') {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
          <Clock className="h-3 w-3 mr-1" />
          En attente
        </span>
      );
    }

    switch (lowerStatus) {
      case 'completed':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Payé
          </span>
        );
      case 'approuvé':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Approuvé
          </span>
        );
      case 'rejeté':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle className="h-3 w-3 mr-1" />
            Rejeté
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
            <Clock className="h-3 w-3 mr-1" />
            En attente
          </span>
        );
      case 'proof_uploaded':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <Clock className="h-3 w-3 mr-1" />
            En attente d'approbation
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
            <XCircle className="h-3 w-3 mr-1" />
            Échoué
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            <XCircle className="h-3 w-3 mr-1" />
            Annulé
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
            {status}
          </span>
        );
    }
  };

  const handleGenerateInvoice = async (demande: DemandeWithPayment) => {
    try {
      // Fetch user details for invoice (address, phone, etc.)
      const { data: userData } = await supabase
        .from('users')
        .select('address, phone')
        .eq('id', user.id)
        .single();

      const invoiceData = {
        demandeId: demande.id,
        invoiceNumber: `INV-${demande.id.substring(0, 8).toUpperCase()}-${format(new Date(), 'yyyyMMdd')}`,
        date: new Date().toISOString(),
        customer: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          address: userData?.address || '',
          city: demande.city || '', // Use city from demande if available
          phone: userData?.phone || '',
        },
        items: [
          {
            description: `Création d'entreprise ${demande.forme_juridique} - ${demande.structure}`,
            quantity: 1,
            unitPrice: demande.payment_amount || 0,
            total: demande.payment_amount || 0,
          },
        ],
        total: demande.payment_amount || 0,
        paymentMethod: demande.payment_method || 'Carte bancaire',
        transactionId: demande.transaction_id || demande.payzone_order_id || '',
      };

      await generateInvoice(invoiceData);
    } catch (error) {
      console.error('Error generating invoice:', error);
      alert('Erreur lors de la génération de la facture. Veuillez réessayer.');
    }
  };

  const handleGenerateQuote = async (demande: DemandeWithPayment) => {
    try {
      // Fetch user details for quote (address, phone, etc.)
      const { data: userData } = await supabase
        .from('users')
        .select('address, phone')
        .eq('id', user.id)
        .single();

      // Calculate quote amount (you can use pricing logic here)
      const quoteAmount = demande.payment_amount || 5400; // Default amount or calculate from pricing

      const quoteData = {
        demandeId: demande.id,
        quoteNumber: `QT-${demande.id.substring(0, 8).toUpperCase()}-${format(new Date(), 'yyyyMMdd')}`,
        date: new Date().toISOString(),
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days validity
        customer: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          address: userData?.address || '',
          city: demande.city || '', // Use city from demande if available
          phone: userData?.phone || '',
        },
        items: [
          {
            description: `Création d'entreprise ${demande.forme_juridique} - ${demande.structure}`,
            quantity: 1,
            unitPrice: quoteAmount,
            total: quoteAmount,
          },
        ],
        total: quoteAmount,
        capitalSocial: demande.capital_social || 0,
      };

      await generateQuote(quoteData);
    } catch (error) {
      console.error('Error generating quote:', error);
      alert('Erreur lors de la génération du devis. Veuillez réessayer.');
    }
  };

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy', { locale: fr });
  };

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '0,00 DH';
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const isPaymentCompleted = (status: string | null) => {
    if (!status) return false;
    const lowerStatus = status.toLowerCase();
    return lowerStatus === 'completed' || lowerStatus === 'approuvé';
  };

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Gestion des Paiements</h1>
            <p className="text-gray-600">Consultez l'état de vos paiements et générez vos factures et devis</p>
          </div>
          <CreditCard className="h-8 w-8 text-blue-600" />
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md">
            {error}
          </div>
        ) : demandes.length === 0 ? (
          <div className="text-center py-12">
            <Receipt className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">Aucune demande de paiement trouvée</p>
            <p className="text-gray-500 text-sm mt-2">Vos demandes de paiement apparaîtront ici une fois créées</p>
          </div>
        ) : (
          <div className="space-y-4">
            {demandes.map((demande) => (
              <div
                key={demande.id}
                className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-4 mb-4">
                      <Building className="h-5 w-5 text-gray-400" />
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">
                          {demande.forme_juridique} - {demande.structure}
                        </h3>
                        <p className="text-sm text-gray-500">{demande.city}</p>
                      </div>
                      {getPaymentStatusBadge(demande.payment_status, demande.payment_method, demande.payment_proof_url)}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                        <span>Créée le {formatDate(demande.created_at)}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <DollarSign className="h-4 w-4 mr-2 text-gray-400" />
                        <span className="font-medium">{formatCurrency(demande.payment_amount)}</span>
                      </div>
                      {demande.payment_method && (
                        <div className="flex items-center text-sm text-gray-600">
                          <CreditCard className="h-4 w-4 mr-2 text-gray-400" />
                          <span>
                            {demande.payment_method === 'card' ? 'Carte bancaire' : 'Virement bancaire'}
                          </span>
                        </div>
                      )}
                      {demande.transaction_date && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="h-4 w-4 mr-2 text-gray-400" />
                          <span>Transaction: {formatDate(demande.transaction_date)}</span>
                        </div>
                      )}
                    </div>

                    {demande.transaction_id && (
                      <div className="text-xs text-gray-500 mb-4">
                        <span className="font-medium">ID Transaction:</span> {demande.transaction_id}
                        {demande.payzone_order_id && (
                          <>
                            <span className="mx-2">•</span>
                            <span className="font-medium">Order ID:</span> {demande.payzone_order_id}
                          </>
                        )}
                      </div>
                    )}

                    {/* Message for pending approval - Show for bank transfers with proof that haven't been approved/rejected */}
                    {(() => {
                      const status = demande.payment_status?.toLowerCase() || '';
                      const isTransfer = demande.payment_method === 'transfer';
                      const hasProof = !!demande.payment_proof_url;
                      
                      // Show message if:
                      // 1. Payment is by transfer (virement bancaire)
                      // 2. Payment proof exists
                      // 3. Status is NOT explicitly approved or rejected
                      // Note: We show this even if status is 'completed' for bank transfers, 
                      // because they need admin approval regardless
                      const shouldShowMessage = isTransfer && hasProof && 
                        status !== 'approuvé' && 
                        status !== 'rejeté';
                      
                      return shouldShowMessage;
                    })() && (
                      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="flex items-start">
                          <Clock className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-blue-900">
                              Paiement en attente d'approbation
                            </p>
                            <p className="text-xs text-blue-700 mt-1">
                              Votre justificatif de paiement a été reçu. Nous vérifions votre paiement et vous serez notifié une fois qu'il sera approuvé.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="ml-4">
                    {isPaymentCompleted(demande.payment_status) ? (
                      <button
                        onClick={() => handleGenerateInvoice(demande)}
                        className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium shadow-sm"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Générer Facture
                      </button>
                    ) : (
                      <button
                        onClick={() => handleGenerateQuote(demande)}
                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Générer Devis
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Summary Statistics */}
        {demandes.length > 0 && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Demandes</p>
                  <p className="text-2xl font-bold text-gray-800">{demandes.length}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-600" />
              </div>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Paiements Complétés</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {demandes.filter(d => isPaymentCompleted(d.payment_status)).length}
                  </p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <div className="bg-yellow-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">En Attente</p>
                  <p className="text-2xl font-bold text-gray-800">
                    {demandes.filter(d => !isPaymentCompleted(d.payment_status)).length}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600" />
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PaymentsPage;


