import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { 
  FileText, 
  Users, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  TrendingUp,
  Calendar,
  Building,
  DollarSign,
  XCircle
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

interface DashboardStats {
  totalDemandes: number;
  demandesEnCours: number;
  demandesTerminees: number;
  totalCreations: number;
  creationsRecentesMonth: number;
  demandesRecentesWeek: number;
}

const MainOverview: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalDemandes: 0,
    demandesEnCours: 0,
    demandesTerminees: 0,
    totalCreations: 0,
    creationsRecentesMonth: 0,
    demandesRecentesWeek: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  
  // Chart data states
  const [applicationsDaily, setApplicationsDaily] = useState<any[]>([]);
  const [paymentData, setPaymentData] = useState<any[]>([]);
  const [statusData, setStatusData] = useState<any[]>([]);
  const [cityData, setCityData] = useState<any[]>([]);
  const [statusCityData, setStatusCityData] = useState<any[]>([]);
  const [secteurActivityData, setSecteurActivityData] = useState<any[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | '6months'>('week');

  // Shared filters for all charts
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [secteurFilter, setSecteurFilter] = useState<string>('all');
  const [formeFilter, setFormeFilter] = useState<string>('all');

  // Options for filter dropdowns
  const [availablePaymentStatuses, setAvailablePaymentStatuses] = useState<string[]>([]);
  const [availableCities, setAvailableCities] = useState<string[]>([]);
  const [availableSecteurs, setAvailableSecteurs] = useState<string[]>([]);
  const [availableFormes, setAvailableFormes] = useState<string[]>([]);

  useEffect(() => {
    fetchDashboardStats();
    fetchRecentActivity();
    fetchChartData();
  }, [
    timeRange,
    paymentStatusFilter,
    cityFilter,
    secteurFilter,
    formeFilter
  ]);

  const fetchDashboardStats = async () => {
    try {
      // Fetch demandes statistics
      const { data: demandes, error: demandesError } = await supabase
        .from('demandes')
        .select('status, created_at');

      if (demandesError) throw demandesError;

      // Fetch document creations
      const { data: creations, error: creationsError } = await supabase
        .from('document_creation')
        .select('created_at');

      if (creationsError) throw creationsError;

      // Calculate statistics
      const totalDemandes = demandes?.length || 0;
      const demandesEnCours = demandes?.filter(d => d.status === 'draft' || d.status === 'in_progress').length || 0;
      const demandesTerminees = demandes?.filter(d => d.status === 'completed').length || 0;
      const totalCreations = creations?.length || 0;

      // Recent statistics (last 7 days for demandes, last 30 days for creations)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);

      const demandesRecentesWeek = demandes?.filter(d => 
        new Date(d.created_at) >= weekAgo
      ).length || 0;

      const creationsRecentesMonth = creations?.filter(c => 
        new Date(c.created_at) >= monthAgo
      ).length || 0;

      setStats({
        totalDemandes,
        demandesEnCours,
        demandesTerminees,
        totalCreations,
        creationsRecentesMonth,
        demandesRecentesWeek
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRecentActivity = async () => {
    try {
      // Fetch recent demandes with user info
      const { data: recentDemandes } = await supabase
        .from('demandes')
        .select(`
          id,
          forme_juridique,
          status,
          created_at,
          updated_at
        `)
        .order('updated_at', { ascending: false })
        .limit(5);

      setRecentActivity(recentDemandes || []);
    } catch (error) {
      console.error('Error fetching recent activity:', error);
    }
  };

  const fetchChartData = async () => {
    try {
      // Calculate date range based on selected period
      const now = new Date();
      let startDate = new Date();
      
      switch (timeRange) {
        case 'week':
          startDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          startDate.setDate(now.getDate() - 30);
          break;
        case '6months':
          startDate.setMonth(now.getMonth() - 6);
          break;
      }

      // Fetch all demandes for the selected period
      const { data: demandes, error: demandesError } = await supabase
        .from('demandes')
        .select('id, created_at, status, city, payment_status, payment_amount, forme_juridique')
        .gte('created_at', startDate.toISOString())
        .order('created_at', { ascending: true });

      if (demandesError) throw demandesError;

      // Fetch secteur activite data for all demandes
      const demandeIds = demandes?.map(d => d.id) || [];
      let secteurData: any[] = [];
      
      if (demandeIds.length > 0) {
        const { data: secteurActivite, error: secteurError } = await supabase
          .from('secteur_activite')
          .select('secteur, autre_secteur, demande_id')
          .in('demande_id', demandeIds);

        if (!secteurError && secteurActivite) {
          secteurData = secteurActivite;
        }
      }

      // Build filterable collections
      let filteredDemandes = demandes || [];

      // Build helper sets for secteur filtering
      const demandesBySecteur: { [demandeId: string]: string[] } = {};
      secteurData.forEach((s) => {
        if (!demandesBySecteur[s.demande_id]) {
          demandesBySecteur[s.demande_id] = [];
        }
        demandesBySecteur[s.demande_id].push(s.secteur);
      });

      // Apply filters
      if (paymentStatusFilter !== 'all') {
        const wantedStatus = paymentStatusFilter.toLowerCase();
        filteredDemandes = filteredDemandes.filter((d: any) => (d.payment_status || '').toLowerCase() === wantedStatus);
      }

      if (cityFilter !== 'all') {
        filteredDemandes = filteredDemandes.filter((d: any) => (d.city || '').toLowerCase() === cityFilter.toLowerCase());
      }

      if (formeFilter !== 'all') {
        filteredDemandes = filteredDemandes.filter((d: any) => (d.forme_juridique || '').toLowerCase() === formeFilter.toLowerCase());
      }

      if (secteurFilter !== 'all') {
        filteredDemandes = filteredDemandes.filter((d: any) => {
          const secteurs = demandesBySecteur[d.id] || [];
          return secteurs.some(s => s === secteurFilter);
        });
      }

      // 1. Applications per day (line chart)
      const dailyData: { [key: string]: number } = {};
      const currentDate = new Date(startDate);
      
      while (currentDate <= now) {
        const dateKey = currentDate.toISOString().split('T')[0];
        dailyData[dateKey] = 0;
        currentDate.setDate(currentDate.getDate() + 1);
      }

      filteredDemandes.forEach((demande: any) => {
        const dateKey = new Date(demande.created_at).toISOString().split('T')[0];
        if (dailyData[dateKey] !== undefined) {
          dailyData[dateKey]++;
        }
      });

      const applicationsDailyData = Object.entries(dailyData).map(([date, count]) => ({
        date: new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
        applications: count
      }));
      setApplicationsDaily(applicationsDailyData);

      // 2. Payment data (pie chart)
      let totalPaid = 0;
      let totalPending = 0;

      filteredDemandes.forEach((demande: any) => {
        const amount = demande.payment_amount || 0;
        if (demande.payment_status === 'paid' || demande.payment_status === 'completed') {
          totalPaid += amount;
        } else {
          totalPending += amount;
        }
      });

      setPaymentData([
        { name: 'Payé', value: totalPaid },
        { name: 'À payer', value: totalPending }
      ]);

      // 3. Status distribution (bar chart)
      const statusCount: { [key: string]: number } = {};
      filteredDemandes.forEach((demande: any) => {
        const status = demande.status || 'unknown';
        statusCount[status] = (statusCount[status] || 0) + 1;
      });

      const statusLabels: { [key: string]: string } = {
        draft: 'Brouillon',
        submitted: 'Soumise',
        approved: 'Approuvée',
        in_progress: 'En cours',
        completed: 'Complétée',
        rejected: 'Rejetée',
        unknown: 'Inconnu'
      };

      setStatusData(
        Object.entries(statusCount).map(([status, count]) => ({
          status: statusLabels[status] || status,
          count
        }))
      );

      // 4. City distribution (bar chart)
      const cityCount: { [key: string]: number } = {};
      filteredDemandes.forEach((demande: any) => {
        const city = demande.city || 'Non spécifiée';
        cityCount[city] = (cityCount[city] || 0) + 1;
      });

      setCityData(
        Object.entries(cityCount)
          .map(([city, count]) => ({ city, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10) // Top 10 cities
      );

      // 5. Status by City (grouped bar chart)
      const statusCityCount: { [key: string]: { [key: string]: number } } = {};
      filteredDemandes.forEach((demande: any) => {
        const city = demande.city || 'Non spécifiée';
        const status = demande.status || 'unknown';
        if (!statusCityCount[city]) {
          statusCityCount[city] = {};
        }
        statusCityCount[city][status] = (statusCityCount[city][status] || 0) + 1;
      });

      // Get top 5 cities
      const topCities = Object.entries(cityCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([city]) => city);

      const statusCityChartData = topCities.map((city) => {
        const cityData: any = { city };
        Object.keys(statusLabels).forEach((status) => {
          cityData[statusLabels[status]] = statusCityCount[city]?.[status] || 0;
        });
        return cityData;
      });

      setStatusCityData(statusCityChartData);

      // 6. Secteur Activity distribution (bar chart)
      const secteurCount: { [key: string]: number } = {};
      // Only count secteurs for demandes that are still in the filtered set
      const allowedDemandeIds = new Set(filteredDemandes.map((d: any) => d.id));
      secteurData.forEach((secteur) => {
        if (!allowedDemandeIds.has(secteur.demande_id)) {
          return;
        }
        let secteurName = secteur.secteur;
        // If secteur is "autres", use autre_secteur if available
        if (secteur.secteur === 'autres' && secteur.autre_secteur) {
          secteurName = `Autres (${secteur.autre_secteur})`;
        } else {
          // Map secteur IDs to readable names
          const secteurLabels: { [key: string]: string } = {
            'e-commerce': 'E-commerce',
            'import-export': 'Import & Export',
            'alimentation-restauration': 'Alimentation & Restauration',
            'consultants': 'Consultants',
            'information-web': 'Information & Web',
            'automobile-transport': 'Automobile & Transport',
            'commerce': 'Commerce',
            'services-entreprises': 'Services aux entreprises',
            'autres': 'Autres'
          };
          secteurName = secteurLabels[secteur.secteur] || secteur.secteur;
        }
        secteurCount[secteurName] = (secteurCount[secteurName] || 0) + 1;
      });

      setSecteurActivityData(
        Object.entries(secteurCount)
          .map(([secteur, count]) => ({ secteur, count }))
          .sort((a, b) => b.count - a.count)
      );

      // Build filter option lists from (unfiltered) demandes and secteurData
      const paymentStatusSet = new Set<string>();
      const citySet = new Set<string>();
      const formeSet = new Set<string>();

      (demandes || []).forEach((d: any) => {
        if (d.payment_status) paymentStatusSet.add(String(d.payment_status));
        if (d.city) citySet.add(String(d.city));
        if (d.forme_juridique) formeSet.add(String(d.forme_juridique).toUpperCase());
      });

      const secteurSet = new Set<string>();
      secteurData.forEach((s) => {
        if (s.secteur) secteurSet.add(String(s.secteur));
      });

      setAvailablePaymentStatuses(Array.from(paymentStatusSet).sort());
      setAvailableCities(Array.from(citySet).sort());
      setAvailableFormes(Array.from(formeSet).sort());
      setAvailableSecteurs(Array.from(secteurSet).sort());
    } catch (error) {
      console.error('Error fetching chart data:', error);
    }
  };

  const StatCard: React.FC<{
    title: string;
    value: number;
    icon: React.ReactNode;
    color: string;
    description: string;
  }> = ({ title, value, icon, color, description }) => (
    <div className="bg-white rounded-lg shadow-sm p-6 border-l-4" style={{ borderLeftColor: color }}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500 mt-1">{description}</p>
        </div>
        <div className="flex items-center justify-center w-12 h-12 rounded-lg" style={{ backgroundColor: `${color}20` }}>
          <div style={{ color }}>{icon}</div>
        </div>
      </div>
    </div>
  );

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-yellow-100 text-yellow-800', label: 'Brouillon' },
      in_progress: { color: 'bg-blue-100 text-blue-800', label: 'En cours' },
      completed: { color: 'bg-green-100 text-green-800', label: 'Terminé' },
      cancelled: { color: 'bg-red-100 text-red-800', label: 'Annulé' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Global Filters */}
      <div className="bg-white rounded-lg shadow-sm p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-col min-w-[180px]">
          <span className="text-xs font-medium text-gray-500 mb-1">Statut de paiement</span>
          <select
            className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
          >
            <option value="all">Tous</option>
            {availablePaymentStatuses.map((status) => (
              <option key={status} value={status.toLowerCase()}>
                {status}
              </option>
            ))}
          </select>
          </div>

          <div className="flex flex-col min-w-[180px]">
          <span className="text-xs font-medium text-gray-500 mb-1">Ville</span>
          <select
            className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
          >
            <option value="all">Toutes</option>
            {availableCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          </div>

          <div className="flex flex-col min-w-[200px]">
          <span className="text-xs font-medium text-gray-500 mb-1">Secteur d'activité</span>
          <select
            className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={secteurFilter}
            onChange={(e) => setSecteurFilter(e.target.value)}
          >
            <option value="all">Tous</option>
            {availableSecteurs.map((secteur) => (
              <option key={secteur} value={secteur}>
                {secteur}
              </option>
            ))}
          </select>
          </div>

          <div className="flex flex-col min-w-[180px]">
          <span className="text-xs font-medium text-gray-500 mb-1">Forme juridique</span>
          <select
            className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={formeFilter}
            onChange={(e) => setFormeFilter(e.target.value)}
          >
            <option value="all">Toutes</option>
            {availableFormes.map((forme) => (
              <option key={forme} value={forme.toLowerCase()}>
                {forme}
              </option>
            ))}
          </select>
          </div>
        </div>

        {/* Reset filters button */}
        <button
          type="button"
          onClick={() => {
            setPaymentStatusFilter('all');
            setCityFilter('all');
            setSecteurFilter('all');
            setFormeFilter('all');
          }}
          className="inline-flex items-center px-3 py-2 text-xs font-medium rounded-md border border-gray-300 text-gray-700 bg-gray-50 hover:bg-gray-100 hover:border-gray-400 transition-colors"
        >
          <XCircle className="h-4 w-4 mr-1" />
          Réinitialiser les filtres
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard
          title="Total des Demandes"
          value={stats.totalDemandes}
          icon={<FileText size={24} />}
          color="#8B5CF6"
          description="Toutes les demandes"
        />
        <StatCard
          title="Demandes en Cours"
          value={stats.demandesEnCours}
          icon={<Clock size={24} />}
          color="#F59E0B"
          description="En attente de traitement"
        />
        <StatCard
          title="Demandes Terminées"
          value={stats.demandesTerminees}
          icon={<CheckCircle size={24} />}
          color="#10B981"
          description="Traitées avec succès"
        />
        <StatCard
          title="Total Créations"
          value={stats.totalCreations}
          icon={<Building size={24} />}
          color="#3B82F6"
          description="Documents créés"
        />
        <StatCard
          title="Nouvelles Demandes"
          value={stats.demandesRecentesWeek}
          icon={<TrendingUp size={24} />}
          color="#06B6D4"
          description="Cette semaine"
        />
        <StatCard
          title="Créations Récentes"
          value={stats.creationsRecentesMonth}
          icon={<Calendar size={24} />}
          color="#8B5CF6"
          description="Ce mois-ci"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Applications Per Day Line Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Demandes par Jour</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setTimeRange('week')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  timeRange === 'week'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Semaine
              </button>
              <button
                onClick={() => setTimeRange('month')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  timeRange === 'month'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Mois
              </button>
              <button
                onClick={() => setTimeRange('6months')}
                className={`px-3 py-1 text-sm rounded-md transition-colors ${
                  timeRange === '6months'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                6 Mois
              </button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={applicationsDaily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="applications" stroke="#3B82F6" strokeWidth={2} name="Demandes" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Payment Pie Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-green-600" />
            Répartition des Paiements
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={paymentData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry: any) => `${entry.name || ''}: ${((entry.percent || 0) * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {paymentData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={index === 0 ? '#10B981' : '#F59E0B'} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => `${value.toLocaleString('fr-FR')} €`} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 flex justify-center gap-6">
            {paymentData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: index === 0 ? '#10B981' : '#F59E0B' }}
                />
                <span className="text-sm text-gray-600">
                  {entry.name}: {entry.value.toLocaleString('fr-FR')} €
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Status Distribution Bar Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Répartition par Statut</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="status" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#8B5CF6" name="Nombre de demandes" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* City Distribution Bar Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Répartition par Ville</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={cityData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="city" type="category" width={100} />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#06B6D4" name="Nombre de demandes" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Secteur Activity Distribution Bar Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Répartition par Secteur d'Activité</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={secteurActivityData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="secteur" type="category" width={150} />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" fill="#8B5CF6" name="Nombre de demandes" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status by City Grouped Bar Chart */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Statut par Ville (Top 5)</h3>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={statusCityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="city" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="Brouillon" stackId="a" fill="#FCD34D" />
              <Bar dataKey="Soumise" stackId="a" fill="#3B82F6" />
              <Bar dataKey="Approuvée" stackId="a" fill="#10B981" />
              <Bar dataKey="En cours" stackId="a" fill="#F59E0B" />
              <Bar dataKey="Complétée" stackId="a" fill="#059669" />
              <Bar dataKey="Rejetée" stackId="a" fill="#EF4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Activité Récente</h3>
        {recentActivity.length > 0 ? (
          <div className="space-y-3">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <FileText className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      Demande {activity.forme_juridique}
                    </p>
                    <p className="text-xs text-gray-500">
                      Créée le {new Date(activity.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {getStatusBadge(activity.status)}
                  <span className="text-xs text-gray-400">
                    ID: {activity.id.substring(0, 8)}...
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">Aucune activité récente</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Actions Rapides</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button className="flex items-center space-x-2 p-3 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors">
            <FileText className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-medium">Voir les Demandes</span>
          </button>
          <button className="flex items-center space-x-2 p-3 border border-gray-200 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors">
            <Building className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-medium">Gérer Créations</span>
          </button>
          <button className="flex items-center space-x-2 p-3 border border-gray-200 rounded-lg hover:bg-green-50 hover:border-green-300 transition-colors">
            <Users className="h-5 w-5 text-green-600" />
            <span className="text-sm font-medium">Nouveau Client</span>
          </button>
          <button className="flex items-center space-x-2 p-3 border border-gray-200 rounded-lg hover:bg-yellow-50 hover:border-yellow-300 transition-colors">
            <TrendingUp className="h-5 w-5 text-yellow-600" />
            <span className="text-sm font-medium">Rapports</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MainOverview; 