import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { User } from '../../../utils/userService';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Eye, Edit, Trash2, Search, Filter, ChevronDown, ChevronRight, CheckCircle, Download, Check, Lock, RefreshCw, Unlock, MoreVertical, X } from 'lucide-react';
import { Button } from '../../ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../../ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../ui/accordion';
import { getDemandeById } from '../../../services/demandeService';
import { getSarlauAssocieByDemandeId } from '../../../services/sarlauService';
import { getSasauActionnaireByDemandeId } from '../../../services/sasauService';
import { getSarlAssocies } from '../../../services/sarlService';
import { getSasAssocies } from '../../../services/sasService';
import { getSarlGeranceByDemandeId } from '../../../services/sarlGeranceService';
import { getSasGeranceByDemandeId } from '../../../services/sasGeranceService';
import { getPresidentInfo } from '../../../services/presidentService';
import { getSecteurActivite } from '../../../services/secteurActiviteService';
import { getComplementaryElements } from '../../../services/complementaryElementsService';
import { fileUploadService } from '../../../utils/fileUploadService';
import InformationGeneralesEdit from './InformationGeneralesEdit';
import VersionEntreprise from './Display/EntrepriseDisplay/VersionEntreprise';
import VersionAdministrateur from './Display/AdminDisplay/VersionAdministrateur';
import UnifiedDemandeSections from './Display/UnifiedDemandeSections';

interface Demande {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure: string;
  meeting_date: string | null;
  city: string;
  timeframe: string;
  status: string;
  step: string;
  created_at: string;
  updated_at: string;
  capital_social: number | null;
  step7_completed: boolean;
  edited_by: string | null;
  payment_method: string | null;
  payment_amount: number | null;
  payment_status: string | null;
  payment_proof_url: string | null;
  demande_type?: string | null;
  users: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
}

interface DemandeDetails extends Demande {
  secteurActivite?: any;
  complementaryElements?: any;
  associes?: any;
  actionnaires?: any;
  gerance?: any;
  president?: any;
  documentCreation?: {
    has_certificate: boolean;
    certificate_file?: string;
    company_names: string[];
    location_type: 'domiciliation' | 'bail';
    domiciliation_trust_us: boolean;
    domiciliation_file?: string;
    bail_assistance: boolean;
    bail_file?: string;
  };
  _originalDemande?: Demande; // Store original demande for VersionEntreprise
}

interface ListDemandesProps {
  user: User;
}

