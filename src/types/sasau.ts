export interface SasauActionnaireFormData {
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

export interface SasauActionnaireData {
    demande_id: string;
    capital_social: number;
    nom: string;
    prenom: string;
    nationalite: string;
    date_naissance: string;
    lieu_naissance: string;
    type_identite: string;
    numero_identite: string;
    date_validite: string;
    piece_identite_url?: string;
    adresse_postale: string;
    justificatif_domicile_url?: string;
} 