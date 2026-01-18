export interface SarlauAssocieData {
    id?: string;
    demande_id: string;
    capital_social: number;
    nom: string;
    prenom: string;
    nationalite: string;
    date_naissance: string;
    lieu_naissance: string;
    type_identite: 'passeport' | 'cin' | 'cartesejour';
    numero_identite: string;
    date_validite: string;
    piece_identite_url?: string;
    adresse_postale: string;
    justificatif_domicile_url?: string;
    created_at?: string;
    updated_at?: string;
    is_gerant?: boolean;
}

export interface SarlauAssocieFormData {
    capitalSocial: string;
    nom: string;
    prenom: string;
    nationalite: string;
    dateNaissance: string;
    lieuNaissance: string;
    typeIdentite: 'passeport' | 'cin' | 'cartesejour';
    numeroIdentite: string;
    dateValidite: string;
    pieceIdentite?: File;
    adressePostale: string;
    justificatifDomicile?: File;
    isGerant?: boolean;
} 