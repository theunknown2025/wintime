import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { getDemandeById } from '../services/demandeService';
import { supabase } from '../utils/supabaseClient';

interface DemandeData {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure: string;
  status: string;
  city?: string;
  timeframe?: string;
  capital_social?: number;
  meeting_date?: Date;
  step?: string;
  created_at?: string;
  updated_at?: string;
}

interface DemandeContextType {
  demandeId: string | null;
  demandeData: DemandeData | null;
  loading: boolean;
  error: string | null;
  refreshDemande: () => Promise<void>;
  setDemandeId: (id: string | null) => void;
}

const DemandeContext = createContext<DemandeContextType | undefined>(undefined);

export const useDemandeContext = () => {
  const context = useContext(DemandeContext);
  if (!context) {
    throw new Error('useDemandeContext must be used within a DemandeProvider');
  }
  return context;
};

interface DemandeProviderProps {
  children: ReactNode;
  userId: string;
  allowAnyUser?: boolean; // If true, allows editing any demande (for assistants)
}

export const DemandeProvider: React.FC<DemandeProviderProps> = ({ children, userId, allowAnyUser = false }) => {
  const location = useLocation();
  const [demandeId, setDemandeId] = useState<string | null>(null);
  const [demandeData, setDemandeData] = useState<DemandeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Extract demande ID from URL parameters
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const editId = params.get('edit');
    const continueId = params.get('continue');
    const newId = params.get('new');

    const urlDemandeId = editId || continueId || newId;

    console.log('🌐 [DemandeContext] URL changed, extracted demandeId:', urlDemandeId);
    
    if (urlDemandeId && urlDemandeId !== demandeId) {
      setDemandeId(urlDemandeId);
    } else if (!urlDemandeId && demandeId) {
      // Clear demande when navigating away
      console.log('🌐 [DemandeContext] No demande ID in URL, clearing');
      setDemandeId(null);
      setDemandeData(null);
    }
  }, [location.search]);

  // Fetch demande data when demandeId changes
  const fetchDemande = async () => {
    if (!demandeId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('📥 [DemandeContext] Fetching demande:', demandeId);

      const { demande, error: fetchError } = await getDemandeById(demandeId);

      if (fetchError) {
        console.error('❌ [DemandeContext] Error fetching demande:', fetchError);
        setError(fetchError.message || 'Erreur lors du chargement de la demande');
        setDemandeData(null);
        return;
      }

      if (demande) {
        // Verify demande belongs to current user (unless allowAnyUser is true for assistants)
        if (!allowAnyUser && demande.user_id !== userId) {
          console.error('❌ [DemandeContext] Demande does not belong to user');
          setError('Cette demande ne vous appartient pas');
          setDemandeData(null);
          return;
        }

        console.log('✅ [DemandeContext] Demande loaded successfully:', {
          id: demande.id,
          forme_juridique: demande.forme_juridique,
          structure: demande.structure,
          status: demande.status,
          capital_social: demande.capital_social
        });

        setDemandeData(demande as DemandeData);
      } else {
        setError('Demande introuvable');
        setDemandeData(null);
      }
    } catch (err) {
      console.error('❌ [DemandeContext] Exception:', err);
      setError('Une erreur est survenue');
      setDemandeData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDemande();
  }, [demandeId, userId]);

  const refreshDemande = async () => {
    await fetchDemande();
  };

  const value: DemandeContextType = {
    demandeId,
    demandeData,
    loading,
    error,
    refreshDemande,
    setDemandeId
  };

  return (
    <DemandeContext.Provider value={value}>
      {children}
    </DemandeContext.Provider>
  );
};