const ListDemandes: React.FC<ListDemandesProps> = ({ user }) => {
  const navigate = useNavigate();
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [expandedDemandeId, setExpandedDemandeId] = useState<string | null>(null);
  const [selectedDemande, setSelectedDemande] = useState<DemandeDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [accordionValue, setAccordionValue] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'standard' | 'special'>('standard');
  const [rdvViewMode, setRdvViewMode] = useState<'calendar' | 'cards'>('calendar');
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [rdvDetails, setRdvDetails] = useState<Demande | null>(null);
  const [paymentMenuOpen, setPaymentMenuOpen] = useState<string | null>(null);
  const [isAdvancedSearchOpen, setIsAdvancedSearchOpen] = useState<boolean>(false);
  const [formeFilter, setFormeFilter] = useState<string>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [createdFrom, setCreatedFrom] = useState<string>('');
  const [createdTo, setCreatedTo] = useState<string>('');

  useEffect(() => {
    fetchDemandes();
  }, []);

  // Close payment menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (paymentMenuOpen && !(event.target as Element).closest('.payment-menu-container')) {
        setPaymentMenuOpen(null);
      }
    };

    if (paymentMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [paymentMenuOpen]);

  // Ensure modal is closed when switching to cards view
  useEffect(() => {
    if (rdvViewMode === 'cards') {
      setRdvDetails(null);
    }
  }, [rdvViewMode]);

  const fetchDemandes = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Use robust approach to ensure compatibility with both 
      // old user_ids and new Supabase Auth user_ids (Google OAuth migration)
      const { data: allData, error: allError } = await supabase
        .from('demandes')
        .select('*')
        .is('edited_by', null)
        .order('created_at', { ascending: false });
      
      if (allError) {
        console.error('Error fetching demandes:', allError);
        throw allError;
      }
      
      if (allData && allData.length > 0) {
        const demandesWithUsers = await Promise.all(
          allData.map(async (demande) => {
            // Try to find user by ID first
            let userData = null;
            let userError = null;
            
            try {
              const { data: userById, error: userByIdError } = await supabase
                .from('users')
                .select('first_name, last_name, email, phone')
                .eq('id', demande.user_id)
                .single();
              
              if (!userByIdError && userById) {
                userData = userById;
              } else {
                // If user not found by ID, try to find by email from Supabase Auth
                // This handles the case where Google OAuth users might have different IDs
                console.log(`User not found by ID: ${demande.user_id}, trying auth lookup...`);
                
                // For now, just log that user was not found by ID
                // This likely means it's an orphaned demande or ID mismatch from migration
                console.log(`User not found for demande ${demande.id} with user_id: ${demande.user_id}`);
                
                // Create a placeholder user info to show the demande is not orphaned
                userData = {
                  first_name: 'Utilisateur',
                  last_name: 'Introuvable',
                  email: `user-${demande.user_id.slice(0, 8)}@unknown.com`,
                  phone: ''
                };
              }
            } catch (error) {
              console.warn(`Error fetching user data for demande ${demande.id}:`, error);
              userError = error;
            }
            
            // Fetch payment data
            let paymentProofUrl = demande.payment_proof_url || null;
            let paymentMethod = demande.payment_method || null;
            try {
              const { data: paymentData, error: paymentError } = await supabase
                .from('payments')
                .select('payment_proof_url, status, payment_method')
                .eq('demande_id', demande.id)
                .maybeSingle();
              
              if (!paymentError && paymentData) {
                paymentProofUrl = paymentData.payment_proof_url || null;
                paymentMethod = paymentData.payment_method || demande.payment_method || null;
                // Update payment_status from payments table if available
                if (paymentData.status) {
                  demande.payment_status = paymentData.status;
                }
              }
            } catch (error) {
              console.warn(`Error fetching payment data for demande ${demande.id}:`, error);
            }
            
            return {
              ...demande,
              users: userData,
              payment_proof_url: paymentProofUrl,
              payment_method: paymentMethod
            };
          })
        );
        
        console.log('Fetched demandes with user data:', demandesWithUsers);
        setDemandes(demandesWithUsers);
        return;
      }
      
      setDemandes([]);
    } catch (err) {
      console.error('Error fetching demandes:', err);
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const getFormGroup = (forme: string) => {
    const f = (forme || '').toLowerCase();
    const standard = ['sas', 'sasau', 'sarl', 'sarlau'];
    const special = ['sci', 'sa', 'succursale'];
    if (standard.includes(f)) return 'standard';
    if (special.includes(f)) return 'special';
    return 'unknown';
  };

  const getFormGroupLabel = (forme: string) => {
    const group = getFormGroup(forme);
    if (group === 'standard') return 'Standard';
    if (group === 'special') return 'Spéciale';
    return 'Autre';
  };

  const getFormGroupBadgeClass = (forme: string) => {
    const group = getFormGroup(forme);
    switch (group) {
      case 'standard':
        return 'bg-blue-100 text-blue-800';
      case 'special':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'submitted':
        return 'bg-blue-100 text-blue-800';
      case 'approved':
        return 'bg-emerald-100 text-emerald-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'draft':
        return 'Brouillon';
      case 'submitted':
        return 'Soumise';
      case 'approved':
        return 'Approuvée';
      case 'in_progress':
        return 'En cours';
      case 'completed':
        return 'Complétée';
      case 'rejected':
        return 'Rejetée';
      default:
        return status || 'Inconnu';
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
      case 'approuvé':
        return 'bg-green-100 text-green-800';
      case 'rejeté':
        return 'bg-red-100 text-red-800';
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
      case 'approuvé':
        return 'Approuvé';
      case 'rejeté':
        return 'Rejeté';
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
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  const fetchDemandeDetails = async (demandeId: string, formeJuridique: string) => {
    try {
      // Fetch base demande data
      const { demande, error: demandeError } = await getDemandeById(demandeId);
      if (demandeError) throw demandeError;

      // Find the original demande ID (where edited_by IS NULL) for fetching original data
      // If the current demande is admin-edited, we need to find the original one
      let originalDemandeId = demandeId;
      let originalDemandeData = demande;
      
      if (demande.edited_by) {
        // This is an admin-edited demande, find the original one
        const { data: originalDemande, error: originalError } = await supabase
          .from('demandes')
          .select(`
            *,
            users!demandes_user_id_fkey (
              first_name,
              last_name,
              email,
              phone
            )
          `)
          .eq('user_id', demande.user_id)
          .is('edited_by', null)
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        
        if (!originalError && originalDemande) {
          originalDemandeId = originalDemande.id;
          // Ensure user data is included
          originalDemandeData = {
            ...originalDemande,
            users: originalDemande.users || demande.users
          };
        }
      }

      // Initialize details object with the current demande (could be original or admin-edited)
      // But we'll use originalDemandeData for VersionEntreprise display
      const details: DemandeDetails = {
        ...demande,
        // Store original demande data separately for VersionEntreprise
        _originalDemande: originalDemandeData,
      };

      // Fetch common data for all types - use original demande ID to get original data
      const [secteurActivite, complementaryElements] = await Promise.all([
        getSecteurActivite(originalDemandeId),
        getComplementaryElements(originalDemandeId)
      ]);

      details.secteurActivite = secteurActivite;
      details.complementaryElements = complementaryElements;

      // Fetch document creation data - use original demande ID to get original data
      try {
        const { data: docData, error: docError } = await supabase
          .from('document_creation')
          .select('*')
          .eq('demande_id', originalDemandeId)
          .is('edited_by', null)
          .maybeSingle();

        if (docError && docError.code !== 'PGRST116') {
          console.error('Error fetching document creation data:', docError);
        } else if (docData) {
          details.documentCreation = {
            has_certificate: docData.has_certificate || false,
            certificate_file: docData.certificate_file,
            company_names: docData.company_names || [],
            location_type: docData.location_type || 'domiciliation',
            domiciliation_trust_us: docData.domiciliation_trust_us || false,
            domiciliation_file: docData.domiciliation_file,
            bail_assistance: docData.bail_assistance || false,
            bail_file: docData.bail_file
          };
        }
      } catch (docError) {
        console.error('Error fetching document creation data:', docError);
      }

      // Fetch specific data based on forme juridique + structure using exact database structure
      const formeType = formeJuridique.toLowerCase();
      const structureType = demande.structure?.toLowerCase();

      if (formeType === 'sarl' && structureType === 'seul') {
        // SARLAU: sarlau_associe table (single associé unique) - use original demande ID
        const { data: associe } = await getSarlauAssocieByDemandeId(originalDemandeId);
        details.associes = associe;
        
        // SARLAU Gérance: sarlau_gerance_associe + sarlau_gerance_gerants - use original demande ID
        try {
          const { data: sarlauGerance, error: sarlauGeranceError } = await supabase
            .from('sarlau_gerance_associe')
            .select('*')
            .eq('demande_id', originalDemandeId)
            .is('edited_by', null)
            .maybeSingle();

          if (!sarlauGeranceError && sarlauGerance) {
            const { data: gerants } = await supabase
              .from('sarlau_gerance_gerants')
              .select('*')
              .eq('sarlau_gerance_id', sarlauGerance.id);

            details.gerance = {
              ...sarlauGerance,
              gerants: gerants || []
            };
          }
        } catch (error) {
          console.error('Error fetching SARLAU gérance:', error);
        }
      } else if (formeType === 'sas' && structureType === 'seul') {
        // SASAU: sasau_actionnaire table (single actionnaire unique) - use original demande ID
        const { data: actionnaire } = await getSasauActionnaireByDemandeId(originalDemandeId);
        details.actionnaires = actionnaire;
        
        // SASAU Gérance: sasau_gerance + sasau_gerance_personne_physique + sasau_gerance_personne_morale - use original demande ID
        try {
          const { data: sasauGerance, error: sasauGeranceError } = await supabase
            .from('sasau_gerance')
            .select('*')
            .eq('demande_id', originalDemandeId)
            .is('edited_by', null)
            .maybeSingle();

          if (!sasauGeranceError && sasauGerance) {
            const [physiques, morales] = await Promise.all([
              supabase
                .from('sasau_gerance_personne_physique')
                .select('*')
                .eq('sasau_gerance_id', sasauGerance.id),
              supabase
                .from('sasau_gerance_personne_morale')
                .select('*')
                .eq('sasau_gerance_id', sasauGerance.id)
            ]);

            details.gerance = {
              ...sasauGerance,
              personnesPhysiques: physiques.data || [],
              personnesMorales: morales.data || []
            };
          }
        } catch (error) {
          console.error('Error fetching SASAU gérance:', error);
        }
      } else if (formeType === 'sarl' && structureType === 'plusieurs') {
        // SARL: sarl_associe_personne_physique + sarl_associe_personne_morale - use original demande ID
        const associes = await getSarlAssocies(originalDemandeId);
        details.associes = associes;
        
        // SARL Gérance: sarl_gerance + sarl_gerance_gerants - use original demande ID
        const { data: gerance } = await getSarlGeranceByDemandeId(originalDemandeId);
        details.gerance = gerance;
      } else if (formeType === 'sas' && structureType === 'plusieurs') {
        // SAS: sas_personne_physique_actionnaires + sas_personne_morale_actionnaires - use original demande ID
        const actionnaires = await getSasAssocies(originalDemandeId);
        details.actionnaires = actionnaires;
        
        // SAS Gérance: sas_gerance + sas_gerance_personnes_physiques + sas_gerance_personnes_morales - use original demande ID
        const { data: gerance } = await getSasGeranceByDemandeId(originalDemandeId);
        details.gerance = gerance;
        
        // SAS President: Find president from actionnaires (no separate president table)
        try {
          // Check for president in personnes physiques
          const presidentPhysique = actionnaires?.personnesPhysiques?.find((p: any) => p.is_president);
          // Check for president in personnes morales
          const presidentMorale = actionnaires?.personnesMorales?.find((p: any) => p.is_president);
          
          if (presidentPhysique) {
            details.president = {
              type: 'physique',
              ...presidentPhysique
            };
          } else if (presidentMorale) {
            details.president = {
              type: 'morale',
              ...presidentMorale
            };
          }
        } catch (error) {
          console.error('Error extracting SAS president:', error);
        }
      } else {
        // Legacy fallback for old data without structure field - use original demande ID
        switch (formeType) {
          case 'sarlau': {
            const { data: associe } = await getSarlauAssocieByDemandeId(originalDemandeId);
            details.associes = associe;
            break;
          }
          case 'sasau': {
            const { data: actionnaire } = await getSasauActionnaireByDemandeId(originalDemandeId);
            details.actionnaires = actionnaire;
            break;
          }
          case 'sarl': {
            const associes = await getSarlAssocies(originalDemandeId);
            details.associes = associes;
            const { data: gerance } = await getSarlGeranceByDemandeId(originalDemandeId);
            details.gerance = gerance;
            break;
          }
          case 'sas': {
            const actionnaires = await getSasAssocies(originalDemandeId);
            details.actionnaires = actionnaires;
            const { data: gerance } = await getSasGeranceByDemandeId(originalDemandeId);
            details.gerance = gerance;
            break;
          }
        }
      }

      return details;
    } catch (error) {
      console.error('Error fetching demande details:', error);
      throw error;
    }
  };

  const handleViewDemande = async (demandeId: string, formeJuridique: string) => {
    if (expandedDemandeId === demandeId) {
      setExpandedDemandeId(null);
      setSelectedDemande(null);
      setAccordionValue([]);
      return;
    }

    setExpandedDemandeId(demandeId);
    setDetailsLoading(true);
    setDetailsError(null);
    setAccordionValue([]);
    
    try {
      const details = await fetchDemandeDetails(demandeId, formeJuridique);
      setSelectedDemande(details);
    } catch (err) {
      setDetailsError('Erreur lors du chargement des détails de la demande');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleEditDemande = (demandeId: string) => {
    // Find the demande to check its type
    const demande = demandes.find(d => d.id === demandeId);
    const demandeType = demande?.demande_type || 'standard';
    
    // Route to appropriate edit page based on demande type
    if (demandeType === 'fast') {
      // For fast demandes, we might need a different route or pass a query param
      // For now, navigate to edit with a query param to indicate it's a fast demande
      navigate(`/admin/demandes/edit/${demandeId}?type=fast`);
    } else {
    navigate(`/admin/demandes/edit/${demandeId}`);
    }
  };

  const handleDeleteDemande = async (demandeId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette demande ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('demandes')
        .delete()
        .eq('id', demandeId);

      if (error) throw error;

      // Refresh the list
      fetchDemandes();
    } catch (err) {
      console.error('Error deleting demande:', err);
      alert('Erreur lors de la suppression de la demande');
    }
  };

  const handleApproveDemande = async (demandeId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir approuver cette demande ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('demandes')
        .update({ 
          status: 'approved',
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (error) throw error;

      // Update the local state
      setDemandes(demandes.map(d => 
        d.id === demandeId 
          ? { ...d, status: 'approved', updated_at: new Date().toISOString() }
          : d
      ));

      // Update selected demande if it's the one being approved
      if (selectedDemande && selectedDemande.id === demandeId) {
        setSelectedDemande({
          ...selectedDemande,
          status: 'approved',
          updated_at: new Date().toISOString()
        });
      }

      alert('Demande approuvée avec succès !');
    } catch (err) {
      console.error('Error approving demande:', err);
      alert('Erreur lors de l\'approbation de la demande');
    }
  };

  const handleDisableModification = async (demandeId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir désactiver les modifications pour cette demande ? Le client ne pourra plus la modifier.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('demandes')
        .update({ 
          status: 'in_progress',
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (error) throw error;

      // Update the local state
      setDemandes(demandes.map(d => 
        d.id === demandeId 
          ? { ...d, status: 'in_progress', updated_at: new Date().toISOString() }
          : d
      ));

      // Update selected demande if it's the one being updated
      if (selectedDemande && selectedDemande.id === demandeId) {
        setSelectedDemande({
          ...selectedDemande,
          status: 'in_progress',
          updated_at: new Date().toISOString()
        });
      }

      alert('Modifications désactivées avec succès ! La demande est maintenant en cours de traitement.');
    } catch (err) {
      console.error('Error disabling modifications:', err);
      alert('Erreur lors de la désactivation des modifications');
    }
  };

  const handleEnableModification = async (demandeId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir réactiver les modifications pour cette demande ? Le client pourra à nouveau la modifier.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('demandes')
        .update({ 
          status: 'submitted',
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (error) throw error;

      // Update the local state
      setDemandes(demandes.map(d => 
        d.id === demandeId 
          ? { ...d, status: 'submitted', updated_at: new Date().toISOString() }
          : d
      ));

      // Update selected demande if it's the one being updated
      if (selectedDemande && selectedDemande.id === demandeId) {
        setSelectedDemande({
          ...selectedDemande,
          status: 'submitted',
          updated_at: new Date().toISOString()
        });
      }

      alert('Modifications réactivées avec succès ! Le client peut maintenant modifier sa demande.');
    } catch (err) {
      console.error('Error enabling modifications:', err);
      alert('Erreur lors de la réactivation des modifications');
    }
  };

  const handleDownloadFile = async (filePath: string, fileName: string) => {
    try {
      const url = await fileUploadService.getFileUrl(filePath);
      if (url) {
        // Open file in a new tab instead of downloading
        window.open(url, '_blank');
      } else {
        alert('Impossible d\'ouvrir le fichier');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      alert('Erreur lors de l\'ouverture du fichier');
    }
  };

  const handleViewPaymentProof = async (demandeId: string, paymentProofUrl: string) => {
    try {
      setPaymentMenuOpen(null);
      // Import payment service functions
      const { getSignedUrlForPaymentProof, extractPaymentProofFilePath } = await import('../../../services/paymentService');
      
      const filePath = extractPaymentProofFilePath(paymentProofUrl);
      if (!filePath) {
        alert('Impossible d\'extraire le chemin du fichier');
        return;
      }

      const { signedUrl, error: urlError } = await getSignedUrlForPaymentProof(filePath);
      
      if (urlError || !signedUrl) {
        alert('Impossible de générer le lien de visualisation');
        return;
      }

      window.open(signedUrl, '_blank');
    } catch (err) {
      console.error('Error viewing payment proof:', err);
      alert('Erreur lors de l\'ouverture du justificatif');
    }
  };

  const handleApprovePayment = async (demandeId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir approuver ce paiement ?')) {
      return;
    }

    try {
      setPaymentMenuOpen(null);
      
      // Update payments table
      const { error: paymentError } = await supabase
        .from('payments')
        .update({ 
          status: 'approuvé',
          updated_at: new Date().toISOString()
        })
        .eq('demande_id', demandeId);

      if (paymentError) throw paymentError;

      // Update demandes table
      const { error: demandeError } = await supabase
        .from('demandes')
        .update({ 
          payment_status: 'approuvé',
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (demandeError) throw demandeError;

      // Update local state
      setDemandes(demandes.map(d => 
        d.id === demandeId 
          ? { ...d, payment_status: 'approuvé', updated_at: new Date().toISOString() }
          : d
      ));

      alert('Paiement approuvé avec succès !');
    } catch (err) {
      console.error('Error approving payment:', err);
      alert('Erreur lors de l\'approbation du paiement');
    }
  };

  const handleRejectPayment = async (demandeId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir rejeter ce paiement ?')) {
      return;
    }

    try {
      setPaymentMenuOpen(null);
      
      // Update payments table
      const { error: paymentError } = await supabase
        .from('payments')
        .update({ 
          status: 'rejeté',
          updated_at: new Date().toISOString()
        })
        .eq('demande_id', demandeId);

      if (paymentError) throw paymentError;

      // Update demandes table
      const { error: demandeError } = await supabase
        .from('demandes')
        .update({ 
          payment_status: 'rejeté',
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (demandeError) throw demandeError;

      // Update local state
      setDemandes(demandes.map(d => 
        d.id === demandeId 
          ? { ...d, payment_status: 'rejeté', updated_at: new Date().toISOString() }
          : d
      ));

      alert('Paiement rejeté avec succès !');
    } catch (err) {
      console.error('Error rejecting payment:', err);
      alert('Erreur lors du rejet du paiement');
    }
  };

  const getFileName = (filePath: string) => {
    return filePath.split('/').pop() || 'document';
  };

  const filterDemandes = (demandes: Demande[]) => {
    return demandes.filter(demande => {
      const matchesSearch = 
        demande.forme_juridique?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.structure?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${demande.forme_juridique} ${demande.structure}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.users?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.users?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.users?.email?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || demande.status === statusFilter;
      const matchesPayment = paymentFilter === 'all' || demande.payment_status === paymentFilter;
      const matchesForme =
        formeFilter === 'all' ||
        (demande.forme_juridique || '').toLowerCase() ===
          formeFilter.toLowerCase();
      const matchesCity =
        cityFilter === 'all' ||
        (demande.city || '').toLowerCase() === cityFilter.toLowerCase();

      let matchesDate = true;
      if (createdFrom) {
        const createdAt = new Date(demande.created_at);
        const fromDate = new Date(createdFrom);
        // normalize fromDate to start of day
        fromDate.setHours(0, 0, 0, 0);
        matchesDate = matchesDate && createdAt >= fromDate;
      }
      if (createdTo) {
        const createdAt = new Date(demande.created_at);
        const toDate = new Date(createdTo);
        // normalize toDate to end of day
        toDate.setHours(23, 59, 59, 999);
        matchesDate = matchesDate && createdAt <= toDate;
      }

      return matchesSearch && matchesStatus && matchesPayment && matchesForme && matchesCity && matchesDate;
    });
  };

  const filteredDemandes = filterDemandes(demandes);
  const standardForms = ['sas', 'sasau', 'sarl', 'sarlau'];
  const specialForms = ['sci', 'sa', 'succursale'];
  const standardDemandes = filteredDemandes.filter(d => standardForms.includes((d.forme_juridique || '').toLowerCase()));
  const specialDemandes = filteredDemandes.filter(d => specialForms.includes((d.forme_juridique || '').toLowerCase()));

  // Calendar helpers for special demandes (RDVs)
  const startOfMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const endOfMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0);
  const startWeekDay = startOfMonth.getDay() === 0 ? 7 : startOfMonth.getDay(); // Monday=1..Sunday=7
  const daysInMonth = endOfMonth.getDate();
  const prevMonthDaysToShow = startWeekDay - 1;
  const totalCells = Math.ceil((prevMonthDaysToShow + daysInMonth) / 7) * 7;
  const firstCellDate = new Date(startOfMonth);
  firstCellDate.setDate(startOfMonth.getDate() - prevMonthDaysToShow);

  const formatKey = (date: Date) => {
    const y = date.getFullYear();
    const m = `${date.getMonth() + 1}`.padStart(2, '0');
    const d = `${date.getDate()}`.padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const eventsByDay: Record<string, Demande[]> = {};
  specialDemandes.forEach(d => {
    if (d.meeting_date) {
      const dt = new Date(d.meeting_date);
      const key = formatKey(dt);
      if (!eventsByDay[key]) eventsByDay[key] = [];
      eventsByDay[key].push(d);
    }
  });

  const goPrevMonth = () => {
    const d = new Date(calendarMonth);
    d.setMonth(d.getMonth() - 1);
    setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const goNextMonth = () => {
    const d = new Date(calendarMonth);
    d.setMonth(d.getMonth() + 1);
    setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const handleEditSection = (section: string) => {
    setEditingSection(section);
  };

  const handleSaveSection = async () => {
    setEditingSection(null);
    // Refresh the demande details to show updated data
    if (selectedDemande && expandedDemandeId) {
      try {
        const details = await fetchDemandeDetails(expandedDemandeId, selectedDemande.forme_juridique);
        setSelectedDemande(details);
      } catch (err) {
        console.error('Error refreshing demande details:', err);
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingSection(null);
  };

  const renderDemandeDetails = (demande: DemandeDetails) => {
    if (editingSection === 'client_info') {
      return (
        <InformationGeneralesEdit
          demande={demande}
          onSave={handleSaveSection}
          onCancel={handleCancelEdit}
        />
      );
    }

    return (
      <div className="space-y-6">
        {/* Informations Client - section unique pour Entreprise + Administrateur */}
        <div className="border rounded-lg p-4 bg-white shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold flex items-center">
              <span className="bg-gray-100 text-gray-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">👤</span>
              Informations Client
            </h2>
            <button
              onClick={() => handleEditSection('client_info')}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
              title="Modifier les informations client"
            >
              <Edit className="h-5 w-5 text-gray-400 hover:text-gray-600" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div>
              <div><span className="font-medium">Nom:</span> {demande.users?.first_name} {demande.users?.last_name}</div>
              <div><span className="font-medium">Email:</span> {demande.users?.email}</div>
            </div>
            <div>
              <div><span className="font-medium">Téléphone:</span> {demande.users?.phone || '—'}</div>
              <div><span className="font-medium">Date de création:</span> {formatDate(demande.created_at)}</div>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Ces informations sont communes à la version Entreprise et à la version Administrateur.
          </p>
        </div>

        {/* Colonnes Entreprise / Administrateur */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Version Entreprise Column */}
          <div className="lg:border-r lg:pr-6">
            <div className="sticky top-0 bg-white pb-4 mb-4 border-b">
              <h2 className="text-xl font-bold text-blue-600 flex items-center">
                <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">🏢</span>
                Version Entreprise
              </h2>
              <p className="text-sm text-gray-600 mt-1">Données originales saisies par l'entreprise</p>
            </div>
            <VersionEntreprise 
              demande={demande._originalDemande || demande} 
              accordionValue={accordionValue}
              onAccordionValueChange={setAccordionValue}
            />
          </div>

          {/* Version Administrateur Column */}
          <div className="lg:pl-6">
            <div className="sticky top-0 bg-white pb-4 mb-4 border-b">
              <h2 className="text-xl font-bold text-blue-600 flex items-center">
                <span className="bg-blue-100 text-blue-800 rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">👨‍💼</span>
                Version Administrateur
              </h2>
              <p className="text-sm text-gray-600 mt-1">Données modifiées par l'administrateur</p>
            </div>
            <VersionAdministrateur 
              demande={demande} 
              accordionValue={accordionValue}
              onAccordionValueChange={setAccordionValue}
            />
          </div>
        </div>

        {/* Sections unifiées pour les deux versions */}
        <UnifiedDemandeSections 
          demande={demande}
          accordionValue={accordionValue}
          onAccordionValueChange={setAccordionValue}
        />
      </div>
    );
  };

  const renderDemandesTable = (demandes: Demande[], title: string, emptyMessage: string) => (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500 mt-1">
          {demandes.length} demande{demandes.length !== 1 ? 's' : ''}
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Client</TableHead>
            <TableHead>Forme Juridique</TableHead>
            <TableHead>Ville</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Statut paiement</TableHead>
            <TableHead>Justificatif paiement</TableHead>
            <TableHead>Créée le</TableHead>
            <TableHead>Mise à jour</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {demandes.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="text-center py-8 text-gray-500">
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            demandes.map((demande) => (
            <React.Fragment key={demande.id}>
              <TableRow className={`hover:bg-gray-50 ${expandedDemandeId === demande.id ? 'bg-gray-50' : ''}`}>
                <TableCell>
                  <div>
                    <div className="font-medium text-gray-900">
                      {demande.users?.first_name} {demande.users?.last_name}
                    </div>
                    <div className="text-gray-500 text-sm">
                      {demande.users?.email}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{demande.forme_juridique}</div>
                    <div className="mt-1 flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 inline-flex text-xs leading-5 font-medium rounded-full ${getFormGroupBadgeClass(demande.forme_juridique)}`}>
                        {getFormGroupLabel(demande.forme_juridique)}
                      </span>
                      {demande.demande_type === 'fast' && (
                        <span className="px-2 py-0.5 inline-flex text-xs leading-5 font-medium rounded-full bg-orange-100 text-orange-800">
                          Fast
                        </span>
                      )}
                    </div>
                    {demande.structure && (
                      <div className="text-sm text-gray-500">{demande.structure}</div>
                    )}
                  </div>
                </TableCell>
                <TableCell>{demande.city}</TableCell>
                <TableCell>
                  <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(demande.status)}`}>
                    {getStatusLabel(demande.status)}
                  </span>
                </TableCell>
                <TableCell>
                  <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getPaymentStatusBadgeClass(demande.payment_status)}`}>
                    {getPaymentStatusLabel(demande.payment_status)}
                  </span>
                </TableCell>
                <TableCell>
                  {demande.payment_proof_url ? (
                    <div className="relative payment-menu-container">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPaymentMenuOpen(paymentMenuOpen === demande.id ? null : demande.id)}
                        className="h-9 w-9 p-0 border-2 border-blue-500 hover:bg-blue-50 hover:border-blue-600 transition-all"
                        title="Actions de paiement"
                      >
                        <MoreVertical className="h-5 w-5 text-blue-600" />
                      </Button>
                      {paymentMenuOpen === demande.id && (
                        <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-50 border border-gray-200">
                          <div className="py-1">
                            <button
                              onClick={() => handleViewPaymentProof(demande.id, demande.payment_proof_url!)}
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                            >
                              <Eye className="h-4 w-4 mr-2" />
                              Voir
                            </button>
                            {demande.payment_status !== 'approuvé' && (
                              <button
                                onClick={() => handleApprovePayment(demande.id)}
                                className="w-full text-left px-4 py-2 text-sm text-green-700 hover:bg-green-50 flex items-center"
                              >
                                <CheckCircle className="h-4 w-4 mr-2" />
                                Approuver
                              </button>
                            )}
                            {demande.payment_status !== 'rejeté' && (
                              <button
                                onClick={() => handleRejectPayment(demande.id)}
                                className="w-full text-left px-4 py-2 text-sm text-red-700 hover:bg-red-50 flex items-center"
                              >
                                <X className="h-4 w-4 mr-2" />
                                Rejeter
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : demande.payment_method === 'card' ? (
                    <span className="text-sm text-gray-600 font-medium">Carte bancaire</span>
                  ) : (
                    <span className="text-gray-400 text-sm">Aucun justificatif</span>
                  )}
                </TableCell>
                <TableCell className="text-gray-500">
                  {formatDate(demande.created_at)}
                </TableCell>
                <TableCell className="text-gray-500">
                  {formatDate(demande.updated_at)}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewDemande(demande.id, demande.forme_juridique)}
                    >
                      {expandedDemandeId === demande.id ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                    {demande.status === 'submitted' && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleApproveDemande(demande.id)}
                          className="text-green-600 hover:text-green-700 hover:bg-green-50"
                          title="Approuver la demande"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDisableModification(demande.id)}
                          className="text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                          title="Désactiver les modifications"
                        >
                          <Lock className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    {demande.status === 'in_progress' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEnableModification(demande.id)}
                        className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                        title="Réactiver les modifications"
                      >
                        <Unlock className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditDemande(demande.id)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteDemande(demande.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
              {expandedDemandeId === demande.id && (
                <TableRow>
              <TableCell colSpan={9} className="bg-gray-50 px-8 py-4">
                    {detailsLoading ? (
                      <div className="flex justify-center items-center p-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                      </div>
                    ) : detailsError ? (
                      <div className="text-red-600 p-4">{detailsError}</div>
                    ) : selectedDemande ? (
                      renderDemandeDetails(selectedDemande)
                    ) : null}
                  </TableCell>
                </TableRow>
              )}
            </React.Fragment>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex items-center border-b">
        <button
          className={`px-4 py-2 -mb-px border-b-2 transition-colors ${activeTab === 'standard' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-800'}`}
          onClick={() => setActiveTab('standard')}
        >
          Standard (SAS, SASAU, SARL, SARLAU)
        </button>
        <button
          className={`ml-4 px-4 py-2 -mb-px border-b-2 transition-colors ${activeTab === 'special' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600 hover:text-gray-800'}`}
          onClick={() => setActiveTab('special')}
        >
          Spéciales (SA, SCI, Succursale) - RDVs
        </button>
      </div>

      {/* Controls + Recherche avancée */}
      {activeTab === 'standard' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher une demande..."
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={fetchDemandes}
                disabled={loading}
                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Actualiser la liste"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Actualiser
              </button>
              <button
                type="button"
                onClick={() => setIsAdvancedSearchOpen(prev => !prev)}
                className="inline-flex items-center px-3 py-2 border border-blue-500 text-sm font-medium rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <Filter className="h-4 w-4 mr-2" />
                Recherche avancée
              </button>
            </div>
          </div>

          {isAdvancedSearchOpen && (
            <div className="border rounded-lg p-4 bg-gray-50 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Statut de la demande
                  </label>
                  <select
                    className="w-full border rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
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
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Statut paiement
                  </label>
                  <select
                    className="w-full border rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                  >
                    <option value="all">Tous les paiements</option>
                    <option value="pending">En attente</option>
                    <option value="paid">Payé</option>
                    <option value="completed">Achevé</option>
                    <option value="failed">Échoué</option>
                    <option value="cancelled">Annulé</option>
                    <option value="refunded">Remboursé</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Forme juridique
                  </label>
                  <select
                    className="w-full border rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formeFilter}
                    onChange={(e) => setFormeFilter(e.target.value)}
                  >
                    <option value="all">Toutes les formes</option>
                    <option value="sarl">SARL</option>
                    <option value="sarlau">SARLAU</option>
                    <option value="sas">SAS</option>
                    <option value="sasau">SASAU</option>
                    <option value="sci">SCI</option>
                    <option value="sa">SA</option>
                    <option value="succursale">Succursale</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Ville
                  </label>
                  <select
                    className="w-full border rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={cityFilter}
                    onChange={(e) => setCityFilter(e.target.value)}
                  >
                    <option value="all">Toutes les villes</option>
                    <option value="Casablanca">Casablanca</option>
                    <option value="Rabat">Rabat</option>
                    <option value="Marrakech">Marrakech</option>
                    <option value="Tanger">Tanger</option>
                    <option value="Fès">Fès</option>
                    <option value="Dakhla">Dakhla</option>
                    <option value="Agadir">Agadir</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Date de création - du
                  </label>
                  <input
                    type="date"
                    className="w-full border rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={createdFrom}
                    onChange={(e) => setCreatedFrom(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Date de création - au
                  </label>
                  <input
                    type="date"
                    className="w-full border rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={createdTo}
                    onChange={(e) => setCreatedTo(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                    setPaymentFilter('all');
                    setFormeFilter('all');
                    setCityFilter('all');
                    setCreatedFrom('');
                    setCreatedTo('');
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-gray-300 text-gray-700 bg-white hover:bg-gray-50"
                >
                  Réinitialiser
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'standard' ? (
        renderDemandesTable(
          standardDemandes,
          'Demandes Utilisateurs (Standard)',
          standardDemandes.length === 0 && demandes.length > 0 
            ? 'Aucune demande standard ne correspond aux critères de recherche'
            : 'Aucune demande standard trouvée'
        )
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-gray-900">RDVs (SA, SCI, Succursale)</h3>
              <p className="text-sm text-gray-500 mt-1">
                {rdvViewMode === 'calendar'
                  ? 'Calendrier des rendez-vous planifiés'
                  : 'Liste des rendez-vous sous forme de cartes'}
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <div className="inline-flex rounded-md shadow-sm" role="group">
                <button
                  type="button"
                  className={`px-3 py-1 text-sm font-medium border rounded-l-md ${
                    rdvViewMode === 'calendar'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                  onClick={() => setRdvViewMode('calendar')}
                >
                  Calendrier
                </button>
                <button
                  type="button"
                  className={`px-3 py-1 text-sm font-medium border-t border-b border-r rounded-r-md ${
                    rdvViewMode === 'cards'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                  onClick={() => setRdvViewMode('cards')}
                >
                  Cartes
                </button>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={goPrevMonth}
                  className="px-3 py-1 border rounded-md hover:bg-gray-50"
                  title="Mois précédent"
                >
                  ◀
                </button>
                <div className="px-3 py-1 text-gray-700 font-medium">
                  {format(calendarMonth, 'MMMM yyyy', { locale: fr })}
                </div>
                <button
                  onClick={goNextMonth}
                  className="px-3 py-1 border rounded-md hover:bg-gray-50"
                  title="Mois suivant"
                >
                  ▶
                </button>
              </div>
            </div>
          </div>

          {rdvViewMode === 'calendar' ? (
            <div className="p-4">
              <div className="grid grid-cols-7 gap-2 text-xs font-medium text-gray-600 mb-2">
                <div className="text-center">Lun</div>
                <div className="text-center">Mar</div>
                <div className="text-center">Mer</div>
                <div className="text-center">Jeu</div>
                <div className="text-center">Ven</div>
                <div className="text-center">Sam</div>
                <div className="text-center">Dim</div>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: totalCells }).map((_, i) => {
                  const cellDate = new Date(firstCellDate);
                  cellDate.setDate(firstCellDate.getDate() + i);
                  const isCurrentMonth = cellDate.getMonth() === calendarMonth.getMonth();
                  const key = formatKey(cellDate);
                  const dayEvents = (eventsByDay[key] || []).sort((a, b) => {
                    const da = new Date(a.meeting_date || '');
                    const db = new Date(b.meeting_date || '');
                    return da.getTime() - db.getTime();
                  });
                  return (
                    <div
                      key={i}
                      className={`border rounded-md p-2 min-h-[90px] ${
                        isCurrentMonth ? 'bg-white' : 'bg-gray-50 text-gray-400'
                      }`}
                    >
                      <div className="text-xs font-semibold mb-1">{cellDate.getDate()}</div>
                      <div className="space-y-1">
                        {dayEvents.length === 0
                          ? null
                          : dayEvents.map((ev) => {
                              const t = ev.meeting_date
                                ? format(new Date(ev.meeting_date), 'HH:mm', { locale: fr })
                                : '';
                              const client = `${ev.users?.first_name || ''} ${
                                ev.users?.last_name || ''
                              }`.trim();
                              return (
                                <button
                                  key={ev.id}
                                  className="w-full text-left text-[11px] leading-snug bg-blue-50 border border-blue-200 text-blue-700 rounded px-1 py-0.5 hover:bg-blue-100"
                                  onClick={() => setRdvDetails(ev)}
                                >
                                  <div className="truncate">
                                    {t} • {ev.forme_juridique.toUpperCase()}
                                  </div>
                                  <div className="truncate text-[10px] text-blue-600">
                                    {client || ev.id}
                                  </div>
                                </button>
                              );
                            })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {specialDemandes.filter(ev => {
                if (!ev.meeting_date) return false;
                const d = new Date(ev.meeting_date);
                return (
                  d.getFullYear() === calendarMonth.getFullYear() &&
                  d.getMonth() === calendarMonth.getMonth()
                );
              }).length === 0 ? (
                <div className="col-span-full text-center text-gray-500 text-sm">
                  Aucun rendez-vous spécial trouvé pour ce mois.
                </div>
              ) : (
                specialDemandes
                  .filter(ev => {
                    if (!ev.meeting_date) return false;
                    const d = new Date(ev.meeting_date);
                    return (
                      d.getFullYear() === calendarMonth.getFullYear() &&
                      d.getMonth() === calendarMonth.getMonth()
                    );
                  })
                  .slice()
                  .sort((a, b) => {
                    const da = a.meeting_date ? new Date(a.meeting_date).getTime() : 0;
                    const db = b.meeting_date ? new Date(b.meeting_date).getTime() : 0;
                    return da - db;
                  })
                  .map((ev) => (
                    <div
                      key={ev.id}
                      className="border rounded-xl p-4 bg-white shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[11px] font-semibold uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                            {ev.forme_juridique?.toUpperCase() || '—'}
                          </span>
                          {ev.meeting_date && (
                            <div className="flex flex-col items-end text-xs text-gray-500">
                              <span>
                                {format(new Date(ev.meeting_date), 'dd MMM yyyy', { locale: fr })}
                              </span>
                              <span className="mt-0.5 inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                                {format(new Date(ev.meeting_date), 'HH:mm', { locale: fr })}
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="space-y-1.5 text-xs text-gray-700 mt-1">
                          <div className="text-sm font-semibold text-gray-900">
                            {`${ev.users?.first_name || ''} ${ev.users?.last_name || ''}`.trim() ||
                              'Client inconnu'}
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Tél:</span>
                            <span>{ev.users?.phone || '—'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="font-medium">Email:</span>
                            <span className="truncate max-w-[160px] text-right">
                              {ev.users?.email || '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          )}
        </div>
      )}
      {/* RDV Modal */}
      {rdvDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setRdvDetails(null)}></div>
          <div className="relative bg-white rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Détails du Rendez-vous</h3>
              <button
                className="text-gray-400 hover:text-gray-600"
                onClick={() => setRdvDetails(null)}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>
            <div className="flex items-center space-x-4">
              <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">
                {`${rdvDetails.users?.first_name?.[0] || ''}${rdvDetails.users?.last_name?.[0] || ''}`.toUpperCase() || '👤'}
              </div>
              <div>
                <div className="text-sm text-gray-700">
                  <span className="font-medium">Nom: </span>
                  {`${rdvDetails.users?.first_name || ''} ${rdvDetails.users?.last_name || ''}`.trim() || '—'}
                </div>
                <div className="text-sm text-gray-700">
                  <span className="font-medium">Tél: </span>
                  {rdvDetails.users?.phone || '—'}
                </div>
                <div className="text-sm text-gray-700">
                  <span className="font-medium">Email: </span>
                  {rdvDetails.users?.email || '—'}
                </div>
              </div>
            </div>
            <div className="mt-4 border-t pt-4 text-sm text-gray-600">
              <div>
                <span className="font-medium">Forme: </span>
                {rdvDetails.forme_juridique?.toUpperCase() || '—'}
              </div>
              <div>
                <span className="font-medium">Date & heure: </span>
                {rdvDetails.meeting_date ? format(new Date(rdvDetails.meeting_date), 'dd MMM yyyy HH:mm', { locale: fr }) : '—'}
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                onClick={() => setRdvDetails(null)}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ListDemandes; 