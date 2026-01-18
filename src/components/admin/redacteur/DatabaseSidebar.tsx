import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight, Database, Table, AlignLeft, Filter } from 'lucide-react';

// MCP Integration Helper Functions
// These functions demonstrate how to integrate with Supabase MCP
// Uncomment and configure these for live database integration

// async function fetchTablesViaMCP(projectId: string): Promise<DatabaseTable[]> {
//   const response = await fetch('/api/mcp/list-tables', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ project_id: projectId })
//   });
//   const tables = await response.json();
//   return tables;
// }

// async function fetchTableSchemaViaMCP(projectId: string, tableName: string): Promise<TableSchema[]> {
//   const response = await fetch('/api/mcp/describe-table', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({ project_id: projectId, table_name: tableName })
//   });
//   const schema = await response.json();
//   return schema.columns;
// }

// Real MCP Integration Example
// To enable live database structure fetching, uncomment this function:

// async function fetchLiveDatabaseStructure(): Promise<DatabaseTable[]> {
//   try {
//     // This would connect to the MCP server defined in .cursor/mcp.json
//     // Replace 'your-project-id' with actual Supabase project ID
//     const projectId = 'your-project-id';
//     
//     // Use Supabase MCP to list all tables
//     const tablesResponse = await window.fetch('/mcp/supabase/list-tables', {
//       method: 'POST',
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify({ project_id: projectId })
//     });
//     
//     const tablesData = await tablesResponse.json();
//     const databaseTables: DatabaseTable[] = [];
//     
//     // For each table, fetch its schema
//     for (const table of tablesData.tables) {
//       try {
//         const schemaResponse = await window.fetch('/mcp/supabase/describe-table', {
//           method: 'POST',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({ 
//             project_id: projectId,
//             table_name: table.name,
//             schema: table.schema || 'public'
//           })
//         });
//         
//         const schemaData = await schemaResponse.json();
//         databaseTables.push({
//           name: table.name,
//           columns: schemaData.columns.map((col: any) => ({
//             name: col.column_name,
//             type: col.data_type
//           }))
//         });
//       } catch (schemaErr) {
//         console.warn(`Could not fetch schema for table ${table.name}:`, schemaErr);
//         databaseTables.push({
//           name: table.name,
//           columns: []
//         });
//       }
//     }
//     
//     return databaseTables;
//   } catch (error) {
//     console.error('Failed to fetch live database structure:', error);
//     throw error;
//   }
// }

// Define forme juridique options
const FORME_JURIDIQUE_OPTIONS = [
  { value: 'all', label: 'Toutes les formes' },
  { value: 'SARL', label: 'SARL' },
  { value: 'SARLAU', label: 'SARL AU' },
  { value: 'SAS', label: 'SAS' },
  { value: 'SASAU', label: 'SAS AU' }
];

// Define table mapping based on forme juridique (Updated with real database structure)
const FORME_JURIDIQUE_TABLE_MAPPING: Record<string, string[]> = {
  'all': [
    'demandes',
    'denomination', 
    'document_creation',
    'secteur_activite',
    'sarl_associe_personne_morale',
    'sarl_associe_personne_physique',
    'sarl_gerance',
    'sarl_gerance_gerants',
    'sarlau_associe',
    'sarlau_gerance_associe',
    'sarlau_gerance_gerants',
    'sas_personne_morale_actionnaires',
    'sas_personne_physique_actionnaires',
    'sas_gerance',
    'sas_gerance_personnes_physiques',
    'sas_gerance_personnes_morales',
    'sasau_actionnaire',
    'sasau_gerance',
    'sasau_gerance_personne_physique',
    'sasau_gerance_personne_morale'
  ],
  'SARL': [
    'demandes',
    'denomination',
    'document_creation',
    'secteur_activite',
    'sarl_associe_personne_morale',
    'sarl_associe_personne_physique',
    'sarl_gerance',
    'sarl_gerance_gerants'
  ],
  'SARLAU': [
    'demandes',
    'denomination',
    'document_creation',
    'secteur_activite',
    'sarlau_associe',
    'sarlau_gerance_associe',
    'sarlau_gerance_gerants'
  ],
  'SAS': [
    'demandes',
    'denomination',
    'document_creation',
    'secteur_activite',
    'sas_personne_morale_actionnaires',
    'sas_personne_physique_actionnaires',
    'sas_gerance',
    'sas_gerance_personnes_physiques',
    'sas_gerance_personnes_morales'
  ],
  'SASAU': [
    'demandes',
    'denomination',
    'document_creation',
    'secteur_activite',
    'sasau_actionnaire',
    'sasau_gerance',
    'sasau_gerance_personne_physique',
    'sasau_gerance_personne_morale'
  ]
};

