import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle, XCircle, Clock, AlertTriangle, CreditCard, Calendar, Hash, DollarSign, RefreshCw } from 'lucide-react';
import { getPaymentTransaction, getPaymentTransactionHistory, isPaymentCompleted, PaymentTransaction } from './nouvelle-demande/steps/Payment/PaymentStatusService';
import { supabase } from '../../../utils/supabaseClient';

interface PaymentStatusDashboardProps {
  demandeId?: string;
}

const PaymentStatusDashboard: React.FC<PaymentStatusDashboardProps> = ({ demandeId }) => {
  const params = useParams();
  const actualDemandeId = demandeId || params.demandeId;
  
  const [currentTransaction, setCurrentTransaction] = useState<PaymentTransaction | null>(null);
  const [transactionHistory, setTransactionHistory] = useState<PaymentTransaction[]>([]);
  const [demandeInfo, setDemandeInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPaymentData = async () => {
    if (!actualDemandeId) {
      setError('ID de demande manquant');
      setLoading(false);
      return;
    }

    try {
      setRefreshing(true);

      // Get current transaction
      const { data: transaction, error: transactionError } = await getPaymentTransaction(actualDemandeId);
      if (transactionError) {
        console.error('Error loading transaction:', transactionError);
      } else {
        setCurrentTransaction(transaction);
      }

      // Get transaction history
      const { data: history, error: historyError } = await getPaymentTransactionHistory(actualDemandeId);
      if (historyError) {
        console.error('Error loading transaction history:', historyError);
      } else {
        setTransactionHistory(history || []);
      }

      // Get demande information
      const { data: demande, error: demandeError } = await supabase
        .from('demandes')
        .select(`
          id,
          forme_juridique,
          payment_status,
          payment_method,
          payment_amount,
          created_at,
          users (
            first_name,
            last_name,
            email
          )
        `)
        .eq('id', actualDemandeId)
        .single();

      if (demandeError) {
        console.error('Error loading demande:', demandeError);
        setError('Erreur lors du chargement de la demande');
      } else {
        setDemandeInfo(demande);
      }

    } catch (err) {
      console.error('Error loading payment data:', err);
      setError('Erreur lors du chargement des données de paiement');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadPaymentData();
  }, [actualDemandeId]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
      case 'paid':
        return <CheckCircle className="h-8 w-8 text-green-500" />;
      case 'pending':
        return <Clock className="h-8 w-8 text-yellow-500" />;
      case 'failed':
        return <XCircle className="h-8 w-8 text-red-500" />;
      case 'cancelled':
        return <AlertTriangle className="h-8 w-8 text-gray-500" />;
      default:
        return <Clock className="h-8 w-8 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
      case 'paid':
        return 'text-green-700 bg-green-100 border-green-200';
      case 'pending':
        return 'text-yellow-700 bg-yellow-100 border-yellow-200';
      case 'failed':
        return 'text-red-700 bg-red-100 border-red-200';
      case 'cancelled':
        return 'text-gray-700 bg-gray-100 border-gray-200';
      default:
        return 'text-gray-700 bg-gray-100 border-gray-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed':
      case 'paid':
        return 'Paiement réussi';
      case 'pending':
        return 'En attente';
      case 'failed':
        return 'Échec';
      case 'cancelled':
        return 'Annulé';
      default:
        return 'Statut inconnu';
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 m-4">
        <div className="flex items-center">
          <XCircle className="h-6 w-6 text-red-500 mr-3" />
          <div>
            <h3 className="text-red-800 font-medium">Erreur</h3>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Statut du paiement</h1>
          <button
            onClick={loadPaymentData}
            disabled={refreshing}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>

        {demandeInfo && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Demande:</span>
              <span className="ml-2 font-medium">#{actualDemandeId?.slice(-8)}</span>
            </div>
            <div>
              <span className="text-gray-500">Type:</span>
              <span className="ml-2 font-medium">{demandeInfo.forme_juridique}</span>
            </div>
            <div>
              <span className="text-gray-500">Client:</span>
              <span className="ml-2 font-medium">
                {demandeInfo.users?.first_name} {demandeInfo.users?.last_name}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Email:</span>
              <span className="ml-2 font-medium">{demandeInfo.users?.email}</span>
            </div>
          </div>
        )}
      </div>

      {/* Current Payment Status */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Statut actuel du paiement</h2>
        
        {currentTransaction || demandeInfo?.payment_status ? (
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              {getStatusIcon(currentTransaction?.status || demandeInfo?.payment_status)}
            </div>
            <div className="flex-1">
              <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(currentTransaction?.status || demandeInfo?.payment_status)}`}>
                {getStatusLabel(currentTransaction?.status || demandeInfo?.payment_status)}
              </div>
              
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {(currentTransaction?.amount || demandeInfo?.payment_amount) && (
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Montant</p>
                      <p className="font-medium">{formatAmount(currentTransaction?.amount || demandeInfo?.payment_amount)}</p>
                    </div>
                  </div>
                )}
                
                {currentTransaction?.transaction_id && (
                  <div className="flex items-center space-x-2">
                    <Hash className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Transaction ID</p>
                      <p className="font-medium text-xs">{currentTransaction.transaction_id}</p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center space-x-2">
                  <CreditCard className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Méthode</p>
                    <p className="font-medium">{currentTransaction?.payment_method || demandeInfo?.payment_method || 'Carte bancaire'}</p>
                  </div>
                </div>
                
                {currentTransaction?.created_at && (
                  <div className="flex items-center space-x-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-500">Date</p>
                      <p className="font-medium text-xs">{formatDate(currentTransaction.created_at)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun paiement trouvé</h3>
            <p className="text-gray-500">Aucune transaction de paiement n'a été enregistrée pour cette demande.</p>
          </div>
        )}
      </div>

      {/* Transaction History */}
      {transactionHistory.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Historique des transactions</h2>
          <div className="space-y-4">
            {transactionHistory.map((transaction, index) => (
              <div key={transaction.id || index} className="border-l-4 border-blue-200 pl-4 py-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getStatusIcon(transaction.status)}
                    <div>
                      <p className="font-medium text-gray-900">{getStatusLabel(transaction.status)}</p>
                      <p className="text-sm text-gray-500">
                        {formatDate(transaction.created_at || '')} - {formatAmount(transaction.amount)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Transaction ID</p>
                    <p className="text-xs font-mono">{transaction.transaction_id}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentStatusDashboard;
