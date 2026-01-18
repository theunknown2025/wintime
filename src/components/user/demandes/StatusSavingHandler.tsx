import { supabase } from '../../../utils/supabaseClient';

export interface StepProgress {
  step_name: string;
  is_completed: boolean;
}

export interface DemandeProgress {
  demande_id: string;
  steps: StepProgress[];
  total_steps: number;
  completed_steps: number;
  percentage: number;
}

export class StatusSavingHandler {
  private static readonly STEP_NAMES = [
    'presentation',           // 🔍 Présentation
    'forme_juridique',        // 🏛 Forme juridique  
    'information_creation',   // 📍 Informations sur la création
    'secteur_activite',       // 🎯 Secteur d'Activité
    'document_creation',      // 📄 Documents nécessaires
    'actionnaires',           // 👥 Actionnaires / Associés
    'gerance',                // 👤 Gérance
    'elements_complementaires', // 📝 Éléments complémentaires
    'paiement',               // 💳 Paiement
    'recapitulatif'           // ✅ Récapitulatif
  ];

  /**
   * Update progress for a specific step
   */
  static async updateStepProgress(
    demandeId: string,
    stepName: string,
    isCompleted: boolean = true
  ): Promise<boolean> {
    try {
      const updateData: any = {};
      updateData[stepName] = isCompleted;

      const { error } = await supabase
        .from('demande_progress')
        .upsert({
          demande_id: demandeId,
          ...updateData
        }, {
          onConflict: 'demande_id'
        });

      if (error) {
        console.error('Error updating step progress:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in updateStepProgress:', error);
      return false;
    }
  }

  /**
   * Get progress for a specific demande
   */
  static async getDemandeProgress(demandeId: string): Promise<DemandeProgress | null> {
    try {
      const { data, error } = await supabase
        .from('demande_progress')
        .select('*')
        .eq('demande_id', demandeId)
        .single();

      if (error) {
        // If no progress entry exists, try to initialize it
        if (error.code === 'PGRST116') {
          console.log('No progress entry found for demande, initializing...');
          const initialized = await this.initializeProgress(demandeId);
          if (initialized) {
            // Try to fetch again after initialization
            const { data: newData, error: newError } = await supabase
              .from('demande_progress')
              .select('*')
              .eq('demande_id', demandeId)
              .single();

            if (newError || !newData) {
              console.error('Error fetching progress after initialization:', newError);
              return null;
            }

            // Convert column-based data to step array
            const steps: StepProgress[] = this.STEP_NAMES.map(stepName => ({
              step_name: stepName,
              is_completed: newData[stepName] || false
            }));

            // Manually calculate completed steps and percentage as fallback
            const completedCount = steps.filter(step => step.is_completed).length;
            const totalSteps = 10; // Updated to match actual 10-step progress bar
            const calculatedPercentage = Math.round((completedCount / totalSteps) * 100);

            return {
              demande_id: demandeId,
              steps,
              total_steps: totalSteps,
              completed_steps: completedCount,
              percentage: calculatedPercentage
            };
          }
        }
        
        console.error('Error fetching demande progress:', error);
        return null;
      }

      if (!data) {
        return null;
      }

      // Convert column-based data to step array
      const steps: StepProgress[] = this.STEP_NAMES.map(stepName => ({
        step_name: stepName,
        is_completed: data[stepName] || false
      }));

      // Manually calculate completed steps and percentage as fallback
      const completedCount = steps.filter(step => step.is_completed).length;
      const totalSteps = 10; // Updated to match actual 10-step progress bar
      const calculatedPercentage = Math.round((completedCount / totalSteps) * 100);

      const result = {
        demande_id: demandeId,
        steps,
        total_steps: totalSteps,
        completed_steps: completedCount,
        percentage: calculatedPercentage
      };

      return result;
    } catch (error) {
      console.error('Error in getDemandeProgress:', error);
      return null;
    }
  }

  /**
   * Initialize progress tracking for a new demande
   */
  static async initializeProgress(demandeId: string): Promise<boolean> {
    try {
      // First, get the current demande data to determine what steps are completed
      const { data: demande, error: demandeError } = await supabase
        .from('demandes')
        .select('step, forme_juridique, status, city, timeframe, structure, payment_status')
        .eq('id', demandeId)
        .single();

      if (demandeError) {
        console.error('Error fetching demande data:', demandeError);
        return false;
      }

      // Determine which steps are completed based on actual demande data
      const progressData: any = {
        demande_id: demandeId,
        presentation: false,
        forme_juridique: false,
        information_creation: false,
        secteur_activite: false,
        document_creation: false,
        actionnaires: false,
        gerance: false,
        elements_complementaires: false,
        paiement: false,
        recapitulatif: false
      };

      // Step 1: Presentation - Always completed if demande exists
      progressData.presentation = true;

      // Step 2: Forme juridique - Completed if forme_juridique is set
      if (demande.forme_juridique && demande.forme_juridique.trim() !== '') {
        progressData.forme_juridique = true;
      }

      // Step 3: Information creation - Completed if city is set
      // Note: timeframe is not saved in StepTwo, so we only check for city
      if (demande.city && demande.city.trim() !== '') {
        progressData.information_creation = true;
      }

      // For other steps, check if they exist in related tables
      // Step 4: Secteur activite - Check if secteur_activite table has data
      try {
        const { data: secteurData } = await supabase
          .from('secteur_activite')
          .select('id')
          .eq('demande_id', demandeId)
          .limit(1);
        
        if (secteurData && secteurData.length > 0) {
          progressData.secteur_activite = true;
        }
      } catch (error) {
        console.warn('Error checking secteur_activite:', error);
      }

      // Step 5: Document creation - Check if document_creation table has data
      try {
        const { data: docData } = await supabase
          .from('document_creation')
          .select('id')
          .eq('demande_id', demandeId)
          .limit(1);
        
        if (docData && docData.length > 0) {
          progressData.document_creation = true;
        }
      } catch (error) {
        console.warn('Error checking document_creation:', error);
      }

      // Step 6: Actionnaires - Check based on forme_juridique and structure
      if (demande.forme_juridique && demande.structure) {
        try {
          const formeJuridique = demande.forme_juridique.toLowerCase();
          const structure = demande.structure.toLowerCase();
          
          if (formeJuridique === 'sarl' && structure === 'plusieurs') {
            // Check SARL multiple associés tables
            const { data: sarlPhysique } = await supabase
              .from('sarl_associe_personne_physique')
              .select('id')
              .eq('demande_id', demandeId)
              .limit(1);
            const { data: sarlMorale } = await supabase
              .from('sarl_associe_personne_morale')
              .select('id')
              .eq('demande_id', demandeId)
              .limit(1);
            progressData.actionnaires = !!(sarlPhysique?.length || sarlMorale?.length);
          } else if (formeJuridique === 'sarl' && structure === 'seul') {
            // Check SARLAU table
            const { data: sarlauData } = await supabase
              .from('sarlau_associes')
              .select('id')
              .eq('demande_id', demandeId)
              .limit(1);
            progressData.actionnaires = !!(sarlauData?.length);
          } else if (formeJuridique === 'sas' && structure === 'plusieurs') {
            // Check SAS multiple actionnaires tables
            const { data: sasPhysique } = await supabase
              .from('sas_personne_physique_actionnaires')
              .select('id')
              .eq('demande_id', demandeId)
              .limit(1);
            const { data: sasMorale } = await supabase
              .from('sas_personne_morale_actionnaires')
              .select('id')
              .eq('demande_id', demandeId)
              .limit(1);
            progressData.actionnaires = !!(sasPhysique?.length || sasMorale?.length);
          } else if (formeJuridique === 'sas' && structure === 'seul') {
            // Check SASAU table
            const { data: sasauData } = await supabase
              .from('sasau_actionnaire')
              .select('id')
              .eq('demande_id', demandeId)
              .limit(1);
            progressData.actionnaires = !!(sasauData?.length);
          }
        } catch (error) {
          console.warn('Error checking actionnaires:', error);
          progressData.actionnaires = false;
        }
      }

      // Step 7: Gerance - Check based on forme_juridique
      if (demande.forme_juridique) {
        try {
          const formeJuridique = demande.forme_juridique.toLowerCase();
          const structure = demande.structure?.toLowerCase();
          
          if (formeJuridique === 'sarl') {
            if (structure === 'seul') {
              // Check SARLAU gerance table
              const { data: sarlauGerance } = await supabase
                .from('sarlau_gerance_associe')
                .select('id')
                .eq('demande_id', demandeId)
                .limit(1);
              progressData.gerance = !!(sarlauGerance?.length);
            } else {
              // Check SARL gerance table
              const { data: sarlGerance } = await supabase
                .from('sarl_gerance')
                .select('id')
                .eq('demande_id', demandeId)
                .limit(1);
              progressData.gerance = !!(sarlGerance?.length);
            }
          } else if (formeJuridique === 'sas') {
            if (structure === 'seul') {
              // Check SASAU gerance table
              const { data: sasauGerance } = await supabase
                .from('sasau_gerance')
                .select('id')
                .eq('demande_id', demandeId)
                .limit(1);
              progressData.gerance = !!(sasauGerance?.length);
            } else {
              // Check SAS gerance table
              const { data: sasGerance } = await supabase
                .from('sas_gerance')
                .select('id')
                .eq('demande_id', demandeId)
                .limit(1);
              progressData.gerance = !!(sasGerance?.length);
            }
          }
        } catch (error) {
          console.warn('Error checking gerance:', error);
          progressData.gerance = false;
        }
      }

      // Step 8: Elements complementaires - Check if comp_elements table has data OR accounting_services exists
      try {
        // Check comp_elements table
        const { data: compData } = await supabase
          .from('comp_elements')
          .select('id')
          .eq('demande_id', demandeId)
          .limit(1);
        
        // Check accounting_services table (this is also saved in Step 7)
        const { data: accountingData } = await supabase
          .from('accounting_services')
          .select('id')
          .eq('demande_id', demandeId)
          .limit(1);
        
        // Step is completed if either comp_elements OR accounting_services has data
        if ((compData && compData.length > 0) || (accountingData && accountingData.length > 0)) {
          progressData.elements_complementaires = true;
        }
      } catch (error) {
        console.warn('Error checking elements_complementaires:', error);
      }

      // Step 9: Paiement - Check payment status
      if (demande.payment_status === 'completed' || demande.payment_status === 'proof_uploaded') {
        progressData.paiement = true;
      }

      // Step 10: Recapitulatif - Check if status is submitted or beyond
      if (demande.status === 'submitted' || demande.status === 'approved' || 
          demande.status === 'completed' || demande.status === 'in_progress') {
        progressData.recapitulatif = true;
      }

      const { error } = await supabase
        .from('demande_progress')
        .upsert(progressData, {
          onConflict: 'demande_id'
        });

      if (error) {
        console.error('Error initializing progress:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in initializeProgress:', error);
      return false;
    }
  }

  /**
   * Mark multiple steps as completed
   */
  static async markStepsCompleted(
    demandeId: string,
    stepNames: string[]
  ): Promise<boolean> {
    try {
      const updateData: any = {};
      stepNames.forEach(stepName => {
        updateData[stepName] = true;
      });

      const { error } = await supabase
        .from('demande_progress')
        .upsert({
          demande_id: demandeId,
          ...updateData
        }, {
          onConflict: 'demande_id'
        });

      if (error) {
        console.error('Error marking steps completed:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in markStepsCompleted:', error);
      return false;
    }
  }

  /**
   * Reset progress for a demande (mark all steps as incomplete)
   */
  static async resetProgress(demandeId: string): Promise<boolean> {
    try {
      const resetData: any = {
        presentation: false,
        forme_juridique: false,
        information_creation: false,
        secteur_activite: false,
        document_creation: false,
        actionnaires: false,
        gerance: false,
        elements_complementaires: false,
        paiement: false,
        recapitulatif: false
      };

      const { error } = await supabase
        .from('demande_progress')
        .update(resetData)
        .eq('demande_id', demandeId);

      if (error) {
        console.error('Error resetting progress:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in resetProgress:', error);
      return false;
    }
  }

  /**
   * Get all step names
   */
  static getStepNames(): string[] {
    return [...this.STEP_NAMES];
  }

  /**
   * Calculate progress percentage
   */
  static calculatePercentage(completedSteps: number, totalSteps: number): number {
    return Math.round((completedSteps / totalSteps) * 100);
  }

  /**
   * Refresh progress for a demande by re-initializing it
   * This is useful when progress might be outdated
   */
  static async refreshProgress(demandeId: string): Promise<boolean> {
    try {
      // Delete existing progress entry
      await supabase
        .from('demande_progress')
        .delete()
        .eq('demande_id', demandeId);

      // Re-initialize progress
      return await this.initializeProgress(demandeId);
    } catch (error) {
      console.error('Error refreshing progress:', error);
      return false;
    }
  }
}

export default StatusSavingHandler; 