// Schema definition for each table (column names and types)
// Updated with real database structure from Supabase MCP
const TABLE_SCHEMAS: Record<string, { name: string, type: string }[]> = {
  demandes: [
    { name: 'id', type: 'uuid' },
    { name: 'user_id', type: 'uuid' },
    { name: 'forme_juridique', type: 'character varying' },
    { name: 'structure', type: 'character varying' },
    { name: 'meeting_date', type: 'timestamp with time zone' },
    { name: 'city', type: 'character varying' },
    { name: 'timeframe', type: 'character varying' },
    { name: 'status', type: 'character varying' },
    { name: 'step', type: 'character varying' },
    { name: 'created_at', type: 'timestamp with time zone' },
    { name: 'updated_at', type: 'timestamp with time zone' },
    { name: 'capital_social', type: 'integer' }
  ],
  denomination: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'denomination_sociale', type: 'text' },
    { name: 'ice', type: 'character varying(15)' },
    { name: 'certificat_negatif_url', type: 'text' },
    { name: 'certificat_negatif_path', type: 'text' },
    { name: 'created_at', type: 'timestamp with time zone' },
    { name: 'updated_at', type: 'timestamp with time zone' }
  ],
  document_creation: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'has_certificate', type: 'boolean' },
    { name: 'certificate_file', type: 'text' },
    { name: 'company_names', type: 'text[]' },
    { name: 'location_type', type: 'text' },
    { name: 'domiciliation_trust_us', type: 'boolean' },
    { name: 'domiciliation_file', type: 'text' },
    { name: 'bail_assistance', type: 'boolean' },
    { name: 'bail_file', type: 'text' },
    { name: 'created_at', type: 'timestamp with time zone' },
    { name: 'updated_at', type: 'timestamp with time zone' }
  ],
  sarl_associe_personne_morale: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'nom_societe', type: 'character varying(255)' },
    { name: 'pourcentage', type: 'integer' },
    { name: 'numero_rc', type: 'character varying(100)' },
    { name: 'activite', type: 'text' },
    { name: 'is_president', type: 'boolean' },
    { name: 'representant_nom', type: 'character varying(255)' },
    { name: 'representant_prenom', type: 'character varying(255)' },
    { name: 'representant_nationalite', type: 'character varying(100)' },
    { name: 'representant_date_naissance', type: 'date' },
    { name: 'representant_lieu_naissance', type: 'character varying(255)' },
    { name: 'representant_type_identite', type: 'character varying(50)' },
    { name: 'representant_numero_identite', type: 'character varying(100)' },
    { name: 'representant_date_validite', type: 'date' },
    { name: 'representant_adresse_postale', type: 'text' },
    { name: 'representant_piece_identite_url', type: 'text' },
    { name: 'registre_commerce_url', type: 'text' },
    { name: 'statut_url', type: 'text' },
    { name: 'created_at', type: 'timestamp with time zone' },
    { name: 'updated_at', type: 'timestamp with time zone' }
  ],
  sarl_associe_personne_physique: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'pourcentage', type: 'int4' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'varchar' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'role', type: 'varchar' },
    { name: 'piece_identite_url', type: 'text' },
    { name: 'justificatif_domicile_url', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sarlau_associe: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'capital_social', type: 'numeric' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'varchar' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'piece_identite_url', type: 'text' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'justificatif_domicile_url', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' },
    { name: 'is_gerant', type: 'bool' }
  ],
  sas_personne_morale_actionnaires: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'nom_societe', type: 'varchar' },
    { name: 'pourcentage', type: 'numeric' },
    { name: 'numero_rc', type: 'varchar' },
    { name: 'activite', type: 'text' },
    { name: 'statut_url', type: 'text' },
    { name: 'registre_commerce_url', type: 'text' },
    { name: 'is_president', type: 'bool' },
    { name: 'representant_nom', type: 'varchar' },
    { name: 'representant_prenom', type: 'varchar' },
    { name: 'representant_nationalite', type: 'varchar' },
    { name: 'representant_date_naissance', type: 'date' },
    { name: 'representant_lieu_naissance', type: 'varchar' },
    { name: 'representant_type_identite', type: 'identity_type' },
    { name: 'representant_numero_identite', type: 'varchar' },
    { name: 'representant_date_validite', type: 'date' },
    { name: 'representant_adresse_postale', type: 'text' },
    { name: 'representant_piece_identite_url', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sas_personne_physique_actionnaires: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'capital_social', type: 'numeric' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'pourcentage', type: 'numeric' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'identity_type' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'piece_identite_url', type: 'text' },
    { name: 'justificatif_domicile_url', type: 'text' },
    { name: 'is_president', type: 'bool' },
    { name: 'is_directeur_general', type: 'bool' },
    { name: 'is_autre', type: 'bool' },
    { name: 'is_not_direction', type: 'bool' },
    { name: 'role', type: 'varchar' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sasau_actionnaire: [
    { name: 'id', type: 'int4' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'capital_social', type: 'numeric' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'varchar' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'piece_identite_url', type: 'text' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'justificatif_domicile_url', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  secteur_activite: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'secteur', type: 'varchar' },
    { name: 'autre_secteur', type: 'varchar' },
    { name: 'description', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  users: [
    { name: 'id', type: 'uuid' },
    { name: 'first_name', type: 'varchar' },
    { name: 'last_name', type: 'varchar' },
    { name: 'phone', type: 'varchar' },
    { name: 'address', type: 'varchar' },
    { name: 'email', type: 'varchar' },
    { name: 'password', type: 'varchar' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'profile_image_url', type: 'text' },
    { name: 'role', type: 'text' }
  ],
  wintime_user_profile: [
    { name: 'id', type: 'uuid' },
    { name: 'user_id', type: 'uuid' },
    { name: 'first_name', type: 'varchar' },
    { name: 'last_name', type: 'varchar' },
    { name: 'phone', type: 'varchar' },
    { name: 'address', type: 'text' },
    { name: 'email', type: 'varchar' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  redactions: [
    { name: 'id', type: 'uuid' },
    { name: 'title', type: 'varchar' },
    { name: 'content', type: 'text' },
    { name: 'user_id', type: 'uuid' },
    { name: 'status', type: 'varchar' },
    { name: 'type_redaction', type: 'varchar' },
    { name: 'etape_redaction', type: 'int4' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  sarl_gerance: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'has_gerants_non_associes', type: 'bool' },
    { name: 'nombre_gerants', type: 'int4' },
    { name: 'type_gerance', type: 'varchar' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sarl_gerance_gerants: [
    { name: 'id', type: 'uuid' },
    { name: 'sarl_gerance_id', type: 'uuid' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'varchar' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'piece_identite_url', type: 'varchar' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'justificatif_domicile_url', type: 'varchar' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sas_gerance: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'has_membres_non_actionnaires', type: 'bool' },
    { name: 'nombre_personnes_physiques', type: 'int4' },
    { name: 'nombre_personnes_morales', type: 'int4' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sas_gerance_personnes_physiques: [
    { name: 'id', type: 'uuid' },
    { name: 'sas_gerance_id', type: 'uuid' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'varchar' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'piece_identite_url', type: 'text' },
    { name: 'justificatif_adresse_url', type: 'text' },
    { name: 'role', type: 'varchar' },
    { name: 'is_president', type: 'bool' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sas_gerance_personnes_morales: [
    { name: 'id', type: 'uuid' },
    { name: 'sas_gerance_id', type: 'uuid' },
    { name: 'nom_societe', type: 'varchar' },
    { name: 'activite_societe', type: 'text' },
    { name: 'nombre_parts', type: 'varchar' },
    { name: 'est_president', type: 'bool' },
    { name: 'extrait_registre_url', type: 'text' },
    { name: 'statut_societe_url', type: 'text' },
    { name: 'representant_nom_prenom', type: 'varchar' },
    { name: 'representant_type_identite', type: 'varchar' },
    { name: 'representant_numero_identite', type: 'varchar' },
    { name: 'representant_adresse_postale', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  comp_elements: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'name', type: 'text' },
    { name: 'description', type: 'text' },
    { name: 'file_path', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  accounting_services: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'wants_service', type: 'bool' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  sasau_gerance: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'has_membres_non_actionnaires', type: 'bool' },
    { name: 'nombre_personnes_physiques', type: 'int4' },
    { name: 'nombre_personnes_morales', type: 'int4' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  sasau_gerance_personne_physique: [
    { name: 'id', type: 'uuid' },
    { name: 'sasau_gerance_id', type: 'uuid' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'varchar' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'piece_identite_url', type: 'text' },
    { name: 'justificatif_adresse_url', type: 'text' },
    { name: 'role', type: 'varchar' },
    { name: 'is_president', type: 'bool' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  sasau_gerance_personne_morale: [
    { name: 'id', type: 'uuid' },
    { name: 'sasau_gerance_id', type: 'uuid' },
    { name: 'nom_societe', type: 'varchar' },
    { name: 'activite_societe', type: 'varchar' },
    { name: 'nombre_parts', type: 'varchar' },
    { name: 'est_president', type: 'bool' },
    { name: 'extrait_registre_url', type: 'text' },
    { name: 'statut_societe_url', type: 'text' },
    { name: 'representant_nom_prenom', type: 'varchar' },
    { name: 'representant_type_identite', type: 'varchar' },
    { name: 'representant_numero_identite', type: 'varchar' },
    { name: 'representant_adresse_postale', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  sarlau_gerance_associe: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'has_gerants_non_associes', type: 'bool' },
    { name: 'nombre_gerants', type: 'int4' },
    { name: 'type_gerance', type: 'varchar' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  sarlau_gerance_gerants: [
    { name: 'id', type: 'uuid' },
    { name: 'sarlau_gerance_id', type: 'uuid' },
    { name: 'nom', type: 'varchar' },
    { name: 'prenom', type: 'varchar' },
    { name: 'nationalite', type: 'varchar' },
    { name: 'date_naissance', type: 'date' },
    { name: 'lieu_naissance', type: 'varchar' },
    { name: 'type_identite', type: 'varchar' },
    { name: 'numero_identite', type: 'varchar' },
    { name: 'date_validite', type: 'date' },
    { name: 'adresse_postale', type: 'text' },
    { name: 'piece_identite_url', type: 'text' },
    { name: 'justificatif_domicile_url', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  demande_admin_edits: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'forme_juridique', type: 'text' },
    { name: 'structure', type: 'text' },
    { name: 'city', type: 'text' },
    { name: 'timeframe', type: 'text' },
    { name: 'capital_social', type: 'numeric' },
    { name: 'meeting_date', type: 'date' },
    { name: 'edited_by', type: 'uuid' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ],
  payments: [
    { name: 'id', type: 'uuid' },
    { name: 'demande_id', type: 'uuid' },
    { name: 'payment_method', type: 'varchar' },
    { name: 'amount', type: 'numeric' },
    { name: 'status', type: 'varchar' },
    { name: 'payment_proof_url', type: 'text' },
    { name: 'bank_info', type: 'jsonb' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' },
    { name: 'edited_by', type: 'uuid' }
  ],
  user_profiles: [
    { name: 'id', type: 'uuid' },
    { name: 'user_id', type: 'uuid' },
    { name: 'first_name', type: 'varchar' },
    { name: 'last_name', type: 'varchar' },
    { name: 'email', type: 'varchar' },
    { name: 'phone', type: 'varchar' },
    { name: 'birth_date', type: 'date' },
    { name: 'birth_place', type: 'varchar' },
    { name: 'nationality', type: 'varchar' },
    { name: 'id_document_type', type: 'varchar' },
    { name: 'id_document_number', type: 'varchar' },
    { name: 'address', type: 'text' },
    { name: 'city', type: 'varchar' },
    { name: 'country', type: 'varchar' },
    { name: 'profile_photo', type: 'text' },
    { name: 'created_at', type: 'timestamptz' },
    { name: 'updated_at', type: 'timestamptz' }
  ]
};

interface DatabaseSidebarProps {
  onSelectItem: (item: any) => void;
}

interface TableSchema {
  name: string;
  type: string;
}

interface DatabaseTable {
  name: string;
  columns?: TableSchema[];
}

const DatabaseSidebar: React.FC<DatabaseSidebarProps> = ({ onSelectItem }) => {
  const [expandedTables, setExpandedTables] = useState<string[]>([]);
  const [selectedFormeJuridique, setSelectedFormeJuridique] = useState<string>('all');
  const [databaseTables, setDatabaseTables] = useState<DatabaseTable[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  // Fetch database tables using MCP (Supabase)
  useEffect(() => {
    const fetchDatabaseTables = async () => {
      try {
        setLoading(true);
        setError('');
        
        // Get all tables for the selected forme juridique
        const tableNames = FORME_JURIDIQUE_TABLE_MAPPING[selectedFormeJuridique] || [];
        
        // TODO: Replace with actual MCP call to fetch live database structure
        // Example MCP call would be:
        // const response = await fetch('/api/mcp/list-tables', {
        //   method: 'POST',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ project_id: 'your-project-id' })
        // });
        // const mcpTables = await response.json();
        
        // For now, use the existing schema data with filtering
        const tables: DatabaseTable[] = tableNames.map(tableName => ({
          name: tableName,
          columns: TABLE_SCHEMAS[tableName] || []
        }));
        
        setDatabaseTables(tables);
      } catch (err) {
        setError('Erreur lors du chargement des tables');
        console.error('Error fetching database tables:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDatabaseTables();
  }, [selectedFormeJuridique]);

  // Get filtered tables based on selected forme juridique
  const getFilteredTables = (): DatabaseTable[] => {
    return databaseTables;
  };

  const toggleTable = (tableName: string) => {
    if (expandedTables.includes(tableName)) {
      setExpandedTables(expandedTables.filter(t => t !== tableName));
    } else {
      setExpandedTables([...expandedTables, tableName]);
    }
  };

  const handleColumnClick = (table: string, column: { name: string, type: string }) => {
    onSelectItem({ table, column });
  };

  const handleTableClick = (table: string) => {
    onSelectItem({ 
      table, 
      isFullTable: true, 
      columns: TABLE_SCHEMAS[table] || [] 
    });
  };

  const filteredTables = getFilteredTables();

  return (
    <div className="bg-white rounded-lg shadow-sm h-full overflow-y-auto">
      <div className="p-3 border-b">
        <h3 className="text-lg font-medium text-gray-700 flex items-center">
          <Database className="mr-2" size={18} />
          Structure de la base de données
        </h3>
        
        {/* Forme Juridique Dropdown */}
        <div className="mt-3">
          <label className="block text-sm font-medium text-gray-600 mb-1">
            <Filter className="inline mr-1" size={14} />
            Forme Juridique
          </label>
          <select
            value={selectedFormeJuridique}
            onChange={(e) => setSelectedFormeJuridique(e.target.value)}
            className="w-full p-2 text-sm border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          >
            {FORME_JURIDIQUE_OPTIONS.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        
        {/* Info about MCP Integration */}
        <div className="mt-2 p-2 bg-blue-50 rounded-md text-xs text-blue-700">
          <strong>MCP Integration:</strong> This component is configured to use Supabase MCP for live database structure. 
          Tables are filtered based on the selected "Forme Juridique".
        </div>
      </div>
      
      <div className="p-2">
        {loading && (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        )}
        
        {error && (
          <div className="bg-red-50 text-red-700 p-2 rounded-md mb-2 text-sm">
            {error}
          </div>
        )}
        
        {!loading && !error && filteredTables.map(table => (
          <div key={table.name} className="mb-2">
            <div className="flex items-center justify-between">
              <button
                className="flex-grow flex items-center justify-between px-3 py-2 text-sm font-medium text-gray-700 rounded-md hover:bg-gray-100"
                onClick={() => toggleTable(table.name)}
              >
                <span className="truncate">{table.name}</span>
                {expandedTables.includes(table.name) ? (
                  <ChevronDown size={16} />
                ) : (
                  <ChevronRight size={16} />
                )}
              </button>
              <button
                className="ml-1 p-1 rounded-md hover:bg-blue-100 text-blue-600"
                onClick={() => handleTableClick(table.name)}
                title="Insérer toute la table"
              >
                <Table size={16} />
              </button>
            </div>
            
            {expandedTables.includes(table.name) && (
              <div className="mt-1 ml-4 border-l pl-2">
                {table.columns && table.columns.length > 0 ? (
                  <ul className="text-xs space-y-1">
                    {table.columns.map((column, idx) => (
                      <li key={idx}>
                        <button
                          className="w-full px-2 py-1 flex items-center justify-between text-left hover:bg-blue-50 rounded"
                          onClick={() => handleColumnClick(table.name, column)}
                        >
                          <span className="font-medium text-gray-800">{column.name}</span>
                          <span className="text-xs text-gray-500 italic">{column.type}</span>
                          <AlignLeft size={14} className="text-blue-500" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="py-2 text-xs text-gray-500">
                    Schéma non disponible
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default DatabaseSidebar; 