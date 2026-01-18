// Validation utility for nouvelle demande forms

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  missingFields: string[];
}

interface PersonnePhysique {
  nom: string;
  prenom: string;
  pourcentage: number;
  nationalite: string;
  date_naissance: string;
  lieu_naissance: string;
  type_identite: string;
  numero_identite: string;
  date_validite: string;
  adresse_postale: string;
  piece_identite_file?: File;
  justificatif_domicile_file?: File;
  role?: string;
}

interface PersonneMorale {
  nom_societe: string;
  pourcentage: number;
  numero_rc: string;
  activite: string;
  representant_nom: string;
  representant_prenom: string;
  representant_nationalite: string;
  representant_date_naissance: string;
  representant_lieu_naissance: string;
  representant_type_identite: string;
  representant_numero_identite: string;
  representant_date_validite: string;
  representant_adresse_postale: string;
  piece_identite_file?: File;
  registre_commerce_file?: File;
  statut_file?: File;
  is_president?: boolean;
}

interface SasStepFiveData {
  capitalSocial: number;
  personnesPhysiques: PersonnePhysique[];
  personnesMorales: PersonneMorale[];
}

interface SasauActionnaireFormData {
  capitalSocial: string;
  nom: string;
  prenom: string;
  nationalite: string;
  dateNaissance: string;
  lieuNaissance: string;
  typeIdentite: string;
  numeroIdentite: string;
  dateValidite: string;
  adressePostale: string;
  pieceIdentite?: File;
  justificatifDomicile?: File;
}

interface SarlauAssocieFormData {
  capitalSocial: string;
  nom: string;
  prenom: string;
  nationalite: string;
  dateNaissance: string;
  lieuNaissance: string;
  typeIdentite: string;
  numeroIdentite: string;
  dateValidite: string;
  adressePostale: string;
  isGerant: boolean;
  pieceIdentite?: File;
  justificatifDomicile?: File;
}

interface StepOneFormData {
  formeJuridique: string;
  structure: string;
  meetingDate?: Date;
}

interface StepTwoFormData {
  nom_societe: string;
  secteur_activite: string;
}

interface StepThreeFormData {
  adresse_postale: string;
  ville: string;
  province: string;
  code_postal: string;
  pays: string;
  telephone: string;
  email: string;
  site_web?: string;
}

// Validation for StepOne
export function validateStepOne(data: StepOneFormData): ValidationResult {
  const errors: string[] = [];
  const missingFields: string[] = [];

  if (!data.formeJuridique) {
    errors.push('Veuillez sélectionner une forme juridique');
    missingFields.push('formeJuridique');
  }

  // For standard options (SAS, SARL), structure is required
  if ((data.formeJuridique === 'sas' || data.formeJuridique === 'sarl') && !data.structure) {
    errors.push('Veuillez sélectionner si vous créez votre société seul ou à plusieurs');
    missingFields.push('structure');
  }

  // For special options, meeting date might be required (but handled separately)
  if (['sa', 'sci', 'succursale'].includes(data.formeJuridique) && !data.meetingDate) {
    errors.push('Veuillez programmer un rendez-vous pour cette forme juridique');
    missingFields.push('meetingDate');
  }

  return {
    isValid: errors.length === 0,
    errors,
    missingFields
  };
}

// Validation for StepTwo
export function validateStepTwo(data: StepTwoFormData): ValidationResult {
  const errors: string[] = [];
  const missingFields: string[] = [];

  if (!data.nom_societe?.trim()) {
    errors.push('Le nom de la société est requis');
    missingFields.push('nom_societe');
  } else if (data.nom_societe.trim().length < 2) {
    errors.push('Le nom de la société doit contenir au moins 2 caractères');
  }

  if (!data.secteur_activite?.trim()) {
    errors.push('Le secteur d\'activité est requis');
    missingFields.push('secteur_activite');
  }

  return {
    isValid: errors.length === 0,
    errors,
    missingFields
  };
}

