import React, { useState, useEffect } from 'react';
import AdminDashboardLayout from '../DashboardLayout';
import { User } from '../../../utils/userService';
import { CreditCard, Search, FileText, RefreshCw } from 'lucide-react';
import { supabase } from '../../../utils/supabaseClient';
import { generateInvoice, generateQuote } from '../../user/paiement/invoiceGenerator';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Demande {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure: string | null;
  city: string | null;
  status: string;
  payment_status: string | null;
  payment_amount: number | null;
  payment_method: string | null;
  payment_proof_url: string | null;
  capital_social: number | null;
  created_at: string;
  updated_at: string;
  users: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
    address: string | null;
  } | null;
}

interface GestionPaiementProps {
  user: User;
  onLogout: () => void;
}

const GestionPaiement: React.FC<GestionPaiementProps> = ({ user, onLogout }) => {
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchDemandes();
  }, []);

  const fetchDemandes = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch demandes with payment information
      const { data: demandesData, error: demandesError } = await supabase
        .from('demandes')
        .select(`
          id,
          user_id,
          forme_juridique,
          structure,
          city,
          status,
          payment_status,
          payment_amount,
          payment_method,
          payment_proof_url,
          capital_social,
          created_at,
          updated_at
        `)
        .order('created_at', { ascending: false });

      if (demandesError) {
        throw demandesError;
      }

      if (!demandesData || demandesData.length === 0) {
        setDemandes([]);
        setLoading(false);
        return;
      }

      // Fetch user information for each demande
      const demandesWithUsers = await Promise.all(
        demandesData.map(async (demande) => {
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('first_name, last_name, email, phone, address')
            .eq('id', demande.user_id)
            .single();

          return {
            ...demande,
            users: userError ? null : userData,
          };
        })
      );

      setDemandes(demandesWithUsers);
    } catch (err) {
      console.error('Error fetching demandes:', err);
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const getPaymentStatusBadgeClass = (status: string | null) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'completed':
        return 'bg-emerald-100 text-emerald-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'refunded':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPaymentStatusLabel = (status: string | null) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'En attente';
      case 'paid':
        return 'Payé';
      case 'completed':
        return 'Achevé';
      case 'failed':
        return 'Échoué';
      case 'cancelled':
        return 'Annulé';
      case 'refunded':
        return 'Remboursé';
      case null:
      case undefined:
        return 'Non défini';
      default:
        return status || 'Inconnu';
    }
  };

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy', { locale: fr });
  };

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return '0,00 MAD';
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const generateInvoiceNumber = (demandeId: string) => {
    const timestamp = Date.now();
    const shortId = demandeId.substring(0, 8).toUpperCase();
    return `FAC-${shortId}-${timestamp}`;
  };

  const generateQuoteNumber = (demandeId: string) => {
    const timestamp = Date.now();
    const shortId = demandeId.substring(0, 8).toUpperCase();
    return `DEV-${shortId}-${timestamp}`;
  };

  const handleGenerateInvoice = (demande: Demande) => {
    if (!demande.users) {
      alert('Impossible de générer la facture : informations client manquantes');
      return;
    }

    if (!demande.payment_amount) {
      alert('Impossible de générer la facture : montant de paiement manquant');
      return;
    }

    const invoiceData = {
      demandeId: demande.id,
      invoiceNumber: generateInvoiceNumber(demande.id),
      date: new Date().toISOString(),
      customer: {
        name: `${demande.users.first_name} ${demande.users.last_name}`,
        email: demande.users.email,
        phone: demande.users.phone || '',
        address: demande.users.address || '',
        city: demande.city || '',
      },
      items: [
        {
          description: `Création d'entreprise - ${demande.forme_juridique.toUpperCase()}${demande.structure ? ` (${demande.structure})` : ''}`,
          quantity: 1,
          unitPrice: demande.payment_amount,
          total: demande.payment_amount,
        },
      ],
      total: demande.payment_amount,
      paymentMethod: demande.payment_method || 'Non spécifié',
      transactionId: demande.id.substring(0, 8).toUpperCase(),
    };

    generateInvoice(invoiceData);
  };

  const handleGenerateQuote = (demande: Demande) => {
    if (!demande.users) {
      alert('Impossible de générer le devis : informations client manquantes');
      return;
    }

    // Calculate quote amount (use payment_amount if available, otherwise estimate based on forme_juridique)
    let quoteAmount = demande.payment_amount;
    if (!quoteAmount) {
      // Default pricing based on forme juridique
      const pricing: Record<string, number> = {
        sas: 5000,
        sasau: 4500,
        sarl: 5000,
        sarlau: 4500,
        sa: 8000,
        sci: 6000,
        succursale: 10000,
      };
      quoteAmount = pricing[demande.forme_juridique.toLowerCase()] || 5000;
    }

    const quoteData = {
      demandeId: demande.id,
      quoteNumber: generateQuoteNumber(demande.id),
      date: new Date().toISOString(),
      validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      customer: {
        name: `${demande.users.first_name} ${demande.users.last_name}`,
        email: demande.users.email,
        phone: demande.users.phone || '',
        address: demande.users.address || '',
        city: demande.city || '',
      },
      items: [
        {
          description: `Création d'entreprise - ${demande.forme_juridique.toUpperCase()}${demande.structure ? ` (${demande.structure})` : ''}`,
          quantity: 1,
          unitPrice: quoteAmount,
          total: quoteAmount,
        },
      ],
      total: quoteAmount,
      capitalSocial: demande.capital_social || undefined,
    };

    generateQuote(quoteData);
  };

  const filteredDemandes = demandes.filter((demande) => {
    const matchesSearch =
      demande.forme_juridique?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      demande.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      demande.users?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      demande.users?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      demande.users?.email?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPayment = paymentFilter === 'all' || demande.payment_status === paymentFilter;
    const matchesStatus = statusFilter === 'all' || demande.status === statusFilter;

    return matchesSearch && matchesPayment && matchesStatus;
  });

  const paidCount = demandes.filter((d) => d.payment_status === 'paid' || d.payment_status === 'completed').length;
  const pendingCount = demandes.filter((d) => d.payment_status === 'pending' || !d.payment_status).length;
  const totalAmount = demandes
    .filter((d) => d.payment_status === 'paid' || d.payment_status === 'completed')
    .reduce((sum, d) => sum + (d.payment_amount || 0), 0);

  if (loading) {
    return (
      <AdminDashboardLayout user={user} onLogout={onLogout}>
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      </AdminDashboardLayout>
    );
  }

  if (error) {
    return (
      <AdminDashboardLayout user={user} onLogout={onLogout}>
        <div className="p-4 bg-red-50 text-red-700 rounded-lg">
          <p>{error}</p>
        </div>
      </AdminDashboardLayout>
    );
  }

  return (
    <AdminDashboardLayout user={user} onLogout={onLogout}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gestion Paiement</h1>
            <p className="text-gray-600">Gérez les paiements et générez les factures et devis</p>
          </div>
          <button
            onClick={fetchDemandes}
            disabled={loading}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <CreditCard className="text-green-600" size={24} />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Paiements Effectués</p>
                <p className="text-2xl font-bold">{paidCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <CreditCard className="text-yellow-600" size={24} />
              <div className="ml-3">
                <p className="text-sm text-gray-600">En Attente</p>
                <p className="text-2xl font-bold">{pendingCount}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <CreditCard className="text-blue-600" size={24} />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Montant Total</p>
                <p className="text-2xl font-bold">{formatCurrency(totalAmount)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Filtres</h3>
            <div className="text-sm text-gray-500">
              {filteredDemandes.length} demande{filteredDemandes.length !== 1 ? 's' : ''}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Recherche</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Statut Paiement</label>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tous les statuts</option>
                <option value="pending">En attente</option>
                <option value="paid">Payé</option>
                <option value="completed">Achevé</option>
                <option value="failed">Échoué</option>
                <option value="cancelled">Annulé</option>
                <option value="refunded">Remboursé</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Statut Demande</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tous les statuts</option>
                <option value="draft">Brouillon</option>
                <option value="submitted">Soumise</option>
                <option value="approved">Approuvée</option>
                <option value="in_progress">En cours</option>
                <option value="completed">Complétée</option>
                <option value="rejected">Rejetée</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Forme Juridique
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut Paiement
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Méthode
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredDemandes.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      Aucune demande trouvée
                    </td>
                  </tr>
                ) : (
                  filteredDemandes.map((demande) => (
                    <tr key={demande.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {demande.users
                              ? `${demande.users.first_name} ${demande.users.last_name}`
                              : 'Client inconnu'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {demande.users?.email || 'Email non disponible'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{demande.forme_juridique}</div>
                        {demande.structure && (
                          <div className="text-sm text-gray-500">{demande.structure}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(demande.payment_amount)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getPaymentStatusBadgeClass(
                            demande.payment_status
                          )}`}
                        >
                          {getPaymentStatusLabel(demande.payment_status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {demande.payment_method || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(demande.created_at)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          {(demande.payment_status === 'paid' || demande.payment_status === 'completed') && (
                            <button
                              onClick={() => handleGenerateInvoice(demande)}
                              className="inline-flex items-center px-3 py-1.5 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                              title="Générer une facture"
                            >
                              <FileText size={16} className="mr-1" />
                              Facture
                            </button>
                          )}
                          {(demande.payment_status === 'pending' ||
                            !demande.payment_status ||
                            demande.payment_status === 'failed') && (
                            <button
                              onClick={() => handleGenerateQuote(demande)}
                              className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                              title="Générer un devis"
                            >
                              <FileText size={16} className="mr-1" />
                              Devis
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminDashboardLayout>
  );
};

export default GestionPaiement;