// Validation for StepThree
export function validateStepThree(data: StepThreeFormData): ValidationResult {
  const errors: string[] = [];
  const missingFields: string[] = [];

  if (!data.adresse_postale?.trim()) {
    errors.push('L\'adresse postale est requise');
    missingFields.push('adresse_postale');
  }

  if (!data.ville?.trim()) {
    errors.push('La ville est requise');
    missingFields.push('ville');
  }

  if (!data.province?.trim()) {
    errors.push('La province est requise');
    missingFields.push('province');
  }

  if (!data.code_postal?.trim()) {
    errors.push('Le code postal est requis');
    missingFields.push('code_postal');
  }

  if (!data.pays?.trim()) {
    errors.push('Le pays est requis');
    missingFields.push('pays');
  }

  if (!data.telephone?.trim()) {
    errors.push('Le numéro de téléphone est requis');
    missingFields.push('telephone');
  } else if (!/^[\d\s\-\+\(\)]+$/.test(data.telephone)) {
    errors.push('Le numéro de téléphone n\'est pas valide');
  }

  if (!data.email?.trim()) {
    errors.push('L\'adresse email est requise');
    missingFields.push('email');
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.push('L\'adresse email n\'est pas valide');
  }

  if (data.site_web && data.site_web.trim()) {
    if (!/^https?:\/\/.+/.test(data.site_web)) {
      errors.push('Le site web doit commencer par http:// ou https://');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    missingFields
  };
}

// Validation for SAS Step Five
export function validateSasStepFive(data: SasStepFiveData): ValidationResult {
  const errors: string[] = [];
  const missingFields: string[] = [];

  // Capital social validation
  if (!data.capitalSocial || data.capitalSocial <= 0) {
    errors.push('Le capital social doit être supérieur à 0');
    missingFields.push('capitalSocial');
  }

  // At least one person required
  if (data.personnesPhysiques.length === 0 && data.personnesMorales.length === 0) {
    errors.push('Au moins une personne physique ou morale est requise');
    missingFields.push('associes');
  }

  // Validate each personne physique
  data.personnesPhysiques.forEach((personne, index) => {
    const prefix = `Personne physique ${index + 1}`;
    
    if (!personne.nom?.trim()) {
      errors.push(`${prefix}: Le nom est requis`);
      missingFields.push(`personnesPhysiques[${index}].nom`);
    }
    
    if (!personne.prenom?.trim()) {
      errors.push(`${prefix}: Le prénom est requis`);
      missingFields.push(`personnesPhysiques[${index}].prenom`);
    }
    
    if (!personne.pourcentage || personne.pourcentage <= 0) {
      errors.push(`${prefix}: Le pourcentage doit être supérieur à 0`);
      missingFields.push(`personnesPhysiques[${index}].pourcentage`);
    }
    
    if (!personne.nationalite?.trim()) {
      errors.push(`${prefix}: La nationalité est requise`);
      missingFields.push(`personnesPhysiques[${index}].nationalite`);
    }
    
    if (!personne.date_naissance) {
      errors.push(`${prefix}: La date de naissance est requise`);
      missingFields.push(`personnesPhysiques[${index}].date_naissance`);
    }
    
    if (!personne.lieu_naissance?.trim()) {
      errors.push(`${prefix}: Le lieu de naissance est requis`);
      missingFields.push(`personnesPhysiques[${index}].lieu_naissance`);
    }
    
    if (!personne.type_identite) {
      errors.push(`${prefix}: Le type de pièce d'identité est requis`);
      missingFields.push(`personnesPhysiques[${index}].type_identite`);
    }
    
    if (!personne.numero_identite?.trim()) {
      errors.push(`${prefix}: Le numéro de pièce d'identité est requis`);
      missingFields.push(`personnesPhysiques[${index}].numero_identite`);
    }
    
    if (!personne.date_validite) {
      errors.push(`${prefix}: La date de validité est requise`);
      missingFields.push(`personnesPhysiques[${index}].date_validite`);
    }
    
    if (!personne.adresse_postale?.trim()) {
      errors.push(`${prefix}: L'adresse postale est requise`);
      missingFields.push(`personnesPhysiques[${index}].adresse_postale`);
    }
  });

  // Validate each personne morale
  data.personnesMorales.forEach((personne, index) => {
    const prefix = `Personne morale ${index + 1}`;
    
    if (!personne.nom_societe?.trim()) {
      errors.push(`${prefix}: Le nom de la société est requis`);
      missingFields.push(`personnesMorales[${index}].nom_societe`);
    }
    
    if (!personne.pourcentage || personne.pourcentage <= 0) {
      errors.push(`${prefix}: Le pourcentage doit être supérieur à 0`);
      missingFields.push(`personnesMorales[${index}].pourcentage`);
    }
    
    if (!personne.numero_rc?.trim()) {
      errors.push(`${prefix}: Le numéro RC est requis`);
      missingFields.push(`personnesMorales[${index}].numero_rc`);
    }
    
    if (!personne.activite?.trim()) {
      errors.push(`${prefix}: L'activité est requise`);
      missingFields.push(`personnesMorales[${index}].activite`);
    }

    // Validate representant
    if (!personne.representant_nom?.trim()) {
      errors.push(`${prefix}: Le nom du représentant est requis`);
      missingFields.push(`personnesMorales[${index}].representant_nom`);
    }
    
    if (!personne.representant_prenom?.trim()) {
      errors.push(`${prefix}: Le prénom du représentant est requis`);
      missingFields.push(`personnesMorales[${index}].representant_prenom`);
    }
    
    if (!personne.representant_nationalite?.trim()) {
      errors.push(`${prefix}: La nationalité du représentant est requise`);
      missingFields.push(`personnesMorales[${index}].representant_nationalite`);
    }
    
    if (!personne.representant_date_naissance) {
      errors.push(`${prefix}: La date de naissance du représentant est requise`);
      missingFields.push(`personnesMorales[${index}].representant_date_naissance`);
    }
    
    if (!personne.representant_lieu_naissance?.trim()) {
      errors.push(`${prefix}: Le lieu de naissance du représentant est requis`);
      missingFields.push(`personnesMorales[${index}].representant_lieu_naissance`);
    }
    
    if (!personne.representant_type_identite) {
      errors.push(`${prefix}: Le type de pièce d'identité du représentant est requis`);
      missingFields.push(`personnesMorales[${index}].representant_type_identite`);
    }
    
    if (!personne.representant_numero_identite?.trim()) {
      errors.push(`${prefix}: Le numéro de pièce d'identité du représentant est requis`);
      missingFields.push(`personnesMorales[${index}].representant_numero_identite`);
    }
    
    if (!personne.representant_date_validite) {
      errors.push(`${prefix}: La date de validité du représentant est requise`);
      missingFields.push(`personnesMorales[${index}].representant_date_validite`);
    }
    
    if (!personne.representant_adresse_postale?.trim()) {
      errors.push(`${prefix}: L'adresse postale du représentant est requise`);
      missingFields.push(`personnesMorales[${index}].representant_adresse_postale`);
    }
  });

  // Validate total percentage
  const totalPercentage = [
    ...data.personnesPhysiques,
    ...data.personnesMorales
  ].reduce((sum, personne) => sum + (personne.pourcentage || 0), 0);

  if (Math.abs(totalPercentage - 100) > 0.01) {
    errors.push(`Le total des pourcentages doit être égal à 100% (actuellement: ${totalPercentage.toFixed(2)}%)`);
  }

  // At least one president required
  const hasPresident = data.personnesPhysiques.some(p => p.role === 'president') ||
                      data.personnesMorales.some(p => p.is_president);
  
  if (!hasPresident) {
    errors.push('Au moins un président doit être désigné');
  }

  return {
    isValid: errors.length === 0,
    errors,
    missingFields
  };
}

// Validation for SASAU Step Five
export function validateSasauStepFive(data: SasauActionnaireFormData, fillCapitalLater?: boolean): ValidationResult {
  const errors: string[] = [];
  const missingFields: string[] = [];

  // Capital social is only required if fillCapitalLater is false
  if (!fillCapitalLater) {
    if (!data.capitalSocial?.trim() || Number(data.capitalSocial.replace(/\s/g, '')) <= 0) {
      errors.push('Le capital social est requis et doit être supérieur à 0');
      missingFields.push('capitalSocial');
    }
  }

  if (!data.nom?.trim()) {
    errors.push('Le nom est requis');
    missingFields.push('nom');
  }

  if (!data.prenom?.trim()) {
    errors.push('Le prénom est requis');
    missingFields.push('prenom');
  }

  if (!data.nationalite?.trim()) {
    errors.push('La nationalité est requise');
    missingFields.push('nationalite');
  }

  if (!data.dateNaissance) {
    errors.push('La date de naissance est requise');
    missingFields.push('dateNaissance');
  }

  if (!data.lieuNaissance?.trim()) {
    errors.push('Le lieu de naissance est requis');
    missingFields.push('lieuNaissance');
  }

  if (!data.typeIdentite) {
    errors.push('Le type de pièce d\'identité est requis');
    missingFields.push('typeIdentite');
  }

  if (!data.numeroIdentite?.trim()) {
    errors.push('Le numéro de pièce d\'identité est requis');
    missingFields.push('numeroIdentite');
  }

  if (!data.dateValidite) {
    errors.push('La date de validité est requise');
    missingFields.push('dateValidite');
  }

  if (!data.adressePostale?.trim()) {
    errors.push('L\'adresse postale est requise');
    missingFields.push('adressePostale');
  }

  return {
    isValid: errors.length === 0,
    errors,
    missingFields
  };
}

// Validation for SARLAU Step Five
export function validateSarlauStepFive(data: SarlauAssocieFormData): ValidationResult {
  const errors: string[] = [];
  const missingFields: string[] = [];

  if (!data.capitalSocial?.trim() || Number(data.capitalSocial) <= 0) {
    errors.push('Le capital social est requis et doit être supérieur à 0');
    missingFields.push('capitalSocial');
  }

  if (!data.nom?.trim()) {
    errors.push('Le nom est requis');
    missingFields.push('nom');
  }

  if (!data.prenom?.trim()) {
    errors.push('Le prénom est requis');
    missingFields.push('prenom');
  }

  if (!data.nationalite?.trim()) {
    errors.push('La nationalité est requise');
    missingFields.push('nationalite');
  }

  if (!data.dateNaissance) {
    errors.push('La date de naissance est requise');
    missingFields.push('dateNaissance');
  }

  if (!data.lieuNaissance?.trim()) {
    errors.push('Le lieu de naissance est requis');
    missingFields.push('lieuNaissance');
  }

  if (!data.typeIdentite) {
    errors.push('Le type de pièce d\'identité est requis');
    missingFields.push('typeIdentite');
  }

  if (!data.numeroIdentite?.trim()) {
    errors.push('Le numéro de pièce d\'identité est requis');
    missingFields.push('numeroIdentite');
  }

  if (!data.dateValidite) {
    errors.push('La date de validité est requise');
    missingFields.push('dateValidite');
  }

  if (!data.adressePostale?.trim()) {
    errors.push('L\'adresse postale est requise');
    missingFields.push('adressePostale');
  }

  return {
    isValid: errors.length === 0,
    errors,
    missingFields
  };
}

// Helper function to format validation errors for display
export function formatValidationErrors(validationResult: ValidationResult): string {
  if (validationResult.isValid) {
    return '';
  }

  let message = 'Veuillez corriger les erreurs suivantes :\n';
  validationResult.errors.forEach((error, index) => {
    message += `• ${error}\n`;
  });

  return message.trim();
} 