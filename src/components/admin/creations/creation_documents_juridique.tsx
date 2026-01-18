import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../../ui/button';
import { supabase } from '../../../utils/supabaseClient';
import emailjs from '@emailjs/browser';
import DOMPurify from 'isomorphic-dompurify';
import { saveAs } from 'file-saver';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';

import { Editor } from '@tinymce/tinymce-react';
import type { Editor as TinyMCEEditor } from 'tinymce';
import html2pdf from 'html2pdf.js';
import pvSasauTemplate from './templates/vertopal.com_statuts_1755857677820_Mod_le_Assembl_e_constitutive_SASAU.json';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../ui/dialog';

// Configure EmailJS constants
const EMAILJS_SERVICE_ID = 'service_8816ad7';
const EMAILJS_TEMPLATE_ID = 'template_7t0cj9x';
const EMAILJS_PUBLIC_KEY = 'Ox2b6SOQu3y-bvTa7';

// TinyMCE API Key from environment variables
const TINYMCE_API_KEY = import.meta.env.VITE_TINYMCE_API_KEY || '8zqtjlumo8xzy2pnjvfrjfi9w3bxr22h3kvgt2cqgxg8ianm';

interface CreationDocumentsJuridiqueProps {
  demandeId: string;
  onSave: () => void;
  onBack: () => void;
}

interface TemplateReference {
  table: string;
  column: string;
}

interface DemandeWithUser {
  id: string;
  user_id: string;
  forme_juridique?: string;
  capital_social?: number | null;
  users: {
    email: string;
  };
}

interface DocumentType {
  id: string;
  name: string;
  icon: JSX.Element;
  description: string;
  file?: File | null;
  files?: File[]; // For multiple file uploads (Documents Complémentaires)
  selectedTemplate?: string;
  useTemplate: boolean;
  url?: string;
  urls?: string[]; // For multiple URLs (Documents Complémentaires)
  isGenerated?: boolean; // Track if document content has been generated
  contentPreview?: string; // Store a preview of the generated content
}

interface RedactionTemplate {
  id: string;
  title: string;
  content: string;
}

const CreationDocumentsJuridique: React.FC<CreationDocumentsJuridiqueProps> = ({
  demandeId,
  onSave,
  onBack
}) => {
  const [statutsTemplate, setStatutsTemplate] = useState<string>('');
  const [renderedStatuts, setRenderedStatuts] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [generateSuccess, setGenerateSuccess] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [lastGeneratedPdfUrl, setLastGeneratedPdfUrl] = useState('');

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [generatingWord, setGeneratingWord] = useState(false);
  const [showGenerationModal, setShowGenerationModal] = useState(false);
  const [selectedDocumentForGeneration, setSelectedDocumentForGeneration] = useState<string>('');
  const [availableTemplates, setAvailableTemplates] = useState<RedactionTemplate[]>([]);
  const [documents, setDocuments] = useState<DocumentType[]>([]);
  const [activeDocument, setActiveDocument] = useState<string>('statuts');
  const [documentContents, setDocumentContents] = useState<{[key: string]: string}>({});
  const [editableUserEmail, setEditableUserEmail] = useState<string>('');
  const [formeJuridique, setFormeJuridique] = useState<string>('');
  const [capitalSocial, setCapitalSocial] = useState<number | null>(null);
  const [capitalSocialLetters, setCapitalSocialLetters] = useState<string>('');
  const [uploadingComplementary, setUploadingComplementary] = useState(false);
  const editorRef = useRef<TinyMCEEditor | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Simple French number-to-words converter for positive integers (for capital social in lettres)
  const numberToFrenchWords = (n: number): string => {
    if (!Number.isFinite(n)) return '';
    n = Math.round(Math.abs(n));
    if (n === 0) return 'zéro';

    const units = [
      '', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf',
      'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'
    ];
    const tens = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

    const underHundred = (num: number): string => {
      if (num < 17) return units[num];
      if (num < 20) return 'dix-' + units[num - 10];
      if (num < 70) {
        const t = Math.floor(num / 10);
        const u = num % 10;
        if (u === 1 && (t === 2 || t === 3 || t === 4 || t === 5 || t === 6)) {
          return tens[t] + ' et un';
        }
        return tens[t] + (u ? '-' + units[u] : '');
      }
      if (num < 80) {
        // 70-79: soixante + 10-19
        return 'soixante-' + underHundred(num - 60);
      }
      if (num < 100) {
        // 80-99
        if (num === 80) return 'quatre-vingts';
        return 'quatre-vingt-' + underHundred(num - 80);
      }
      return '';
    };

    const underThousand = (num: number): string => {
      if (num < 100) return underHundred(num);
      const h = Math.floor(num / 100);
      const r = num % 100;
      let res = '';
      if (h === 1) res = 'cent';
      else res = units[h] + ' cent';
      if (r === 0 && h > 1) res += 's';
      if (r > 0) res += ' ' + underHundred(r);
      return res;
    };

    const parts: string[] = [];

    const billions = Math.floor(n / 1_000_000_000);
    const millions = Math.floor((n % 1_000_000_000) / 1_000_000);
    const thousands = Math.floor((n % 1_000_000) / 1000);
    const rest = n % 1000;

    if (billions) {
      parts.push(
        (billions === 1 ? 'un milliard' : underThousand(billions) + ' milliards')
      );
    }
    if (millions) {
      parts.push(
        (millions === 1 ? 'un million' : underThousand(millions) + ' millions')
      );
    }
    if (thousands) {
      parts.push(thousands === 1 ? 'mille' : underThousand(thousands) + ' mille');
    }
    if (rest) {
      parts.push(underThousand(rest));
    }

    return parts.join(' ');
  };

  // Mandat template - used for all legal forms
  // Uses gérants and associés/actionnaires information from the appropriate tables based on forme juridique
  const MANDAT_TEMPLATE = `
<div style="text-align:center; margin-bottom:24px;">
  <h2 style="margin:0;"><strong>MANDAT</strong></h2>
</div>

<p style="margin-bottom:16px;"><strong>Entre les soussignés :</strong></p>

[dup:gerants_all]
<p style="margin-bottom:12px; margin-left:24px;">
  <strong>[gerants_all.prenom] [gerants_all.nom]</strong>, titulaire de [gerants_all.type_identite] n° [gerants_all.numero_identite] agissant en qualité de gérant de la société : <strong>[denomination.denomination_sociale]</strong>, sis à <strong>[demandes.city]</strong> enregistrée sous le numéro ICE <strong>{n° ICE}</strong> ;
</p>
[/dup]

[dup:associes_actionnaires_all]
<p style="margin-bottom:12px; margin-left:24px;">
  <strong>[associes_actionnaires_all.prenom] [associes_actionnaires_all.nom]</strong>, titulaire de [associes_actionnaires_all.type_identite] n° [associes_actionnaires_all.numero_identite] agissant en qualité d'associé/actionnaire de la société : <strong>[denomination.denomination_sociale]</strong>, sis à <strong>[demandes.city]</strong> enregistrée sous le numéro ICE <strong>{n° ICE}</strong> ;
</p>
[/dup]

<p style="margin-bottom:16px; text-align:center;"><strong>« Mandant »</strong></p>

<p style="margin-bottom:8px;"><strong>Et :</strong></p>

<p style="margin-bottom:12px; margin-left:24px;">
  La Société <strong>WT SERVICES</strong> inscrite au registre de commerce n° <strong>559481</strong>, sise à <strong>Casablanca, rue Abou Zaid Eddaboussi</strong>, représentée par son gérant ou toute personne qu'il désigne ;
</p>

<p style="margin-bottom:24px; text-align:center;"><strong>« Mandataire »</strong></p>

<p style="margin-bottom:24px; text-align:center;"><strong>IL A ÉTÉ CONVENU CE QUI SUIT :</strong></p>

<h3 style="margin-top:24px; margin-bottom:12px;">Article 1 – Objet du mandat</h3>
<p style="margin-bottom:24px;">
  Le Mandant donne pouvoir au Mandataire, qui accepte, d'agir en son nom et pour son compte pour l'accomplissement de l'ensemble des démarches et formalités relatives à la création de la société <strong>[denomination.denomination_sociale]</strong>.
</p>

<h3 style="margin-top:24px; margin-bottom:12px;">Article 2 – Durée du mandat</h3>
<p style="margin-bottom:24px;">
  Le présent mandat est valable jusqu'à l'accomplissement de l'ensemble des formalités de création de la société.
</p>

<h3 style="margin-top:24px; margin-bottom:12px;">Article 3 – Engagement du Mandant</h3>
<p style="margin-bottom:8px;">
  Le Mandant s'engage à fournir au Mandataire toutes les informations et documents nécessaires à l'accomplissement du mandat.
</p>
<p style="margin-bottom:24px;">
  Le Mandant certifie l'exactitude et la sincérité des informations transmises ainsi que l'authenticité des documents fournis.
</p>

<h3 style="margin-top:24px; margin-bottom:12px;">Article 4 – Limitation de responsabilité du Mandataire</h3>
<p style="margin-bottom:8px;">
  Le Mandataire agit en qualité d'intermédiaire pour l'accomplissement des formalités administratives et juridiques de création de la société.
</p>
<p style="margin-bottom:8px;">
  La responsabilité du Mandataire ne saurait être engagée en cas d'erreur, d'omission, d'information erronée ou de document falsifié transmis par le Mandant.
</p>
<p style="margin-bottom:24px;">
  Le Mandant reconnaît expressément dégager le Mandataire de toute responsabilité pouvant découler de l'inexactitude ou de la fausseté des informations ou documents fournis dans le cadre de ce mandat.
</p>

<hr style="margin:32px 0;" />

<p style="text-align:center; margin-bottom:24px;">Fait à <strong>Casablanca</strong>, le <strong>{Date du Jour}</strong></p>

<hr style="margin:32px 0;" />

<h3 style="margin-top:32px; margin-bottom:24px; text-align:center;">Signatures</h3>

<p style="margin-bottom:16px;"><strong>Mandant :</strong></p>

<div style="margin-left:24px;">
[dup:gerants_all]
  <div style="margin-bottom:24px;">
    <p style="margin:0; font-weight:bold;">[gerants_all.prenom] [gerants_all.nom]</p>
  </div>
[/dup]
[dup:associes_actionnaires_all]
  <div style="margin-bottom:24px;">
    <p style="margin:0; font-weight:bold;">[associes_actionnaires_all.prenom] [associes_actionnaires_all.nom]</p>
  </div>
[/dup]
</div>

<p style="margin-top:32px; margin-bottom:16px;"><strong>Mandataire :</strong></p>

<div style="margin-left:24px;">
  <p style="margin:0; font-weight:bold;">WT SERVICES</p>
</div>
`;

  // SARL statuts template (legal text) – used when the demande is a SARL.
  // Uses existing DB reference syntax ([table.column] and [dup:table]...[/dup])
  // so values are pulled from Supabase via renderTemplate/processDuplicationBlocks.
  // The header is formatted to match the desired layout (centered, bold, multi‑line).
  const STATUTS_SARL_TEMPLATE = `
<div style="text-align:center; margin-bottom:24px;">

  <p style="margin:0;"><strong>[denomination.denomination_sociale]</strong></p>
  <p style="margin:4px 0;">SOCIETE A RESPONSABILITE LIMITEE (SARL)</p>
  <p style="margin:8px 0 0 0;">AU CAPITAL SOCIAL DE <strong>{Montant du capital en lettres}</strong> DIRHAMS</p>
  <p style="margin:0 0 8px 0;">(<strong>[demandes.capital_social]</strong> DHS)</p>
  <p style="margin:0 0 16px 0;">SIEGE SOCIAL : <strong>[demandes.city]</strong></p>
  <p style="margin:0;"><strong>STATUTS</strong></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
  <p style="margin:0;"></p>
</div>

<h3 style="margin-top:24px; margin-bottom:12px;">Les soussignés</h3>
<div style="margin-bottom:16px;">
[dup:sarl_associe_personne_physique]
<p style="margin:4px 0;">[sarl_associe_personne_physique.prenom] [sarl_associe_personne_physique.nom], né le [sarl_associe_personne_physique.date_naissance], demeurant à [sarl_associe_personne_physique.adresse_postale] et titulaire de la [sarl_associe_personne_physique.type_identite] n° [sarl_associe_personne_physique.numero_identite]</p>
[/dup]
</div>
<p style="margin-bottom:24px;">Ils établissent ainsi qu'il suit les statuts d'une SARL qu'ils ont convenu de constituer.</p>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 2 : DENOMINATION SOCIALE</h3>
<p style="margin-bottom:8px;">La dénomination de la société est : <strong>[denomination.denomination_sociale]</strong></p>
<p style="margin-bottom:24px;">Les actes de documents émanant de la société et destinés aux tiers, notamment les lettres, factures, annonces et publications diverses, indiqueront la dénomination sociale, précédée ou suivie immédiatement de la mention « SOCIETE A RESPONSABILITE LIMITEE » ou des initiales « SARL», de l'énonciation du capital social, du siège et du numéro d'immatriculation au Registre du Commerce.</p>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 3 : OBJET SOCIAL</h3>
<p style="margin-bottom:8px;">La Société a pour objet directement ou indirectement en tous lieux au Maroc et dans tous les pays :</p>
<p style="margin-bottom:8px;"><strong>[secteur_activite.description]</strong></p>
<p style="margin-bottom:24px;">Et plus généralement, toutes opérations, de quelque nature qu'elles soient juridiques, économiques et financières, civiles ou commerciales ou artisanales, mobilières ou immobilières, se rattachant à l'objet sus-indiqué ou à tous autres objets similaires, annexes ou connexes, de nature à favoriser, directement ou indirectement, le but poursuivi par la société, son extension ou son développement, ainsi que la participation de la société, par tous moyens à toutes entreprises ou sociétés existantes ou à créer, notamment par voie de création de sociétés nouvelles, d'apport, commandité, souscription ou rachat de titres ou droits sociaux, fusion, alliance ou association en participation ou groupement d'intérêt économique ou de location-gérance.</p>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 4 : SIEGE SOCIAL</h3>
<ol style="margin-bottom:24px; padding-left:24px;">
  <li style="margin-bottom:8px;">Le siège social est fixé au : <strong>[demandes.city]</strong></li>
  <li>Il pourra être transféré en tout autre lieu en vertu d'une décision collective des associés prise à la majorité requise pour les modifications statutaires.</li>
</ol>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 6 : CAPITAL SOCIAL – APPORTS – PARTS SOCIALES</h3>
<p style="margin-bottom:12px;">Le Capital social est fixé à la somme de <strong>{Montant du capital en lettres}</strong> Dirhams (<strong>[demandes.capital_social]</strong> DHS) totalement libéré divisé en <strong>{Le montant du capital divisé par 100 en lettres}</strong> parts (<strong>{Le montant du capital divisé par 100 en chiffres}</strong>) de Cent Dirhams (100,00 DH) chacune.</p>
<p style="margin-bottom:12px;">Toute modification de capital social sera décidée et réalisée dans les conditions et avec les conséquences prévues à cet effet par les dispositions législatives et réglementaires.</p>
<p style="margin-bottom:8px;"><strong>1. Apports :</strong> Le capital social ainsi défini est constitué par l'ensemble des apports en numéraires ci-après :</p>
<ul style="margin-bottom:12px; padding-left:24px;">
[dup:sarl_associe_personne_physique]
  <li style="margin-bottom:4px;">[sarl_associe_personne_physique.prenom] [sarl_associe_personne_physique.nom] apporte la somme de <strong>{Montant quote part du capital en lettres ASSOCIE}</strong> Dirhams (<strong>{Montant du quote part du capital en chiffres ASSOCIE}</strong> DHS)</li>
[/dup]
</ul>
<p style="margin-bottom:8px;">En représentation des apports effectués par les différents associés :</p>
<ul style="margin-bottom:24px; padding-left:24px;">
[dup:sarl_associe_personne_physique]
  <li style="margin-bottom:4px;">[sarl_associe_personne_physique.prenom] [sarl_associe_personne_physique.nom] reçoit <strong>{Le montant du capital divisé par 100 en lettres}</strong> (<strong>{Le montant du capital divisé par 100 en chiffres}</strong>) parts sociales</li>
[/dup]
</ul>

<!-- ============================================ -->
<!-- SECTION FOR MANUAL ARTICLES -->
<!-- You can paste Articles 1, 5, 7-20, 22-38 here in the TinyMCE editor -->
<!-- Use <h3> for article titles and <p> or <ol> for content -->
<!-- Example format:
<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 1 : FORME</h3>
<p style="margin-bottom:24px;">Your article content here...</p>
-->
<!-- ============================================ -->
<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 7 : AUGMENTATION DE CAPITAL</h3>
<p style="margin-bottom:12px;">Le capital social pourra, par décision collective et extraordinaire des associés, être augmenté en une ou plusieurs fois par la création de parts nouvelles, attribuées en représentation d’apports, en nature ou en numéraire ou encore par incorporation de tout ou partie des bénéfices et des réserves, au moyen de la création de parts nouvelles ou de l’élévation de la valeur nominale des parts existantes.</p>
<p style="margin-bottom:12px;">En cas d’augmentation de capital en numéraire, il pourra être institué au profit des associés, un droit de préférence, attribué, proportionnellement à leurs droits respectifs dans le capital selon les modalités à définir par une décision collective et extraordinaire des associés.</p>
<p style="margin-bottom:12px;">L’augmentation de capital ne peut être attribuée qu’aux associés ou à des personnes agréées dans les conditions fixées à l’article 12 ci-après, pour les cessions de parts.</p>
<p style="margin-bottom:12px;"></p>
<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 21 : NOMINATION DES GERANTS</h3>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 8 :	REDUCTION DE CAPITAL</h3>
<p style="margin-bottom:12px;">Le capital social pourra, par décision collective et extraordinaire des associés être réduit quel que soit le motif et quel que soit le mode de réalisation de cette réduction, mais à la condition de ne pas porter atteinte à l’égalité des associés, notamment au moyen d’un remboursement aux associés, d’un rachat de parts ou d’une réduction du montant nominal ou du nombre de parts.</p>
<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 9 :	PARTS SOCIALES</h3>
<p style="margin-bottom:12px;">Le droit de chaque associé dans la société résultera seulement des présents statuts, des actes ultérieurs qui pourraient modifier le capital social et des cessions qui seraient régulièrement consenties.
Les parts sociales ne peuvent être représentées par des titres négociables nominatifs ou au porteur. Elles ne peuvent non plus faire l’objet de souscription publique.
Une copie ou un extrait de ces actes et pièces certifiées conformes par la gérance pourra être délivré à chaque associé sur sa demande et à ses frais.</p>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 10 :	DROITS ET OBLIGATIONS ATTACHES AUX PARTS SOCIALES</h3>
<p style="margin-bottom:12px;">1.	Chaque part donne droit, dans l’actif social et les bénéfices, à une fraction égale et proportionnelle au nombre de parts créées. Elle donne droit à une voix dans tous les votes de délibérations.</p>
<p style="margin-bottom:12px;">2.	Sauf exceptions légales, les associés ne sont responsables que jusqu’à concurrence du montant des parts qu’ils possèdent.</p>
<p style="margin-bottom:12px;">3.	Les droits et obligations attachés aux parts sociales suivent ces dernières dans quelques mains qu’elles passent.</p>
<p style="margin-bottom:12px;">4.	La possession d’une part emporte de plein droit l’adhésion aux statuts de la société et aux résolutions prises régulièrement par les associés.</p>
<p style="margin-bottom:12px;">5.	Les représentants, héritiers, ayant cause ou créanciers d’un associé, même s’ils comprennent des mineurs ou des incapables, ne peuvent, sous quelque prétexte que ce soit, requérir l’apposition des scellés sur les biens, papiers et valeurs de la société, en demander le partage ou la licitation, ni s’immiscer, en aucune manière, dans les actes de son administration ; ils doivent pour l’exercice de leur droits, s’en rapporter aux inventaires sociaux et aux décisions des associés.</p>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 11 :	REPRESENTATION DES PARTS SOCIALES</h3>
<p style="margin-bottom:12px;">1.	Les parts sociales sont indivisibles à l’égard de la société qui ne reconnaît qu’un seul propriétaire pour chaque part.</p>
<p style="margin-bottom:12px;">2.	Les copropriétaires indivis, héritiers ou ayant cause d’un associé décédé, sont tenus de se faire représenter auprès de la société par l’un d’eux considéré par elle comme seul propriétaire ; à défaut d’entente, il appartiendra à la partie la plus diligente de se pourvoir, ainsi que de droit, pour faire désigner par la justice un mandataire chargé de représenter tous les copropriétaires.</p>

<h3 style="margin-top:24px; margin-bottom:12px;">ARTICLE 12 :	CESSION DES PARTS ENTRE VIFS</h3>
<p style="margin-bottom:12px;">1.	Les cessions de parts sociales à titre onéreux doivent être constatées par acte notarié ou sous seing privé ; celles à titre gratuit, par acte notarié.</p>
<p style="margin-bottom:12px;">2.	Les parts sociales ne peuvent être cédées à des tiers ou à des associés qu’avec l’accord de la majorité des associés représentant au moins les trois quarts du capital social.</p>
<p style="margin-bottom:12px;">3.	Le cédant doit notifier son projet de cession à la gérance de la société et à chacun des associés, par courrier en recommandé avec accusé de réception en indiquant les noms, prénoms, profession et domicile du cessionnaire proposé, le nombre de parts qu’il désire céder, et s’il s’agit d’une vente, le prix convenu. La société dispose d’un délai de 30 jours à compter du jour de la notification pour statuer sur l’agrément. La décision de la société est notifiée à l’associé cédant par lettre recommandée avec accusé de réception.</p>
<p style="margin-bottom:12px;">4.	Si la société a refusé de consentir à l’agrément des cessionnaires, les associés restants sont tenus, dans le délai de 3 mois à compter de ce refus, d’acquérir ou de faire acquérir les parts à un prix convenu entre les parties ou à défaut à un prix fixé à dire d’expert désigné par les parties et en cas de désaccord par le président du tribunal statuant en référé.</p>
<p style="margin-bottom:12px;">5.	Elles ne seront opposables à la société et aux tiers qu’autant qu’elles auront été signifiées à la société ou acceptées par elle dans la forme légale.</p>
<p style="margin-bottom:12px;">6.	En cas d’acquisition de parts sociales par un époux commun en biens, au moyen de biens de la communauté, l’acquéreur doit justifier de ce que son conjointa été averti de l’opération envisagée. Le conjoint de l’acquéreur peut en effet notifier à la société son intention de devenir personnellement associé à concurrence de la moitié des parts dont l’acquisition est envisagée ; dans ce cas l’agrément donné par les associés vaut pour les deux époux. Si la notification prévue à l’aliéna ci-dessus est intervenue postérieurement à l’acquisition des parts sociales, son agrément reste soumis au consentement de la majorité en nombre des associés, cette majorité représentant elle-même les ¾ des parts sociales ; lors de la délibération sur l’agrément, l’époux associé ne participe toutefois pas au vote et ses parts ne sont pas prises en compte pour le calcul du quorum et de la majorité.
La décision relative à l’agrément du conjoint doit lui être notifiée par la gérance dans le délai des deux mois à partir de la demande ; passé ce délai, l’agrément est réputé accordé.En cas de refus d’agrément du conjoint, l’époux acquéreur reste seul titulaire de la totalité des parts sociales.
</p>

<p style="margin-bottom:12px;">Sont nommés gérants de la société pour une durée indéterminée :</p>
<ul style="margin-bottom:12px; padding-left:24px;">
[dup:sarl_gerance_gerants]
  <li style="margin-bottom:4px;"><strong>[sarl_gerance_gerants.prenom] [sarl_gerance_gerants.nom]</strong>, né le [sarl_gerance_gerants.date_naissance], demeurant à [sarl_gerance_gerants.adresse_postale] et titulaire de la [sarl_gerance_gerants.type_identite] n° [sarl_gerance_gerants.numero_identite]</li>
[/dup]
</ul>
<p style="margin-bottom:8px;">Les gérants acceptent les fonctions qui leur sont confiées et affirment n'être atteints d'aucune incompatibilité ou interdiction s'opposant à leur nomination.</p>
<p style="margin-bottom:24px;">La Société sera valablement engagée par la signature <strong>{Mode de gestion}</strong> des gérants.</p>

<div style="margin-top:48px; page-break-before:always;">
  <p style="text-align:center; margin-bottom:24px;">Fait à Casablanca, le <strong>{Date du Jour}</strong></p>
  
  <h3 style="margin-top:32px; margin-bottom:24px; text-align:center;">Signatures</h3>
  
  <div style="margin-top:40px;">
[dup:sarl_associe_personne_physique]
    <div style="margin-bottom:32px;">
      <p style="margin:0; font-weight:bold;">[sarl_associe_personne_physique.prenom] [sarl_associe_personne_physique.nom]</p>
      <p style="margin:4px 0 0 0; font-style:italic;">Associé</p>
    </div>
[/dup]
  </div>
  
  <div style="margin-top:24px;">
[dup:sarl_gerance_gerants]
    <div style="margin-bottom:32px;">
      <p style="margin:0; font-weight:bold;">[sarl_gerance_gerants.prenom] [sarl_gerance_gerants.nom]</p>
      <p style="margin:4px 0 0 0; font-style:italic;">Gérant</p>
    </div>
[/dup]
  </div>
</div>
  `;

  // Fetch existing document URLs from database
  const fetchExistingDocumentUrls = async () => {
    try {
      console.log('🔍 Fetching existing document URLs for demande_id:', demandeId);
      
      const { data: existingDoc, error } = await supabase
        .from('documents_juridique')
        .select('statuts_url, contrat_domiciliation_url, pv_sas_sasau_url, mandat_url, documents_complementaires_urls')
        .eq('demande_id', demandeId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching existing documents:', error);
        return;
      }

      if (existingDoc) {
        console.log('📄 Found existing documents:', existingDoc);
        
        // Update documents state with existing URLs
        setDocuments(prev => prev.map(doc => {
          let url = '';
          let isGenerated = false;
          let contentPreview = '';

          switch (doc.id) {
            case 'statuts':
              url = existingDoc.statuts_url || '';
              break;
            case 'contrat_domiciliation':
              url = existingDoc.contrat_domiciliation_url || '';
              break;
            case 'pv_sas_sasau':
              url = existingDoc.pv_sas_sasau_url || '';
              break;
            case 'mandat':
              url = existingDoc.mandat_url || '';
              break;
            case 'documents_complementaires':
              // Handle JSON array of URLs
              if (existingDoc.documents_complementaires_urls) {
                try {
                  const urls = typeof existingDoc.documents_complementaires_urls === 'string' 
                    ? JSON.parse(existingDoc.documents_complementaires_urls)
                    : existingDoc.documents_complementaires_urls;
                  return {
                    ...doc,
                    urls: Array.isArray(urls) ? urls : [],
                    isGenerated: Array.isArray(urls) && urls.length > 0,
                    contentPreview: Array.isArray(urls) && urls.length > 0 
                      ? `${urls.length} document(s) disponible(s)`
                      : ''
                  };
                } catch (e) {
                  console.error('Error parsing complementary documents URLs:', e);
                }
              }
              return {
                ...doc,
                urls: [],
                isGenerated: false,
                contentPreview: ''
              };
          }

          if (url) {
            isGenerated = true;
            contentPreview = `Document disponible`;
          }

          return {
            ...doc,
            url,
            isGenerated,
            contentPreview
          };
        }));
      }
    } catch (error) {
      console.error('Error in fetchExistingDocumentUrls:', error);
    }
  };

  // Initialize documents array
  useEffect(() => {
    const documentsConfig: DocumentType[] = [
      {
        id: 'statuts',
        name: 'Statuts',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        ),
        description: 'Document juridique définissant la structure et le fonctionnement de votre entreprise.',
        useTemplate: true
      },
      {
        id: 'contrat_domiciliation',
        name: 'Contrat de domiciliation',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H9m0 0H5m4 0V9a2 2 0 011-1h4a2 2 0 011 1v12" />
          </svg>
        ),
        description: 'Contrat établissant le siège social de l\'entreprise.',
        useTemplate: false
      },
      {
        id: 'pv_sas_sasau',
        name: 'PV (si SAS ou SAS AU)',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
          </svg>
        ),
        description: 'Procès-verbal requis pour les sociétés SAS ou SAS AU.',
        useTemplate: false
      },
      {
        id: 'mandat',
        name: 'Mandat',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-orange-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        ),
        description: 'Document de mandat pour représentation légale.',
        useTemplate: false
      },
      {
        id: 'documents_complementaires',
        name: 'Documents Complémentaires',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        ),
        description: 'Télécharger un ou plusieurs documents complémentaires à inclure dans l\'email.',
        useTemplate: false
      },
      {
        id: 'email_documents',
        name: 'Email des documents',
        icon: (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        ),
        description: 'Composer et envoyer un email avec tous les documents générés au client.',
        useTemplate: false
      }
    ];
    
    setDocuments(documentsConfig);
  }, []);

  // Fetch the statuts template and user email on component mount
  useEffect(() => {
    const fetchTemplateAndUserEmail = async () => {
      try {
        setLoading(true);
        
        // Fetch user email
        const { data, error: demandeError } = await supabase
          .from('demandes')
          .select(`
            id,
            user_id,
            forme_juridique,
            capital_social,
            users!demandes_user_id_fkey (
              email
            )
          `)
          .eq('id', demandeId)
          .single();
          
        if (demandeError) throw demandeError;
        
        if (data) {
          const demandeData = data as unknown as DemandeWithUser;
          if (demandeData.users && demandeData.users.email) {
            setUserEmail(demandeData.users.email);
            setEditableUserEmail(demandeData.users.email);
          }
          if (demandeData.forme_juridique) {
            setFormeJuridique(demandeData.forme_juridique);
          }
          if (typeof demandeData.capital_social === 'number') {
            setCapitalSocial(demandeData.capital_social);
            setCapitalSocialLetters(
              numberToFrenchWords(demandeData.capital_social) + ' dirhams'
            );
          }
        }

        // Fetch existing document URLs
        await fetchExistingDocumentUrls();
        
        // First, let's see what's in the redactions table
        const { data: allRedactions, error: allError } = await supabase
          .from('redactions')
          .select('id, title, type_redaction, etape_redaction, created_at')
          .order('created_at', { ascending: false });
          
        console.log('All redactions in table:', allRedactions);
        console.log('All redactions error:', allError);
        
        // Fetch available templates from redactions table
        const { data: templateData, error: templateError } = await supabase
          .from('redactions')
          .select('id, title, content, type_redaction, etape_redaction')
          .eq('type_redaction', 'Document')
          .eq('etape_redaction', 2)
          .order('created_at', { ascending: false });
          
        console.log('Filtered templates (type_redaction=Document, etape_redaction=2):', templateData);
        console.log('Template filter error:', templateError);
        
        if (templateError) throw templateError;
        
        if (templateData && templateData.length > 0) {
          setAvailableTemplates(templateData);
          // Use the first template as default for statuts
          setStatutsTemplate(templateData[0].content);
          console.log('Templates loaded successfully:', templateData.length);
        } else {
          console.warn('No templates found for type_redaction=Document and etape_redaction=2');
          // Let's also try without filters to see what's available
          const { data: anyTemplates } = await supabase
            .from('redactions')
            .select('id, title, type_redaction, etape_redaction')
            .limit(5);
          console.log('Sample of any templates available:', anyTemplates);
        }
      } catch (error: any) {
        console.error('Error fetching template:', error);
        setError(error.message || 'Une erreur est survenue lors du chargement des données');
      } finally {
        setLoading(false);
      }
    };
    
    fetchTemplateAndUserEmail();
  }, [demandeId]);

  // Handle file upload for a document
  const handleFileUpload = (documentId: string, file: File) => {
    setDocuments(prev => prev.map(doc => 
      doc.id === documentId 
        ? { ...doc, file, useTemplate: false }
        : doc
    ));
  };

  // Handle multiple file uploads for complementary documents
  const handleMultipleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    setDocuments(prev => prev.map(doc => 
      doc.id === 'documents_complementaires'
        ? { ...doc, files: fileArray }
        : doc
    ));
  };

  // Upload multiple complementary documents
  const uploadComplementaryDocuments = async () => {
    const complementaryDoc = documents.find(doc => doc.id === 'documents_complementaires');
    if (!complementaryDoc || !complementaryDoc.files || complementaryDoc.files.length === 0) {
      setError('Veuillez sélectionner au moins un fichier à télécharger');
      return;
    }

    try {
      setUploadingComplementary(true);
      setError('');

      const uploadedUrls: string[] = [];

      // Upload each file
      for (const file of complementaryDoc.files) {
        const timestamp = Date.now();
        const cleanFileName = file.name.replace(/[^a-zA-Z0-9.]/g, '_');
        const fileName = `complementaire_${timestamp}_${Math.random().toString(36).substring(7)}_${cleanFileName}`;
        const filePath = `documents/${demandeId}/${fileName}`;

        console.log(`📁 Uploading complementary document: ${filePath}`);

        const { data, error: uploadError } = await supabase.storage
          .from('creation-documents')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true
          });

        if (uploadError) {
          console.error('Storage upload error:', uploadError);
          throw new Error(`Erreur lors du téléchargement de ${file.name}: ${uploadError.message}`);
        }

        // Get public URL
        const { data: publicUrlData } = supabase.storage
          .from('creation-documents')
          .getPublicUrl(filePath);

        uploadedUrls.push(publicUrlData.publicUrl);
        console.log('✅ File uploaded successfully:', publicUrlData.publicUrl);
      }

      // Merge with existing URLs if any
      const existingUrls = complementaryDoc.urls || [];
      const allUrls = [...existingUrls, ...uploadedUrls];

      // Update document state
      setDocuments(prev => prev.map(doc =>
        doc.id === 'documents_complementaires'
          ? {
              ...doc,
              urls: allUrls,
              files: undefined, // Clear files after upload
              isGenerated: true,
              contentPreview: `${allUrls.length} document(s) disponible(s)`
            }
          : doc
      ));

      // Save URLs to database
      await saveComplementaryDocumentsUrls(allUrls);

      setGenerateSuccess(`${uploadedUrls.length} document(s) complémentaire(s) téléchargé(s) avec succès!`);
      setTimeout(() => setGenerateSuccess(''), 5000);

      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error: any) {
      console.error('❌ Error uploading complementary documents:', error);
      setError(error.message || 'Une erreur est survenue lors du téléchargement des documents');
    } finally {
      setUploadingComplementary(false);
    }
  };

  // Save complementary documents URLs to database
  const saveComplementaryDocumentsUrls = async (urls: string[]) => {
    try {
      console.log('💾 Saving complementary documents URLs to database:', urls);

      // Check if row exists
      const { data: existingData, error: checkError } = await supabase
        .from('documents_juridique')
        .select('id, demande_id')
        .eq('demande_id', demandeId)
        .single();

      const updateData: any = {
        demande_id: demandeId,
        documents_complementaires_urls: JSON.stringify(urls),
        updated_at: new Date().toISOString()
      };

      if (existingData) {
        // Update existing row
        const { error: updateError } = await supabase
          .from('documents_juridique')
          .update(updateData)
          .eq('demande_id', demandeId);

        if (updateError) {
          throw updateError;
        }
        console.log('✅ Successfully updated complementary documents URLs');
      } else {
        // Insert new row
        const { error: insertError } = await supabase
          .from('documents_juridique')
          .insert(updateData);

        if (insertError) {
          throw insertError;
        }
        console.log('✅ Successfully inserted complementary documents URLs');
      }
    } catch (error) {
      console.error('❌ Error saving complementary documents URLs:', error);
      throw error;
    }
  };

  // Remove a complementary document URL
  const removeComplementaryDocument = async (urlToRemove: string) => {
    const complementaryDoc = documents.find(doc => doc.id === 'documents_complementaires');
    if (!complementaryDoc || !complementaryDoc.urls) return;

    const updatedUrls = complementaryDoc.urls.filter(url => url !== urlToRemove);

    setDocuments(prev => prev.map(doc =>
      doc.id === 'documents_complementaires'
        ? {
            ...doc,
            urls: updatedUrls,
            isGenerated: updatedUrls.length > 0,
            contentPreview: updatedUrls.length > 0 ? `${updatedUrls.length} document(s) disponible(s)` : ''
          }
        : doc
    ));

    // Update database
    await saveComplementaryDocumentsUrls(updatedUrls);
    setGenerateSuccess('Document complémentaire supprimé avec succès');
    setTimeout(() => setGenerateSuccess(''), 3000);
  };

  // Handle template selection for a document
  const handleTemplateSelection = (documentId: string, templateId: string) => {
    setDocuments(prev => prev.map(doc => 
      doc.id === documentId 
        ? { ...doc, selectedTemplate: templateId, useTemplate: true, file: null }
        : doc
    ));
  };

  // Toggle between upload and template for a document
  const toggleDocumentMode = (documentId: string, useTemplate: boolean) => {
    setDocuments(prev => prev.map(doc => 
      doc.id === documentId 
        ? { ...doc, useTemplate, file: useTemplate ? null : doc.file, selectedTemplate: useTemplate ? doc.selectedTemplate : undefined }
        : doc
    ));
  };

  // Generate document from template
  const generateDocumentFromTemplate = async (documentId: string) => {
    const document = documents.find(d => d.id === documentId);
    if (!document || !document.selectedTemplate) {
      setError('Veuillez sélectionner un template avant de générer le document');
      return;
    }

    const template = availableTemplates.find(t => t.id === document.selectedTemplate);
    if (!template) {
      setError('Template sélectionné introuvable');
      return;
    }

    try {
      setLoading(true);
      setActiveDocument(documentId);
      
      if (documentId === 'statuts') {
        // For statuts, use the existing renderTemplate logic
        setStatutsTemplate(template.content);
        await renderTemplate();
      } else {
        // For other documents, process the template content
        await renderDocumentTemplate(documentId, template.content);
      }
      
      // Update document state to show it's been generated
      setDocuments(prev => prev.map(doc => 
        doc.id === documentId 
          ? { 
              ...doc, 
              isGenerated: true,
              contentPreview: template.title
            }
          : doc
      ));
      
      // Show success message
      const documentName = documents.find(d => d.id === documentId)?.name || documentId;
      setGenerateSuccess(`Contenu généré avec succès pour ${documentName}`);
      setTimeout(() => {
        setError(''); // Clear any previous errors
        setGenerateSuccess(''); // Clear success message after 3 seconds
      }, 3000);
      
    } catch (error: any) {
      console.error('Error generating document from template:', error);
      setError(`Erreur lors de la génération du document: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle domiciliation data fetching
  const fetchDomiciliationData = async () => {
    try {
      // First check for admin-edited data
      const { data: editedData, error: editedError } = await supabase
        .from('document_creation')
        .select('domiciliation_trust_us, domiciliation_file, edited_by')
        .eq('demande_id', demandeId)
        .not('edited_by', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1);

      if (editedError && editedError.code !== 'PGRST116') {
        throw editedError;
      }

      // If no edited data, get original user data
      if (!editedData || editedData.length === 0) {
        const { data: originalData, error: originalError } = await supabase
          .from('document_creation')
          .select('domiciliation_trust_us, domiciliation_file')
          .eq('demande_id', demandeId)
          .is('edited_by', null)
          .order('created_at', { ascending: false })
          .limit(1);

        if (originalError && originalError.code !== 'PGRST116') {
          throw originalError;
        }

        return originalData?.[0];
      }

      return editedData[0];
    } catch (error: any) {
      console.error('Error fetching domiciliation data:', error);
      return null;
    }
  };

  // Generate email template with document links
  const generateEmailTemplate = async () => {
    try {
      // Get denomination info for personalization
      const { data: denominationData, error: denominationError } = await supabase
        .from('denomination')
        .select('denomination_sociale')
        .eq('demande_id', demandeId)
        .single();

      if (denominationError && denominationError.code !== 'PGRST116') {
        throw denominationError;
      }

      const denominationSociale = denominationData?.denomination_sociale || 'Votre entreprise';

      // Get user information
      const { data: userData, error: userError } = await supabase
        .from('demandes')
        .select(`
          users!demandes_user_id_fkey (
            first_name,
            last_name,
            email
          )
        `)
        .eq('id', demandeId)
        .single();

      if (userError) {
        throw userError;
      }

      const user = userData.users as any;
      const userName = `${user.first_name} ${user.last_name}`;

      // Get all available document links (excluding email and complementary documents)
      const availableDocuments = documents.filter(doc => doc.url && doc.id !== 'email_documents' && doc.id !== 'documents_complementaires');
      
      // Get complementary documents
      const complementaryDoc = documents.find(doc => doc.id === 'documents_complementaires');
      const complementaryUrls = complementaryDoc?.urls || [];
      
      // Generate document links section
      let documentLinksHtml = '';
      if (availableDocuments.length > 0 || complementaryUrls.length > 0) {
        documentLinksHtml = `
          <h3 style="color: #000000;">Documents disponibles :</h3>
          <ul style="color: #000000;">
            ${availableDocuments.map(doc => `
              <li style="margin: 8px 0; color: #000000;">
                <strong style="color: #000000;">${doc.name}</strong> : 
                <a href="${doc.url}" target="_blank" style="color: #2563eb; text-decoration: underline; font-weight: 500;">
                  Télécharger le document
                </a>
              </li>
            `).join('')}
            ${complementaryUrls.length > 0 ? `
              <li style="margin: 8px 0; color: #000000;">
                <strong style="color: #000000;">Documents Complémentaires :</strong>
                <ul style="margin-left: 20px; margin-top: 4px; list-style-type: disc; color: #000000;">
                  ${complementaryUrls.map((url, index) => {
                    // Extract filename from URL for better display
                    const urlParts = url.split('/');
                    const filename = urlParts[urlParts.length - 1] || `Document complémentaire ${index + 1}`;
                    // Clean up filename (remove query params if any)
                    const cleanFilename = filename.split('?')[0];
                    return `
                    <li style="margin: 4px 0; color: #000000;">
                      <a href="${url}" target="_blank" style="color: #2563eb; text-decoration: underline; font-weight: 500;">
                        ${cleanFilename}
                      </a>
                    </li>
                  `;
                  }).join('')}
                </ul>
              </li>
            ` : ''}
          </ul>
        `;
      } else {
        documentLinksHtml = '<p style="color: #000000;"><em>Aucun document généré pour le moment.</em></p>';
      }

      // Create email template
      const emailTemplate = `
        <div style="color: #000000;">
          <h2 style="color: #000000; margin-top: 0;">Documents juridiques - ${denominationSociale}</h2>
          
          <p style="color: #000000;">Bonjour <strong style="color: #000000;">${userName}</strong>,</p>
          
          <p style="color: #000000;">Nous vous remercions pour votre confiance. Veuillez trouver ci-dessous vos documents juridiques pour la création de votre entreprise <strong style="color: #000000;">"${denominationSociale}"</strong>.</p>
          
          ${documentLinksHtml}
          
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;">
          
          <h3 style="color: #000000;">Prochaines étapes :</h3>
          <p style="color: #000000;">Nous procéderons maintenant aux étapes suivantes de la création de votre entreprise :</p>
          <ul style="color: #000000;">
            <li style="color: #000000;">Immatriculation</li>
            <li style="color: #000000;">Enregistrement fiscal</li>
            <li style="color: #000000;">Publications légales</li>
            <li style="color: #000000;">Finalisation</li>
          </ul>
          
          <p style="color: #000000;">Si vous avez des questions ou des modifications à apporter, n'hésitez pas à nous contacter.</p>
          
          <p style="color: #000000;">Cordialement,<br/>
          <strong style="color: #000000;">L'équipe Wintime</strong><br/>
          Email: contact@wintime.ma<br/>
          Tél: +212 XXX XXX XXX</p>
        </div>
      `;

      return emailTemplate;
    } catch (error: any) {
      console.error('Error generating email template:', error);
      throw error;
    }
  };

  // Send comprehensive email with all documents
  const sendDocumentsEmail = async () => {
    if (!editableUserEmail || !editableUserEmail.trim()) {
      setError('Veuillez saisir une adresse email valide');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(editableUserEmail.trim())) {
      setError('Veuillez saisir une adresse email valide');
      return;
    }

    try {
      setSendingEmail(true);
      setError('');

      // Get current email content from editor
      let emailContent = '';
      if (activeDocument === 'email_documents' && editorRef.current) {
        emailContent = editorRef.current.getContent();
      } else {
        emailContent = documentContents['email_documents'] || '';
      }

      if (!emailContent || emailContent.trim() === '' || emailContent.trim() === '<p></p>') {
        setError('Veuillez d\'abord générer le contenu de l\'email');
        return;
      }

      // Get denomination and user info for email
      const [denominationResult, userResult] = await Promise.all([
        supabase
          .from('denomination')
          .select('denomination_sociale')
          .eq('demande_id', demandeId)
          .single(),
        supabase
          .from('demandes')
          .select(`
            users!demandes_user_id_fkey (
              first_name,
              last_name
            )
          `)
          .eq('id', demandeId)
          .single()
      ]);

      const denominationSociale = denominationResult.data?.denomination_sociale || 'Votre entreprise';
      const userData = userResult.data?.users as any;
      const userName = userData ? `${userData.first_name} ${userData.last_name}` : 'Client';

      // Create a properly formatted plain text fallback version
      const createPlainTextFallback = (htmlContent: string) => {
        let plainText = htmlContent;
        
        // Replace <a> tags with text and URL in parentheses (better for plain text)
        plainText = plainText.replace(/<a[^>]+href="([^"]+)"[^>]*>([^<]+)<\/a>/gi, '$2 ($1)');
        
        // Replace common HTML tags with plain text equivalents
        plainText = plainText.replace(/<h2[^>]*>/gi, '\n\n');
        plainText = plainText.replace(/<\/h2>/gi, '\n');
        plainText = plainText.replace(/<h3[^>]*>/gi, '\n\n');
        plainText = plainText.replace(/<\/h3>/gi, '\n');
        plainText = plainText.replace(/<p[^>]*>/gi, '\n');
        plainText = plainText.replace(/<\/p>/gi, '\n');
        plainText = plainText.replace(/<br[^>]*>/gi, '\n');
        plainText = plainText.replace(/<li[^>]*>/gi, '\n• ');
        plainText = plainText.replace(/<\/li>/gi, '');
        plainText = plainText.replace(/<ul[^>]*>/gi, '\n');
        plainText = plainText.replace(/<\/ul>/gi, '\n');
        plainText = plainText.replace(/<hr[^>]*>/gi, '\n\n─────────────────────────────\n\n');
        plainText = plainText.replace(/<strong[^>]*>/gi, '');
        plainText = plainText.replace(/<\/strong>/gi, '');
        
        // Remove all remaining HTML tags
        plainText = plainText.replace(/<[^>]*>/g, '');
        
        // Clean up extra whitespace and normalize line breaks
        plainText = plainText.replace(/\n\s*\n\s*\n/g, '\n\n');
        plainText = plainText.replace(/^\s+|\s+$/g, '');
        plainText = plainText.replace(/[ \t]+/g, ' ');
        
        return plainText;
      };

      // Ensure HTML content has proper structure and encoding
      // EmailJS templates should use {{html_message}} or {{html}} for HTML content
      const htmlEmailContent = emailContent.includes('<!DOCTYPE') || emailContent.includes('<html') 
        ? emailContent 
        : `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #000000; max-width: 600px; margin: 0 auto; padding: 20px;">
  ${emailContent}
</body>
</html>`;

      // Prepare template parameters
      // IMPORTANT: Your EmailJS template must use {{html_message}} or {{html}} instead of {{message}}
      // to render HTML links properly. If using {{message}}, it will show plain text URLs.
      const templateParams = {
        to_email: editableUserEmail.trim(),
        to_name: userName,
        subject: `Documents juridiques - ${denominationSociale}`,
        message: createPlainTextFallback(emailContent), // Plain text fallback (for clients that don't support HTML)
        html_message: htmlEmailContent, // HTML version - USE THIS in EmailJS template: {{html_message}}
        html: htmlEmailContent, // Alternative parameter name: {{html}}
        from_name: "Wintime",
        reply_to: "contact@wintime.ma"
      };

      console.log("Sending documents email with params:", templateParams);
      console.log("HTML message content:", emailContent);
      console.log("Plain text message content:", templateParams.message);
      console.log("─────────────────────────────");
      console.log("Formatted plain text preview:");
      console.log(templateParams.message);

      // Send email using EmailJS
      const result = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams,
        EMAILJS_PUBLIC_KEY
      );

      if (result.text === 'OK') {
        setEmailSent(true);
        setGenerateSuccess(`Email envoyé avec succès à ${editableUserEmail.trim()} avec tous les documents!`);
        setTimeout(() => {
          setEmailSent(false);
          setGenerateSuccess('');
        }, 5000);
      } else {
        throw new Error('Échec de l\'envoi de l\'email');
      }
    } catch (error: any) {
      console.error('Email sending error:', error);
      setError(`Erreur lors de l'envoi de l'email: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setSendingEmail(false);
    }
  };

  // Generate content for specific documents
  const renderDocumentTemplate = async (documentId: string, template: string) => {
    try {
      let processedContent = template;

      if (documentId === 'contrat_domiciliation' && !template) {
        // Special handling for domiciliation when no template is provided
        const domiciliationData = await fetchDomiciliationData();
        
        if (domiciliationData) {
          if (domiciliationData.domiciliation_trust_us) {
            // Display user information
            const { data: userData, error: userError } = await supabase
              .from('demandes')
              .select(`
                users!demandes_user_id_fkey (
                  first_name,
                  last_name,
                  email
                )
              `)
              .eq('id', demandeId)
              .single();

            if (!userError && userData) {
              const user = userData.users as any;
              processedContent = `
                <h2>Contrat de Domiciliation</h2>
                <p><strong>Client:</strong> ${user.first_name} ${user.last_name}</p>
                <p><strong>Email:</strong> ${user.email}</p>
                <p><strong>Service:</strong> Domiciliation entreprise</p>
                <p>Le client fait confiance à notre service de domiciliation...</p>
              `;
            }
          } else if (domiciliationData.domiciliation_file) {
            // Display file content or reference
            processedContent = `
              <h2>Contrat de Domiciliation</h2>
              <p><strong>Fichier fourni:</strong> ${domiciliationData.domiciliation_file}</p>
              <p>Contrat de domiciliation personnalisé fourni par le client.</p>
            `;
          }
        }
      } else if (template) {
        // For all documents with templates, process the template content
        
        // Step 1: Process duplication blocks first
        let templateWithDuplication = await processDuplicationBlocks(template);
        processedContent = templateWithDuplication;
        
        // Step 2: Extract database references and replace them (similar to renderTemplate)
        const references: TemplateReference[] = [];
        
        // Check for span-wrapped references
        const referenceRegex = /<span class="db-ref-column">\[([\w_]+)\.([\w_]+)\]<\/span>/g;
        let match;
        
        while ((match = referenceRegex.exec(templateWithDuplication)) !== null) {
          references.push({
            table: match[1],
            column: match[2]
          });
        }
        
        // Also check for simple [table.column] format without span wrapper
        const simpleReferenceRegex = /\[([\w_]+)\.([\w_]+)\]/g;
        let simpleMatch: RegExpExecArray | null;
        
        while ((simpleMatch = simpleReferenceRegex.exec(templateWithDuplication)) !== null) {
          // Only add if not already found in span format
          const exists = references.some(ref => ref.table === simpleMatch![1] && ref.column === simpleMatch![2]);
          if (!exists) {
            references.push({
              table: simpleMatch[1],
              column: simpleMatch[2]
            });
          }
        }
        
        // Build replacement values map
        const replacementValues = new Map<string, string>();
        
        // Handle denomination references
        if (references.some(ref => ref.table === 'denomination' && ref.column === 'denomination_sociale')) {
          try {
            const { data, error } = await supabase
              .from('denomination')
              .select('denomination_sociale')
              .eq('demande_id', demandeId)
              .single();
              
            if (!error && data) {
              replacementValues.set('denomination.denomination_sociale', data.denomination_sociale || '');
            }
          } catch (error) {
            console.warn('Could not fetch denomination:', error);
            replacementValues.set('denomination.denomination_sociale', '[Dénomination non disponible]');
          }
        }
        
        // Handle other references
        for (const ref of references) {
          if (ref.table === 'denomination') continue; // Already handled
          
          const key = `${ref.table}.${ref.column}`;
          
          if (ref.table === 'secteur_activite') {
            try {
              const { data: sectorData, error: sectorError } = await supabase
                .from('secteur_activite')
                .select(ref.column)
                .order('created_at', { ascending: false })
                .limit(1);
                
              if (!sectorError && sectorData && sectorData.length > 0) {
                replacementValues.set(key, sectorData[0][ref.column as keyof typeof sectorData[0]] as string || '');
              }
            } catch (error) {
              console.warn(`Could not fetch ${key}:`, error);
              replacementValues.set(key, `[${key} non disponible]`);
            }
          } else {
            // Handle different table types based on their structure
            if (ref.table === 'sasau_actionnaire' || 
                ref.table === 'sarlau_associe' || 
                ref.table === 'sas_personne_physique_actionnaires' ||
                ref.table === 'sas_personne_morale_actionnaires' ||
                ref.table === 'sarl_associe_personne_physique' ||
                ref.table === 'sarl_associe_personne_morale' ||
                ref.table === 'sasau_gerance_personne_physique' ||
                ref.table === 'sasau_gerance_personne_morale' ||
                ref.table === 'sarlau_gerance_gerants' ||
                ref.table === 'sarl_gerance_gerants' ||
                ref.table === 'sas_gerance_personnes_physiques' ||
                ref.table === 'sas_gerance_personnes_morales') {
              // These tables have demande_id as a foreign key, not as primary key
              try {
                console.log(`🔍 [renderDocumentTemplate] Fetching ${ref.table}.${ref.column} for demande_id: ${demandeId}`);
                
                // For gerance tables, we might need to join through their parent tables
                let query = supabase.from(ref.table).select(ref.column);
                
                if (ref.table.includes('_gerance_') && !ref.table.includes('sarlau_gerance_gerants')) {
                  // For sasau_gerance_personne_physique and sasau_gerance_personne_morale
                  // we need to join through sasau_gerance table
                  if (ref.table === 'sasau_gerance_personne_physique' || ref.table === 'sasau_gerance_personne_morale') {
                    const { data: geranceData, error: geranceError } = await supabase
                      .from('sasau_gerance')
                      .select('id')
                      .eq('demande_id', demandeId);
                      
                    if (geranceError || !geranceData || geranceData.length === 0) {
                      console.warn(`⚠️ [renderDocumentTemplate] No sasau_gerance found for demande_id: ${demandeId}`);
                      replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                      continue;
                    }
                    
                    query = query.eq('sasau_gerance_id', geranceData[0].id);
                  } else if (ref.table === 'sas_gerance_personnes_physiques' || ref.table === 'sas_gerance_personnes_morales') {
                    const { data: geranceData, error: geranceError } = await supabase
                      .from('sas_gerance')
                      .select('id')
                      .eq('demande_id', demandeId);
                      
                    if (geranceError || !geranceData || geranceData.length === 0) {
                      console.warn(`⚠️ [renderDocumentTemplate] No sas_gerance found for demande_id: ${demandeId}`);
                      replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                      continue;
                    }
                    
                    query = query.eq('sas_gerance_id', geranceData[0].id);
                  } else if (ref.table === 'sarl_gerance_gerants') {
                    const { data: geranceData, error: geranceError } = await supabase
                      .from('sarl_gerance')
                      .select('id')
                      .eq('demande_id', demandeId);
                      
                    if (geranceError || !geranceData || geranceData.length === 0) {
                      console.warn(`⚠️ [renderDocumentTemplate] No sarl_gerance found for demande_id: ${demandeId}`);
                      replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                      continue;
                    }
                    
                    query = query.eq('sarl_gerance_id', geranceData[0].id);
                  }
                } else if (ref.table === 'sarlau_gerance_gerants') {
                  // Special case for sarlau_gerance_gerants
                  const { data: geranceData, error: geranceError } = await supabase
                    .from('sarlau_gerance_associe')
                    .select('id')
                    .eq('demande_id', demandeId);
                    
                  if (geranceError || !geranceData || geranceData.length === 0) {
                    console.warn(`⚠️ [renderDocumentTemplate] No sarlau_gerance_associe found for demande_id: ${demandeId}`);
                    replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                    continue;
                  }
                  
                  query = query.eq('sarlau_gerance_id', geranceData[0].id);
                } else {
                  // Direct demande_id relationship
                  query = query.eq('demande_id', demandeId);
                }
                
                const { data, error } = await query
                  .order('created_at', { ascending: false })
                  .limit(1);
                  
                if (!error && data && data.length > 0) {
                  const value = data[0][ref.column as keyof typeof data[0]];
                  console.log(`✅ [renderDocumentTemplate] Found ${ref.table}.${ref.column}:`, value);
                  replacementValues.set(key, value as string || '');
                } else {
                  console.warn(`⚠️ [renderDocumentTemplate] No data found for ${ref.table}.${ref.column} with demande_id: ${demandeId}`);
                  replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                }
              } catch (error) {
                console.error(`💥 [renderDocumentTemplate] Error fetching ${ref.table}.${ref.column}:`, error);
                replacementValues.set(key, `[Erreur: ${ref.table}.${ref.column}]`);
              }
            } else {
              // For direct references to tables that use demande_id as primary key
              try {
                const { data, error } = await supabase
                  .from(ref.table)
                  .select(ref.column)
                  .eq('id', demandeId)
                  .single();
                  
                if (!error && data) {
                  replacementValues.set(key, data[ref.column as keyof typeof data] as string || '');
                }
              } catch (error) {
                console.warn(`Could not fetch ${key}:`, error);
                replacementValues.set(key, `[${key} non disponible]`);
              }
            }
          }
        }
        
        // Step 3: Replace all remaining references in the template
        for (const [key, value] of replacementValues.entries()) {
          const [table, column] = key.split('.');
          
          // Replace span-wrapped references
          const spanRegex = new RegExp(`<span class="db-ref-column">\\[${table}\\.${column}\\]<\\/span>`, 'g');
          processedContent = processedContent.replace(spanRegex, value);
          
          // Replace simple [table.column] references
          const simpleRegex = new RegExp(`\\[${table}\\.${column}\\]`, 'g');
          processedContent = processedContent.replace(simpleRegex, value);
        }
      }

      // Set the content and show in editor
      setDocumentContents(prev => ({
        ...prev,
        [documentId]: processedContent
      }));

      if (editorRef.current) {
        editorRef.current.setContent(processedContent);
      }
    } catch (error: any) {
      console.error('Error rendering document template:', error);
      setError(`Erreur lors du rendu du document: ${error.message}`);
    }
  };

  // Upload document file to storage
  const uploadDocumentFile = async (documentId: string) => {
    const document = documents.find(d => d.id === documentId);
    if (!document || !document.file) {
      setError('Aucun fichier sélectionné pour ce document');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      // Create a unique filename with timestamp
      const timestamp = Date.now();
      const cleanFileName = document.file.name.replace(/[^a-zA-Z0-9.]/g, '_');
      const fileName = `${documentId}_${timestamp}_${cleanFileName}`;
      const filePath = `documents/${demandeId}/${fileName}`;
      
      console.log(`📁 Uploading ${documentId} file to:`, filePath);
      
      // Upload file to Supabase storage
      const { data, error } = await supabase.storage
        .from('creation-documents')
        .upload(filePath, document.file, { 
          cacheControl: '3600',
          upsert: true 
        });
        
      if (error) {
        console.error('Storage upload error:', error);
        throw error;
      }
      
      console.log('✅ File uploaded successfully:', data);
      
      // Get public URL
      const { data: publicUrlData } = supabase.storage
        .from('creation-documents')
        .getPublicUrl(filePath);
        
      const publicUrl = publicUrlData.publicUrl;
      console.log('📄 Generated public URL:', publicUrl);
      
      // Update document state with URL and mark as generated
      setDocuments(prev => prev.map(doc => 
        doc.id === documentId 
          ? { 
              ...doc, 
              url: publicUrl,
              isGenerated: true,
              contentPreview: `Fichier téléchargé: ${doc.file?.name || 'Document'}`
            }
          : doc
      ));
      
      // Save URL to database immediately
      await saveDocumentUrlToDatabase(documentId, publicUrl);
      
      // Show success message
      const documentName = document.name;
      setGenerateSuccess(`Fichier ${documentName} téléchargé et sauvegardé avec succès!`);
      setTimeout(() => setGenerateSuccess(''), 5000);
      
      console.log(`✅ ${documentId} file upload and database save completed`);
      
    } catch (error: any) {
      console.error(`❌ Error uploading ${documentId} file:`, error);
      setError(`Erreur lors du téléchargement de ${document.name}: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Display document content in editor
  const displayDocument = async (documentId: string) => {
    try {
      setLoading(true);
      setActiveDocument(documentId);

      const document = documents.find(d => d.id === documentId);
      
      // Check if we already have content for this document that should be displayed
      const existingContent = documentContents[documentId];
      if (existingContent && existingContent.trim() !== '' && existingContent !== '<p></p>' && existingContent !== '<p><br></p>') {
        // We have existing content, just display it and mark as generated if not already
        if (!document?.isGenerated) {
          setDocuments(prev => prev.map(doc => 
            doc.id === documentId 
              ? { 
                  ...doc, 
                  isGenerated: true,
                  contentPreview: doc.contentPreview || `Contenu ${doc.name}`
                }
              : doc
          ));
        }

        if (editorRef.current) {
          editorRef.current.setContent(existingContent);
        }
        setLoading(false);
        return;
      }
      
      if (documentId === 'statuts') {
        // For statuts: if demande is a SARL, use the SARL statuts template;
        // otherwise keep existing SAS/SASAU behavior from JSON template.
        const fj = (formeJuridique || '').toUpperCase();
        if (fj === 'SARL') {
          // Inject capital social (chiffres + lettres) before sending to renderTemplate
          let filledTemplate = STATUTS_SARL_TEMPLATE;
          if (capitalSocial !== null) {
            const chiffres = String(capitalSocial);
            filledTemplate = filledTemplate
              .replace(/\{Montant du capital chiffres\}/g, chiffres)
              .replace(/\{ Montant du capital en chiffres\}/g, chiffres);
            
            // Calculate number of parts: capital / 100 with 2 decimals
            const nombreParts = capitalSocial / 100;
            const nombrePartsChiffres = nombreParts.toFixed(2);
            const nombrePartsLettres = numberToFrenchWords(nombreParts);
            
            filledTemplate = filledTemplate
              .replace(/\{Le montant du capital divisé par 100 en chiffres\}/g, nombrePartsChiffres)
              .replace(/\{Le montant du capital divisé par 100 en lettres\}/g, nombrePartsLettres);
          }
          if (capitalSocialLetters) {
            filledTemplate = filledTemplate
              .replace(/\{Montant du capital en lettres\}/g, capitalSocialLetters)
              .replace(/\{ Montant du capital en lettres\}/g, capitalSocialLetters);
          }
          await renderTemplate(filledTemplate);
        } else {
        const jsonContent = (pvSasauTemplate as any).content || '';
        await renderTemplate(jsonContent);
        }
      } else if (documentId === 'pv_sas_sasau') {
        // For PV: only display for SAS/SASAU demandes
        const fj = (formeJuridique || '').toUpperCase();
        if (fj === 'SAS' || fj === 'SASAU') {
          // Use the PV SASAU template
          const jsonContent = (pvSasauTemplate as any).content || '';
          await renderTemplate(jsonContent);
        } else {
          // For SARL/SARLAU, show message that PV is not applicable
          const content = '<h2>Procès-Verbal (SAS ou SAS AU)</h2><p>Ce document n\'est pas applicable pour les sociétés de type SARL ou SARL AU.</p>';
          setDocumentContents(prev => ({
            ...prev,
            [documentId]: content
          }));
          if (editorRef.current) {
            editorRef.current.setContent(content);
          }
        }
      } else if (documentId === 'mandat') {
        // For Mandat: display for all legal forms
        await renderTemplate(MANDAT_TEMPLATE);
      } else if (documentId === 'email_documents') {
        // Generate email template with document links
        const emailTemplate = await generateEmailTemplate();
        setDocumentContents(prev => ({
          ...prev,
          [documentId]: emailTemplate
        }));

        // Mark email as generated
        setDocuments(prev => prev.map(doc => 
          doc.id === documentId 
            ? { 
                ...doc, 
                isGenerated: true,
                contentPreview: 'Email avec liens des documents'
              }
            : doc
        ));

        if (editorRef.current) {
          editorRef.current.setContent(emailTemplate);
        }
      } else if (document && document.useTemplate && document.selectedTemplate) {
        // Use selected template for other documents
        const template = availableTemplates.find(t => t.id === document.selectedTemplate);
        if (template) {
          await renderDocumentTemplate(documentId, template.content);
        } else {
          setError('Template sélectionné introuvable');
        }
      } else if (documentId === 'contrat_domiciliation') {
        // For domiciliation without template, show domiciliation data
        await renderDocumentTemplate(documentId, '');
      } else {
        // For other documents without template, show placeholder content
        const content = documentId === 'pv_sas_sasau' 
          ? '<h2>Procès-Verbal (SAS ou SAS AU)</h2><p>Veuillez sélectionner un template ou télécharger un fichier pour afficher le contenu.</p>'
          : '<h2>Mandat</h2><p>Veuillez sélectionner un template ou télécharger un fichier pour afficher le contenu.</p>';
        
        setDocumentContents(prev => ({
          ...prev,
          [documentId]: content
        }));

        // Don't mark placeholder content as generated
        if (editorRef.current) {
          editorRef.current.setContent(content);
        }
      }
    } catch (error: any) {
      setError(`Erreur lors de l'affichage du document: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Convert HTML to plain text for Word generation
  const htmlToPlainText = (html: string): string => {
    let text = html;

    // Decode common HTML entities so the Word document shows proper characters
    text = text.replace(/&nbsp;/g, ' ');
    text = text.replace(/&amp;/g, '&');
    text = text.replace(/&quot;/g, '"');
    text = text.replace(/&apos;/g, "'");
    text = text.replace(/&#39;/g, "'");
    text = text.replace(/&rsquo;/g, "'");
    text = text.replace(/&lsquo;/g, "'");
    text = text.replace(/&ldquo;/g, '"');
    text = text.replace(/&rdquo;/g, '"');
    text = text.replace(/&eacute;/g, 'é');
    text = text.replace(/&egrave;/g, 'è');
    text = text.replace(/&ecirc;/g, 'ê');
    text = text.replace(/&euml;/g, 'ë');
    text = text.replace(/&agrave;/g, 'à');
    text = text.replace(/&acirc;/g, 'â');
    text = text.replace(/&ccedil;/g, 'ç');
    text = text.replace(/&ocirc;/g, 'ô');
    text = text.replace(/&iuml;/g, 'ï');
    text = text.replace(/&ucirc;/g, 'û');
    text = text.replace(/&ugrave;/g, 'ù');

    // Replace common HTML tags with plain text equivalents
    text = text.replace(/<h[1-6][^>]*>/gi, '\n\n');
    text = text.replace(/<\/h[1-6]>/gi, '\n');
    text = text.replace(/<p[^>]*>/gi, '\n');
    text = text.replace(/<\/p>/gi, '\n');
    text = text.replace(/<br[^>]*>/gi, '\n');
    text = text.replace(/<li[^>]*>/gi, '\n• ');
    text = text.replace(/<\/li>/gi, '');
    text = text.replace(/<ul[^>]*>/gi, '\n');
    text = text.replace(/<\/ul>/gi, '\n');
    text = text.replace(/<ol[^>]*>/gi, '\n');
    text = text.replace(/<\/ol>/gi, '\n');
    text = text.replace(/<strong[^>]*>/gi, '');
    text = text.replace(/<\/strong>/gi, '');
    text = text.replace(/<em[^>]*>/gi, '');
    text = text.replace(/<\/em>/gi, '');
    text = text.replace(/<b[^>]*>/gi, '');
    text = text.replace(/<\/b>/gi, '');
    text = text.replace(/<i[^>]*>/gi, '');
    text = text.replace(/<\/i>/gi, '');
    
    // Remove all remaining HTML tags
    text = text.replace(/<[^>]*>/g, '');
    
    // Clean up extra whitespace and normalize line breaks
    text = text.replace(/\n\s*\n\s*\n/g, '\n\n'); // Replace triple+ line breaks with double
    text = text.replace(/^\s+|\s+$/g, ''); // Trim start and end
    text = text.replace(/[ \t]+/g, ' '); // Replace multiple spaces/tabs with single space
    
    return text;
  };

  // Generate Word document
  const generateWordDocument = async (documentId: string) => {
    // Get content from the active editor or stored content
    let content = '';
    
    if (activeDocument === documentId && editorRef.current) {
      content = editorRef.current.getContent();
    } else {
      content = documentContents[documentId] || '';
    }
    
    if (!content || content.trim() === '' || content.trim() === '<p></p>' || content.trim() === '<p><br></p>') {
      setError('Impossible de générer le document Word : veuillez d\'abord générer ou afficher le contenu du document');
      return;
    }

    try {
      setGeneratingWord(true);
      setError('');

      // Get the document name for filename
      const documentName = documents.find(d => d.id === documentId)?.name || documentId;
      const cleanFileName = documentName.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
      const filename = `${cleanFileName}_${Date.now()}.docx`;

      // Convert HTML content to plain text
      const plainTextContent = htmlToPlainText(content);
      
      // Split content into paragraphs
      const paragraphs = plainTextContent.split('\n').filter(p => p.trim() !== '');
      
      // Create Word document
      const doc = new Document({
        sections: [{
          properties: {},
          children: paragraphs.map(paragraph => {
            const trimmedParagraph = paragraph.trim();
            
            // Check if it's a heading (you can customize this logic)
            if (trimmedParagraph.length < 100 && !trimmedParagraph.includes('.') && !trimmedParagraph.startsWith('•')) {
              return new Paragraph({
                children: [new TextRun({ text: trimmedParagraph, bold: true, size: 28 })],
                heading: HeadingLevel.HEADING_2,
                spacing: { after: 200, before: 200 }
              });
            } else {
              return new Paragraph({
                children: [new TextRun({ text: trimmedParagraph, size: 24 })],
                spacing: { after: 120 }
              });
            }
          })
        }]
      });
      
      // Generate and download the document
      const buffer = await Packer.toBlob(doc);
      
      // Create a file object from the blob
      const file = new File([buffer], filename, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      
      // Upload the Word document to Supabase Storage
      const wordPath = `documents/${demandeId}/${filename}`;
      const { error } = await supabase.storage
        .from('creation-documents')
        .upload(wordPath, file, {
          cacheControl: '3600',
          upsert: true
        });
      
      if (error) {
        throw new Error(`Erreur lors de l'upload du document Word: ${error.message}`);
      }
      
      // Generate a public URL for the uploaded file
      const { data: publicUrlData } = supabase.storage
        .from('creation-documents')
        .getPublicUrl(wordPath);
      
      const publicUrl = publicUrlData.publicUrl;
      
      console.log("Document Word généré et téléchargé avec succès:", publicUrl);

      // Update our additional state
      setDocuments(prev => prev.map(doc => 
        doc.id === documentId ? { ...doc, url: publicUrl } : doc
      ));
      setGenerateSuccess(`Document Word généré avec succès pour ${documentName}!`);
      setTimeout(() => setGenerateSuccess(''), 5000);

      // Save URL to database immediately
      await saveDocumentUrlToDatabase(documentId, publicUrl);
      
      // Also trigger local download
      saveAs(buffer, filename);

    } catch (error: any) {
      console.error('Word generation error:', error);
      setError(`Erreur lors de la génération du document Word: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setGeneratingWord(false);
    }
  };

  // Show generation modal
  const showGenerationOptions = (documentId: string) => {
    setSelectedDocumentForGeneration(documentId);
    setShowGenerationModal(true);
  };

  // Generate PDF for any document (improved approach)
  const generateExactPdf = async (documentId: string) => {
    // Get content from the active editor or stored content
    let content = '';
    
    if (activeDocument === documentId && editorRef.current) {
      content = editorRef.current.getContent();
    } else {
      content = documentContents[documentId] || '';
    }
    
    if (!content || content.trim() === '' || content.trim() === '<p></p>' || content.trim() === '<p><br></p>') {
      setError('Impossible de générer le PDF : veuillez d\'abord générer ou afficher le contenu du document');
      return;
    }

    try {
      setGeneratingPdf(true);
      setError('');

      // Get the document name for filename
      const documentName = documents.find(d => d.id === documentId)?.name || documentId;
      const cleanFileName = documentName.replace(/[^a-zA-Z0-9\s]/g, '').replace(/\s+/g, '_');
      const filename = `${cleanFileName}_${Date.now()}.pdf`;

      // Make sure we have a container to render the content
      if (!contentRef.current) {
        console.error("Content reference not available");
        return;
      }

      // Set the content to generate and add padding so first/last lines are not cut in PDF
      contentRef.current.style.padding = '20mm 15mm';
      contentRef.current.style.backgroundColor = '#ffffff';
      contentRef.current.innerHTML = DOMPurify.sanitize(content);

      // Configure PDF options with improved formatting and safer page margins
      const options = {
        // [top, right, bottom, left] margins in mm
        margin: [25, 15, 25, 15],
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          scrollX: 0,
          scrollY: 0,
          windowWidth: 1200,
          windowHeight: 1600
        },
        jsPDF: { 
          unit: 'mm', 
          format: 'a4', 
          orientation: 'portrait',
          compress: true
        },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
      };

      // Generate the PDF (EXACT as reference file)
      const pdfBlob = await html2pdf()
        .from(contentRef.current)
        .set(options)
        .outputPdf('blob');

      // Create a file object from the blob (EXACT as reference file)
      const file = new File([pdfBlob], filename, { type: 'application/pdf' });
      
      // Upload the PDF to Supabase Storage (EXACT as reference file)
      const pdfPath = `documents/${demandeId}/${filename}`;
      const { error } = await supabase.storage
        .from('creation-documents')
        .upload(pdfPath, file, {
          cacheControl: '3600',
          upsert: true
        });
      
      if (error) {
        throw new Error(`Erreur lors de l'upload du PDF: ${error.message}`);
      }
      
      // Generate a public URL for the uploaded file (EXACT as reference file)
      const { data: publicUrlData } = supabase.storage
        .from('creation-documents')
        .getPublicUrl(pdfPath);
      
      const publicUrl = publicUrlData.publicUrl;
      
      // Save the public URL (EXACT as reference file)
      setPdfUrl(publicUrl);

      console.log("PDF généré et téléchargé avec succès:", publicUrl);

      // Update our additional state
      setDocuments(prev => prev.map(doc => 
        doc.id === documentId ? { ...doc, url: publicUrl } : doc
      ));
      setLastGeneratedPdfUrl(publicUrl);
      setGenerateSuccess(`PDF généré avec succès pour ${documentName}!`);
      setTimeout(() => setGenerateSuccess(''), 5000);

      // Save URL to database immediately
      await saveDocumentUrlToDatabase(documentId, publicUrl);

    } catch (error: any) {
      console.error('PDF generation error:', error);
      setError(`Erreur lors de la génération du PDF: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setGeneratingPdf(false);
    }
  };



  // Process duplication blocks in template
  const processDuplicationBlocks = async (template: string): Promise<string> => {
    // Find all [dup:table_name] or [dup:table_name WHERE condition] blocks
    const dupRegex = /\[dup:([^\]]+)\](.*?)\[\/dup\]/gs;
    let processedContent = template;
    let match;
    
    while ((match = dupRegex.exec(template)) !== null) {
      const dupExpression = match[1];
      const blockContent = match[2];
      const fullMatch = match[0];
      
      // Parse table name and condition
      let tableName = dupExpression;
      let condition: { field: string; value: boolean } | null = null;
      
      // Check for WHERE clause: [dup:table_name WHERE is_president] or [dup:table_name WHERE is_gerant]
      const whereMatch = dupExpression.match(/^(\w+)\s+WHERE\s+(is_president|is_gerant)$/i);
      if (whereMatch) {
        tableName = whereMatch[1];
        condition = {
          field: whereMatch[2].toLowerCase(),
          value: true
        };
      }
      
      console.log(`🔄 Processing duplication block for table: ${tableName}${condition ? ` WHERE ${condition.field}=true` : ''}`);
      
      try {
        // Fetch all records for this table
        let records: any[] = [];
        
        // Special case: gerants_all - fetch gérants based on forme juridique
        if (tableName === 'gerants_all') {
          const fj = (formeJuridique || '').toUpperCase();
          
          if (fj === 'SARL') {
            // Fetch from sarl_gerance_gerants
            const { data: geranceData } = await supabase
              .from('sarl_gerance')
              .select('id')
              .eq('demande_id', demandeId);
              
            if (geranceData && geranceData.length > 0) {
              const { data: recordsData } = await supabase
                .from('sarl_gerance_gerants')
                .select('*')
                .eq('sarl_gerance_id', geranceData[0].id)
                .order('created_at', { ascending: true });
              records = recordsData || [];
            }
          } else if (fj === 'SARLAU') {
            // Fetch from sarlau_gerance_gerants
            const { data: geranceData } = await supabase
              .from('sarlau_gerance_associe')
              .select('id')
              .eq('demande_id', demandeId);
              
            if (geranceData && geranceData.length > 0) {
              const { data: recordsData } = await supabase
                .from('sarlau_gerance_gerants')
                .select('*')
                .eq('sarlau_gerance_id', geranceData[0].id)
                .order('created_at', { ascending: true });
              records = recordsData || [];
            }
          } else if (fj === 'SAS') {
            // Fetch from sas_gerance_personnes_physiques
            const { data: geranceData } = await supabase
              .from('sas_gerance')
              .select('id')
              .eq('demande_id', demandeId);
              
            if (geranceData && geranceData.length > 0) {
              const { data: recordsData } = await supabase
                .from('sas_gerance_personnes_physiques')
                .select('*')
                .eq('sas_gerance_id', geranceData[0].id)
                .order('created_at', { ascending: true });
              records = recordsData || [];
            }
          } else if (fj === 'SASAU') {
            // Fetch from sasau_gerance_personne_physique
            const { data: geranceData } = await supabase
              .from('sasau_gerance')
              .select('id')
              .eq('demande_id', demandeId);
              
            if (geranceData && geranceData.length > 0) {
              const { data: recordsData } = await supabase
                .from('sasau_gerance_personne_physique')
                .select('*')
                .eq('sasau_gerance_id', geranceData[0].id)
                .order('created_at', { ascending: true });
              records = recordsData || [];
            }
          }
        }
        // Special case: associes_actionnaires_all - fetch associés/actionnaires based on forme juridique
        else if (tableName === 'associes_actionnaires_all') {
          const fj = (formeJuridique || '').toUpperCase();
          
          if (fj === 'SARL') {
            // Fetch from sarl_associe_personne_physique
            const { data: recordsData } = await supabase
              .from('sarl_associe_personne_physique')
              .select('*')
              .eq('demande_id', demandeId)
              .order('created_at', { ascending: true });
            records = recordsData || [];
          } else if (fj === 'SARLAU') {
            // Fetch from sarlau_associe
            const { data: recordsData } = await supabase
              .from('sarlau_associe')
              .select('*')
              .eq('demande_id', demandeId)
              .order('created_at', { ascending: true });
            records = recordsData || [];
          } else if (fj === 'SAS') {
            // Fetch from sas_personne_physique_actionnaires
            const { data: recordsData } = await supabase
              .from('sas_personne_physique_actionnaires')
              .select('*')
              .eq('demande_id', demandeId)
              .order('created_at', { ascending: true });
            records = recordsData || [];
          } else if (fj === 'SASAU') {
            // Fetch from sasau_actionnaire
            const { data: recordsData } = await supabase
              .from('sasau_actionnaire')
              .select('*')
              .eq('demande_id', demandeId)
              .order('created_at', { ascending: true });
            records = recordsData || [];
          }
        }
        // Handle different table structures
        else if (tableName === 'sasau_gerance_personne_physique' || tableName === 'sasau_gerance_personne_morale') {
          // Need to join through sasau_gerance table
          const { data: geranceData } = await supabase
            .from('sasau_gerance')
            .select('id')
            .eq('demande_id', demandeId);
            
          if (geranceData && geranceData.length > 0) {
            let query = supabase
              .from(tableName)
              .select('*')
              .eq('sasau_gerance_id', geranceData[0].id);
            
            // Apply condition filter if specified
            if (condition) {
              // Handle different column names for is_president in different tables
              if (condition.field === 'is_president') {
                if (tableName === 'sasau_gerance_personne_morale') {
                  // This table uses 'est_president' instead of 'is_president'
                  query = query.eq('est_president', condition.value);
                } else {
                  query = query.eq('is_president', condition.value);
                }
              } else if (condition.field === 'is_gerant') {
                query = query.eq('is_gerant', condition.value);
              }
            }
            
            const { data: recordsData } = await query.order('created_at', { ascending: true });
            records = recordsData || [];
          }
        } else if (tableName === 'sarlau_gerance_gerants') {
          // Need to join through sarlau_gerance_associe table
          const { data: geranceData } = await supabase
            .from('sarlau_gerance_associe')
            .select('id')
            .eq('demande_id', demandeId);
            
          if (geranceData && geranceData.length > 0) {
            let query = supabase
              .from(tableName)
              .select('*')
              .eq('sarlau_gerance_id', geranceData[0].id);
            
            // Apply condition filter if specified
            if (condition) {
              if (condition.field === 'is_president') {
                query = query.eq('is_president', condition.value);
              } else if (condition.field === 'is_gerant') {
                query = query.eq('is_gerant', condition.value);
              }
            }
            
            const { data: recordsData } = await query.order('created_at', { ascending: true });
            records = recordsData || [];
          }
        } else if (tableName === 'sarl_gerance_gerants') {
          // Need to join through sarl_gerance table
          const { data: geranceData } = await supabase
            .from('sarl_gerance')
            .select('id')
            .eq('demande_id', demandeId);
            
          if (geranceData && geranceData.length > 0) {
            let query = supabase
              .from(tableName)
              .select('*')
              .eq('sarl_gerance_id', geranceData[0].id);
            
            // Apply condition filter if specified
            if (condition) {
              if (condition.field === 'is_president') {
                query = query.eq('is_president', condition.value);
              } else if (condition.field === 'is_gerant') {
                query = query.eq('is_gerant', condition.value);
              }
            }
            
            const { data: recordsData } = await query.order('created_at', { ascending: true });
            records = recordsData || [];
          }
        } else if (tableName === 'sas_gerance_personnes_physiques' || tableName === 'sas_gerance_personnes_morales') {
          // Need to join through sas_gerance table
          const { data: geranceData } = await supabase
            .from('sas_gerance')
            .select('id')
            .eq('demande_id', demandeId);
            
          if (geranceData && geranceData.length > 0) {
            let query = supabase
              .from(tableName)
              .select('*')
              .eq('sas_gerance_id', geranceData[0].id);
            
            // Apply condition filter if specified
            if (condition) {
              if (condition.field === 'is_president') {
                query = query.eq('is_president', condition.value);
              } else if (condition.field === 'is_gerant') {
                query = query.eq('is_gerant', condition.value);
              }
            }
            
            const { data: recordsData } = await query.order('created_at', { ascending: true });
            records = recordsData || [];
          }
        } else {
          // Direct demande_id relationship
          let query = supabase
            .from(tableName)
            .select('*')
            .eq('demande_id', demandeId);
          
          // Apply condition filter if specified
          if (condition) {
            if (condition.field === 'is_president') {
              query = query.eq('is_president', condition.value);
            } else if (condition.field === 'is_gerant') {
              query = query.eq('is_gerant', condition.value);
            }
          }
          
          const { data: recordsData } = await query.order('created_at', { ascending: true });
          records = recordsData || [];
        }
        
        const conditionStr = condition ? ` WHERE ${condition.field}=true` : '';
        console.log(`📊 Found ${records.length} records for ${tableName}${conditionStr}:`, records);
        
        // Generate duplicated content for each record
        let duplicatedContent = '';
        
        if (records.length === 0) {
          const noRecordsMessage = condition 
            ? `Aucun enregistrement trouvé pour ${tableName} avec ${condition.field}=true`
            : `Aucun enregistrement trouvé pour ${tableName}`;
          duplicatedContent = `<!-- ${noRecordsMessage} -->`;
        } else {
          records.forEach((record, index) => {
            let recordContent = blockContent;
            
            // Replace all [table.column] references in this block with values from current record
            const recordReferences = recordContent.match(/\[([^.\]]+)\.([^\]]+)\]/g) || [];
            
            recordReferences.forEach(ref => {
              const refMatch = ref.match(/\[([^.\]]+)\.([^\]]+)\]/);
              if (refMatch && refMatch[1] === tableName) {
                const columnName = refMatch[2];
                const value = record[columnName] || `[${tableName}.${columnName} non disponible]`;
                
                // Replace both span-wrapped and simple references
                const spanRegex = new RegExp(`<span class="db-ref-column">\\[${tableName}\\.${columnName}\\]<\\/span>`, 'g');
                const simpleRegex = new RegExp(`\\[${tableName}\\.${columnName}\\]`, 'g');
                
                recordContent = recordContent.replace(spanRegex, value);
                recordContent = recordContent.replace(simpleRegex, value);
              }
            });
            
            // Handle calculated placeholders for SARL associates
            if (tableName === 'sarl_associe_personne_physique' && capitalSocial !== null) {
              // Calculate associate's contribution based on their percentage
              const pourcentage = parseFloat(record.pourcentage) || 0;
              const quotePartCapital = (capitalSocial * pourcentage) / 100;
              const quotePartCapitalChiffres = quotePartCapital.toFixed(2);
              const quotePartCapitalLettres = numberToFrenchWords(quotePartCapital);
              
              // Calculate number of parts for this associate
              const nombrePartsAssocie = quotePartCapital / 100;
              const nombrePartsAssocieChiffres = nombrePartsAssocie.toFixed(2);
              const nombrePartsAssocieLettres = numberToFrenchWords(nombrePartsAssocie);
              
              // Replace associate-specific placeholders
              recordContent = recordContent
                .replace(/\{Montant quote part du capital en chiffres ASSOCIE\}/g, quotePartCapitalChiffres)
                .replace(/\{Montant du quote part du capital en chiffres ASSOCIE\}/g, quotePartCapitalChiffres)
                .replace(/\{ Montant du quote part du capital en chiffres ASSOCIE\}/g, quotePartCapitalChiffres)
                .replace(/\{Montant quote part du capital en lettres ASSOCIE\}/g, quotePartCapitalLettres)
                .replace(/\{ Montant quote part du capital en lettres ASSOCIE\}/g, quotePartCapitalLettres);
              
              // Also replace the parts placeholders if they exist in this block
              recordContent = recordContent
                .replace(/\{Le montant du capital divisé par 100 en chiffres\}/g, nombrePartsAssocieChiffres)
                .replace(/\{Le montant du capital divisé par 100 en lettres\}/g, nombrePartsAssocieLettres);
            }
            
            // Add numbering for multiple records
            if (records.length > 1) {
              recordContent = recordContent.replace(/^/, `<div data-record-index="${index + 1}">`);
              recordContent = recordContent.replace(/$/, `</div>`);
            }
            
            duplicatedContent += recordContent;
            
            // Add separator between records (except for the last one)
            if (index < records.length - 1) {
              duplicatedContent += '\n\n';
            }
          });
        }
        
        // Replace the entire [dup:table][/dup] block with duplicated content
        processedContent = processedContent.replace(fullMatch, duplicatedContent);
        
        console.log(`✅ Duplicated content for ${tableName}${conditionStr} (${records.length} records)`);
        
      } catch (error) {
        const conditionStr = condition ? ` WHERE ${condition.field}=true` : '';
        console.error(`❌ Error processing duplication for ${tableName}${conditionStr}:`, error);
        // Replace with error message
        const errorContent = `<!-- Erreur lors du traitement de ${tableName}: ${error} -->`;
        processedContent = processedContent.replace(fullMatch, errorContent);
      }
    }
    
    return processedContent;
  };

  // Parse the template and replace database references with actual values
  const renderTemplate = async (templateOverride?: string) => {
    try {
      setLoading(true);
      setError('');

      const templateSource = templateOverride ?? statutsTemplate;

      console.log("Template content:", templateSource.substring(0, 200) + "...");
      
      // Step 1: Process duplication blocks first
      let processedTemplate = await processDuplicationBlocks(templateSource);
      
      // Step 2: Extract remaining database references from the processed template
      const references: TemplateReference[] = [];
      // New regex to match [table.column] format inside spans with class="db-ref-column"
      const referenceRegex = /<span class="db-ref-column">\[([\w_]+)\.([\w_]+)\]<\/span>/g;
      let match;
      
      while ((match = referenceRegex.exec(processedTemplate)) !== null) {
        console.log("Found reference:", match[1], match[2]);
        references.push({
          table: match[1],
          column: match[2]
        });
      }
      
      // Also check for simple [table.column] format without span wrapper
      const simpleReferenceRegex = /\[([\w_]+)\.([\w_]+)\]/g;
      let simpleMatch: RegExpExecArray | null;
      
      while ((simpleMatch = simpleReferenceRegex.exec(processedTemplate)) !== null) {
        console.log("Found simple reference:", simpleMatch[1], simpleMatch[2]);
        // Only add if not already found in span format
        const exists = references.some(ref => ref.table === simpleMatch![1] && ref.column === simpleMatch![2]);
        if (!exists) {
          references.push({
            table: simpleMatch[1],
            column: simpleMatch[2]
          });
        }
      }
      
      console.log("Extracted references:", references);
      
      // Create a map to store unique table-column combinations to avoid duplicate queries
      const uniqueReferences = new Map<string, TemplateReference>();
      
      references.forEach(ref => {
        const key = `${ref.table}.${ref.column}`;
        if (!uniqueReferences.has(key)) {
          uniqueReferences.set(key, ref);
        }
      });
      
      // Build a map of table-column-value for replacement
      const replacementValues = new Map<string, string>();
      
      // Special case for denomination table which needs demande_id
      if (uniqueReferences.has('denomination.denomination_sociale')) {
        try {
          const { data, error } = await supabase
            .from('denomination')
            .select('denomination_sociale')
            .eq('demande_id', demandeId)
            .single();
            
          if (!error && data) {
            replacementValues.set('denomination.denomination_sociale', data.denomination_sociale || '');
          } else {
            console.warn('Could not fetch denomination.denomination_sociale:', error);
            replacementValues.set('denomination.denomination_sociale', '[Dénomination non disponible]');
          }
        } catch (error) {
          console.error('Error fetching denomination:', error);
          replacementValues.set('denomination.denomination_sociale', '[Erreur: Dénomination]');
        }
      }
      
      // Fetch data for each reference
      for (const [key, ref] of uniqueReferences.entries()) {
        // Skip denomination which we already handled
        if (ref.table === 'denomination') continue;
        
        // Handle special case for joined tables
        if (ref.table === 'secteur_activite') {
          try {
            // Simply get the value directly from the secteur_activite table
            const { data: sectorData, error: sectorError } = await supabase
              .from('secteur_activite')
              .select(ref.column)
              .order('created_at', { ascending: false })
              .limit(1);
              
            if (!sectorError && sectorData && sectorData.length > 0) {
              replacementValues.set(key, sectorData[0][ref.column as keyof typeof sectorData[0]] as string || '');
            } else {
              console.warn('Could not find secteur_activite data:', sectorError);
              replacementValues.set(key, '[Secteur d\'activité non spécifié]');
            }
          } catch (error) {
            console.error('Error fetching secteur_activite:', error);
            replacementValues.set(key, '[Erreur: Secteur d\'activité]');
          }
        } else {
          // Handle different table types based on their structure
          if (ref.table === 'sasau_actionnaire' || 
              ref.table === 'sarlau_associe' || 
              ref.table === 'sas_personne_physique_actionnaires' ||
              ref.table === 'sas_personne_morale_actionnaires' ||
              ref.table === 'sarl_associe_personne_physique' ||
              ref.table === 'sarl_associe_personne_morale' ||
              ref.table === 'sasau_gerance_personne_physique' ||
              ref.table === 'sasau_gerance_personne_morale' ||
              ref.table === 'sarlau_gerance_gerants' ||
              ref.table === 'sarl_gerance_gerants' ||
              ref.table === 'sas_gerance_personnes_physiques' ||
              ref.table === 'sas_gerance_personnes_morales') {
            // These tables have demande_id as a foreign key, not as primary key
            try {
              console.log(`🔍 Fetching ${ref.table}.${ref.column} for demande_id: ${demandeId}`);
              
              // For gerance tables, we might need to join through their parent tables
              let query = supabase.from(ref.table).select(ref.column);
              
              if (ref.table.includes('_gerance_') && !ref.table.includes('sarlau_gerance_gerants')) {
                // For sasau_gerance_personne_physique and sasau_gerance_personne_morale
                // we need to join through sasau_gerance table
                if (ref.table === 'sasau_gerance_personne_physique' || ref.table === 'sasau_gerance_personne_morale') {
                  const { data: geranceData, error: geranceError } = await supabase
                    .from('sasau_gerance')
                    .select('id')
                    .eq('demande_id', demandeId);
                    
                  if (geranceError || !geranceData || geranceData.length === 0) {
                    console.warn(`⚠️ No sasau_gerance found for demande_id: ${demandeId}`);
                    replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                    continue;
                  }
                  
                  query = query.eq('sasau_gerance_id', geranceData[0].id);
                } else if (ref.table === 'sas_gerance_personnes_physiques' || ref.table === 'sas_gerance_personnes_morales') {
                  const { data: geranceData, error: geranceError } = await supabase
                    .from('sas_gerance')
                    .select('id')
                    .eq('demande_id', demandeId);
                    
                  if (geranceError || !geranceData || geranceData.length === 0) {
                    console.warn(`⚠️ No sas_gerance found for demande_id: ${demandeId}`);
                    replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                    continue;
                  }
                  
                  query = query.eq('sas_gerance_id', geranceData[0].id);
                } else if (ref.table === 'sarl_gerance_gerants') {
                  const { data: geranceData, error: geranceError } = await supabase
                    .from('sarl_gerance')
                    .select('id')
                    .eq('demande_id', demandeId);
                    
                  if (geranceError || !geranceData || geranceData.length === 0) {
                    console.warn(`⚠️ No sarl_gerance found for demande_id: ${demandeId}`);
                    replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                    continue;
                  }
                  
                  query = query.eq('sarl_gerance_id', geranceData[0].id);
                }
              } else if (ref.table === 'sarlau_gerance_gerants') {
                // Special case for sarlau_gerance_gerants
                const { data: geranceData, error: geranceError } = await supabase
                  .from('sarlau_gerance_associe')
                  .select('id')
                  .eq('demande_id', demandeId);
                  
                if (geranceError || !geranceData || geranceData.length === 0) {
                  console.warn(`⚠️ No sarlau_gerance_associe found for demande_id: ${demandeId}`);
                  replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
                  continue;
                }
                
                query = query.eq('sarlau_gerance_id', geranceData[0].id);
              } else {
                // Direct demande_id relationship
                query = query.eq('demande_id', demandeId);
              }
              
              const { data, error } = await query
                .order('created_at', { ascending: false })
                .limit(1);
                
              if (error) {
                console.warn(`❌ Could not fetch ${ref.table}.${ref.column}:`, error);
                replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
              } else if (data && data.length > 0) {
                const value = data[0][ref.column as keyof typeof data[0]];
                console.log(`✅ Found ${ref.table}.${ref.column}:`, value);
                replacementValues.set(key, value as string || '');
              } else {
                console.warn(`⚠️ No data found for ${ref.table}.${ref.column} with demande_id: ${demandeId}`);
                replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
              }
            } catch (error) {
              console.error(`💥 Error fetching ${ref.table}.${ref.column}:`, error);
              replacementValues.set(key, `[Erreur: ${ref.table}.${ref.column}]`);
            }
          } else {
            // For direct references to tables that use demande_id as primary key
            const { data, error } = await supabase
              .from(ref.table)
              .select(ref.column)
              .eq('id', demandeId)
              .single();
              
            if (error) {
              console.warn(`Could not fetch ${ref.table}.${ref.column}:`, error);
              replacementValues.set(key, `[${ref.table}.${ref.column} non disponible]`);
            } else if (data) {
              replacementValues.set(key, data[ref.column as keyof typeof data] as string || '');
            }
          }
        }
      }
      
      // Now replace each reference in the template with its actual value
      let denominationSociale = '';
      
      // Find denomination_sociale for later use in email
      if (replacementValues.has('denomination.denomination_sociale')) {
        denominationSociale = replacementValues.get('denomination.denomination_sociale') || '';
      }
      
      // Step 3: Replace all remaining references in the template
      for (const [key, value] of replacementValues.entries()) {
        console.log(`Replacing ${key} with "${value}"`);
        const [table, column] = key.split('.');
        
        // Replace span-wrapped references
        const spanRegex = new RegExp(`<span class="db-ref-column">\\[${table}\\.${column}\\]<\\/span>`, 'g');
        processedTemplate = processedTemplate.replace(spanRegex, value);
        
        // Replace simple [table.column] references
        const simpleRegex = new RegExp(`\\[${table}\\.${column}\\]`, 'g');
        processedTemplate = processedTemplate.replace(simpleRegex, value);
      }

      console.log("Template after final replacement:", processedTemplate.substring(0, 200) + "...");
      
      // Step 4: Replace common placeholders like {Date du Jour} and {n° ICE}
      const today = new Date();
      const formattedDate = today.toLocaleDateString('fr-FR', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      processedTemplate = processedTemplate
        .replace(/\{Date du Jour\}/g, formattedDate)
        .replace(/\{ Date du Jour\}/g, formattedDate)
        .replace(/\{n° ICE\}/g, '[À compléter]')
        .replace(/\{ n° ICE\}/g, '[À compléter]');
      
      // Set the processed template in state
      setRenderedStatuts(processedTemplate);
      
      // Determine which document we're rendering (default to statuts for backward compatibility)
      const currentDocId = activeDocument || 'statuts';
      
      setDocumentContents(prev => ({
        ...prev,
        [currentDocId]: processedTemplate
      }));
      
      // Mark document as generated
      setDocuments(prev => prev.map(doc => 
        doc.id === currentDocId 
          ? { 
              ...doc, 
              isGenerated: true,
              contentPreview: denominationSociale || `${doc.name} généré`
            }
          : doc
      ));
      
      // Content is ready for editing
      
      // If editor is already initialized, set its content
      if (editorRef.current) {
        editorRef.current.setContent(processedTemplate);
      }
      
    } catch (error: any) {
      console.error('Template rendering error:', error);
      setError(`Erreur lors du rendu du template: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setLoading(false);
    }
  };

  // Handle editor content changes
  const handleEditorChange = (content: string) => {
    if (activeDocument === 'statuts') {
      setRenderedStatuts(content);
    }
    
    setDocumentContents(prev => ({
      ...prev,
      [activeDocument]: content
    }));
    
    // Content updated
  };

  const sendEmail = async () => {
    if (!userEmail || !renderedStatuts) {
      setError('Impossible d\'envoyer l\'email : informations manquantes');
      return;
    }

    try {
      setSendingEmail(true);
      setError('');

      // Get denomination info to include in the email
      const { data: denominationData, error: denominationError } = await supabase
        .from('denomination')
        .select('denomination_sociale')
        .eq('demande_id', demandeId)
        .single();

      if (denominationError && denominationError.code !== 'PGRST116') {
        throw denominationError;
      }

      const denominationSociale = denominationData?.denomination_sociale || 'Votre entreprise';

      // Prepare the PDF link section if available
      let pdfLinkSection = '';
      if (pdfUrl) {
        pdfLinkSection = `
Vous pouvez également consulter une version PDF de vos statuts en cliquant sur le lien suivant:
${pdfUrl}
`;
      }

      // Prepare template parameters
      const templateParams = {
        to_email: userEmail,
        subject: `Statuts - ${denominationSociale}`,
        message: `
Bonjour,

Veuillez trouver ci-joint les statuts de votre entreprise "${denominationSociale}".

${renderedStatuts.replace(/<[^>]*>/g, '')}
${pdfLinkSection}
Cordialement,
L'équipe Wintime
        `,
        from_name: "Wintime",
        reply_to: "no-reply@wintime.ma"
      };

      console.log("Sending statuts email with params:", templateParams);

      // Send email using EmailJS
      const result = await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        templateParams,
        EMAILJS_PUBLIC_KEY
      );

      if (result.text === 'OK') {
        setEmailSent(true);
        setTimeout(() => setEmailSent(false), 3000); // Reset after 3 seconds
      } else {
        throw new Error('Échec de l\'envoi de l\'email');
      }
    } catch (error: any) {
      console.error('Email sending error:', error);
      setError(`Erreur lors de l'envoi de l'email: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setError('');
      
      console.log('💾 Saving all document data...');
      
      // Map document IDs to their corresponding database column names
      const urlFieldMapping: { [key: string]: string } = {
        'statuts': 'statuts_url',
        'contrat_domiciliation': 'contrat_domiciliation_url',
        'pv_sas_sasau': 'pv_sas_sasau_url',
        'mandat': 'mandat_url'
      };
      
      // Prepare document URLs to save
      const documentUrls: any = {
        demande_id: demandeId,
        statuts_processed: true,
        updated_at: new Date().toISOString()
      };
      
      // Add document URLs if available using proper field mapping
      documents.forEach(doc => {
        if (doc.id === 'documents_complementaires' && doc.urls && doc.urls.length > 0) {
          // Handle complementary documents as JSON array
          documentUrls.documents_complementaires_urls = JSON.stringify(doc.urls);
          console.log(`📄 Adding ${doc.id} URLs to save:`, doc.urls);
        } else if (doc.url && urlFieldMapping[doc.id]) {
          const urlFieldName = urlFieldMapping[doc.id];
          documentUrls[urlFieldName] = doc.url;
          console.log(`📄 Adding ${doc.id} URL to save:`, doc.url);
        }
      });
      
      console.log('📝 Final save data:', documentUrls);
      
      // Check if row exists first, then update or insert accordingly
      const { data: existingData, error: checkError } = await supabase
        .from('documents_juridique')
        .select('id, demande_id')
        .eq('demande_id', demandeId)
        .single();
      
      if (checkError && checkError.code !== 'PGRST116') {
        console.error('❌ Error checking existing row in handleSave:', checkError);
        throw checkError;
      }
      
      if (existingData) {
        // Row exists, update it
        console.log(`🔄 Updating existing row in handleSave for demande_id: ${demandeId}`);
        const { error: updateError } = await supabase
          .from('documents_juridique')
          .update(documentUrls)
          .eq('demande_id', demandeId);
        
        if (updateError) {
          console.error('❌ Database update error in handleSave:', updateError);
          throw updateError;
        }
      } else {
        // No row exists, insert new one
        console.log(`➕ Creating new row in handleSave for demande_id: ${demandeId}`);
        const { error: insertError } = await supabase
          .from('documents_juridique')
          .insert(documentUrls);
        
        if (insertError) {
          console.error('❌ Database insert error in handleSave:', insertError);
          throw insertError;
        }
      }
      
      console.log('✅ All documents saved successfully');
      setSuccess(true);
      
      // Show success message
      const complementaryDoc = documents.find(doc => doc.id === 'documents_complementaires');
      const complementaryCount = complementaryDoc?.urls?.length || 0;
      const totalDocs = documents.filter(doc => doc.url && doc.id !== 'documents_complementaires').length + complementaryCount;
      setGenerateSuccess(`${totalDocs} document(s) sauvegardé(s) avec succès!`);
      setTimeout(() => setGenerateSuccess(''), 3000);
      
      onSave();
    } catch (error: any) {
      console.error('❌ Save error:', error);
      setError(error.message || 'Une erreur est survenue lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  // Function to save individual document URL to database immediately after PDF generation or file upload
  const saveDocumentUrlToDatabase = async (documentId: string, url: string) => {
    try {
      console.log(`💾 Saving ${documentId} URL to database:`, url);
      
      // Map document IDs to their corresponding database column names
      const urlFieldMapping: { [key: string]: string } = {
        'statuts': 'statuts_url',
        'contrat_domiciliation': 'contrat_domiciliation_url',
        'pv_sas_sasau': 'pv_sas_sasau_url',
        'mandat': 'mandat_url'
      };
      
      const urlFieldName = urlFieldMapping[documentId];
      
      if (!urlFieldName) {
        console.error(`❌ Unknown document ID: ${documentId}`);
        return;
      }
      
      // First, check if a row already exists for this demande_id
      console.log(`🔍 Checking if row exists for demande_id: ${demandeId}`);
      const { data: existingData, error: checkError } = await supabase
        .from('documents_juridique')
        .select('id, demande_id')
        .eq('demande_id', demandeId)
        .single();
      
      if (checkError && checkError.code !== 'PGRST116') {
        // PGRST116 means no rows found, which is fine for insert
        console.error('❌ Error checking existing row:', checkError);
        throw checkError;
      }
      
      const updateData: any = {
        demande_id: demandeId,
        [urlFieldName]: url,
        updated_at: new Date().toISOString()
      };
      
      // Also set statuts_processed to true when saving any document
      if (documentId === 'statuts') {
        updateData.statuts_processed = true;
      }
      
      console.log('📝 Update data:', updateData);
      
      if (existingData) {
        // Row exists, update it
        console.log(`🔄 Updating existing row for demande_id: ${demandeId}`);
        const { error: updateError } = await supabase
          .from('documents_juridique')
          .update(updateData)
          .eq('demande_id', demandeId);
          
        if (updateError) {
          console.error('❌ Database update error:', updateError);
          throw updateError;
        }
        console.log(`✅ Successfully updated ${documentId} URL in database field: ${urlFieldName}`);
      } else {
        // No row exists, insert new one
        console.log(`➕ Creating new row for demande_id: ${demandeId}`);
        const { error: insertError } = await supabase
          .from('documents_juridique')
          .insert(updateData);
          
        if (insertError) {
          console.error('❌ Database insert error:', insertError);
          throw insertError;
        }
        console.log(`✅ Successfully inserted ${documentId} URL in database field: ${urlFieldName}`);
      }
    } catch (error) {
      console.error('❌ Error in saveDocumentUrlToDatabase:', error);
      throw error; // Re-throw to allow calling function to handle it
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm h-screen flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-800">Étape 2: Documents Juridique</h2>
        
        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-md mt-4">
            {error}
          </div>
        )}
        
        {success && (
          <div className="bg-green-50 text-green-700 p-3 rounded-md mt-4">
            Les informations ont été enregistrées avec succès.
          </div>
        )}
        
        {generateSuccess && (
          <div className="bg-green-50 text-green-700 p-3 rounded-md mt-4">
            {generateSuccess}
          </div>
        )}
        
        {emailSent && (
          <div className="bg-green-50 text-green-700 p-3 rounded-md mt-4">
            Email envoyé avec succès à {userEmail}
          </div>
        )}

        {lastGeneratedPdfUrl && (
          <div className="bg-blue-50 text-blue-700 p-3 rounded-md mt-4">
            PDF généré avec succès ! 
            <div className="mt-2 flex items-center space-x-2">
              <a href={lastGeneratedPdfUrl} target="_blank" rel="noopener noreferrer" className="font-medium underline">
                Télécharger le PDF
              </a>
              <button
                onClick={() => navigator.clipboard.writeText(lastGeneratedPdfUrl)}
                className="text-xs bg-blue-100 hover:bg-blue-200 px-2 py-1 rounded"
                title="Copier le lien"
              >
                📋 Copier le lien
              </button>
              <button
                onClick={() => setLastGeneratedPdfUrl('')}
                className="text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded ml-2"
                title="Fermer"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex h-full relative">
        {/* Left Sidebar - Documents Cards */}
        <div className="w-1/3 border-r border-gray-200 p-4 overflow-y-auto">
          <h3 className="font-medium text-gray-900 mb-4">Documents</h3>
          <div className="space-y-4">
            {documents
              .filter(doc => {
                // Hide PV document for SARL/SARLAU demandes
                const fj = (formeJuridique || '').toUpperCase();
                if (doc.id === 'pv_sas_sasau' && (fj === 'SARL' || fj === 'SARLAU')) {
                  return false;
                }
                return true;
              })
              .map((document) => (
              <div 
                key={document.id} 
                className={`p-4 border border-gray-200 shadow-sm hover:shadow transition-shadow rounded-lg cursor-pointer ${
                  activeDocument === document.id ? 'border-blue-500 bg-blue-50' : ''
                }`}
                onClick={() => setActiveDocument(document.id)}
              >
                {/* Document Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-full ${
                      document.id === 'statuts' ? 'bg-blue-100' :
                      document.id === 'contrat_domiciliation' ? 'bg-blue-100' :
                      document.id === 'pv_sas_sasau' ? 'bg-green-100' :
                      document.id === 'documents_complementaires' ? 'bg-purple-100' :
                      'bg-orange-100'
                    }`}>
                      {document.icon}
                    </div>
                    <h4 className="font-medium text-gray-900 text-sm">{document.name}</h4>
                  </div>
                  
                  {/* Document status indicator */}
                  <div className="flex items-center space-x-1">
                    {document.id === 'documents_complementaires' ? (
                      // Special status for complementary documents
                      document.urls && document.urls.length > 0 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          ✓ {document.urls.length} document(s)
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                          ⚪ Aucun
                        </span>
                      )
                    ) : (
                      <>
                        {document.url && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            ✓ Document disponible
                          </span>
                        )}
                        {!document.url && document.isGenerated && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                            📄 Généré
                          </span>
                        )}
                        {!document.url && document.file && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            ⏳ En attente
                          </span>
                        )}
                        {!document.url && !document.file && !document.isGenerated && document.useTemplate && document.selectedTemplate && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            📝 Template
                          </span>
                        )}
                        {!document.url && !document.file && !document.isGenerated && !document.selectedTemplate && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                            ⚪ Aucun
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
                
                <p className="text-xs text-gray-600 mb-3">{document.description}</p>
                
                {/* Source Selection & File Upload removed: documents are now always basés sur les templates ou la logique interne */}
                
                {/* Template Selection Section - Hide for email card and for Statuts (handled via simple Afficher button) */}
                {document.useTemplate && document.id !== 'email_documents' && document.id !== 'statuts' && (
                  <div className="mb-3">
                    <select
                      value={document.selectedTemplate || ''}
                      onChange={(e) => handleTemplateSelection(document.id, e.target.value)}
                      className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="">Sélectionner un template</option>
                      {availableTemplates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.title}
                        </option>
                      ))}
                    </select>
                    {document.selectedTemplate && (
                      <Button
                        size="sm"
                        onClick={() => generateDocumentFromTemplate(document.id)}
                        disabled={loading}
                        className="mt-2 text-xs py-1 px-2 h-auto"
                      >
                        Générer
                      </Button>
                    )}
                  </div>
                )}

                {/* Email Information Section - Only for email card */}
                {document.id === 'email_documents' && (
                  <div className="mb-3 p-3 bg-indigo-50 border border-indigo-200 rounded">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs text-indigo-700 font-medium">Destinataire:</p>
                      {userEmail && editableUserEmail !== userEmail && (
                        <button
                          onClick={() => setEditableUserEmail(userEmail)}
                          className="text-xs text-indigo-600 hover:text-indigo-800 underline"
                          title="Restaurer l'email original"
                        >
                          Restaurer
                        </button>
                      )}
                    </div>
                    <input
                      type="email"
                      value={editableUserEmail}
                      onChange={(e) => setEditableUserEmail(e.target.value)}
                      placeholder="Adresse email du destinataire"
                      className="w-full px-2 py-1 text-xs border border-indigo-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                    />
                    {userEmail && editableUserEmail !== userEmail && (
                      <p className="text-xs text-amber-600 mt-1">
                        ⚠️ Email modifié (original: {userEmail})
                      </p>
                    )}
                    <p className="text-xs text-gray-500 mt-2">
                      Cet email contiendra tous les documents générés avec leurs liens de téléchargement.
                    </p>
                  </div>
                )}

                {/* Complementary Documents Upload Section */}
                {document.id === 'documents_complementaires' && (
                  <div className="mb-3 p-3 bg-purple-50 border border-purple-200 rounded">
                    <p className="text-xs text-purple-700 font-medium mb-2">Télécharger des documents :</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      onChange={handleMultipleFileUpload}
                      className="w-full text-xs mb-2"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    />
                    {document.files && document.files.length > 0 && (
                      <div className="mb-2">
                        <p className="text-xs text-gray-600 mb-1">Fichiers sélectionnés ({document.files.length}) :</p>
                        <ul className="text-xs text-gray-600 space-y-1">
                          {document.files.map((file, index) => (
                            <li key={index} className="truncate">• {file.name}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Button
                      size="sm"
                      onClick={uploadComplementaryDocuments}
                      disabled={uploadingComplementary || !document.files || document.files.length === 0}
                      className="w-full text-xs py-1 px-2 h-auto"
                    >
                      {uploadingComplementary ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Téléchargement...
                        </>
                      ) : (
                        'Télécharger'
                      )}
                    </Button>
                    
                    {/* Display existing complementary documents */}
                    {document.urls && document.urls.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-purple-300">
                        <p className="text-xs text-purple-700 font-medium mb-2">Documents téléchargés ({document.urls.length}) :</p>
                        <div className="space-y-2">
                          {document.urls.map((url, index) => {
                            // Extract filename from URL
                            const urlParts = url.split('/');
                            const filename = urlParts[urlParts.length - 1] || `Document ${index + 1}`;
                            return (
                              <div key={index} className="flex items-center justify-between p-2 bg-white rounded border border-purple-200">
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-blue-600 hover:text-blue-800 underline truncate flex-1 mr-2"
                                  title={url}
                                >
                                  {filename}
                                </a>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
                                      removeComplementaryDocument(url);
                                    }
                                  }}
                                  className="text-xs text-red-600 hover:text-red-800"
                                  title="Supprimer"
                                >
                                  ✕
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                {/* Document Available - Only show when document has URL */}
                {document.url && (
                  <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded">
                    <p className="text-xs text-green-700 font-medium mb-1">Document disponible :</p>
                    <div className="flex items-center space-x-2">
                      <a 
                        href={document.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 underline font-medium"
                      >
                        🔗 Voir le document
                      </a>
                      <button
                        onClick={() => navigator.clipboard.writeText(document.url || '')}
                        className="text-xs text-gray-500 hover:text-gray-700"
                        title="Copier le lien"
                      >
                        📋 Copier
                      </button>
                    </div>
                  </div>
                )}

                {/* Generated Content Preview - Only when content generated but no URL yet */}
                {document.isGenerated && !document.url && (
                  <div className="mb-3 p-2 bg-emerald-50 border border-emerald-200 rounded">
                    <p className="text-xs text-emerald-700 font-medium mb-1">Document généré :</p>
                    <p className="text-xs text-gray-600 mb-2">{document.contentPreview}</p>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => displayDocument(document.id)}
                        className="text-xs text-emerald-600 hover:text-emerald-800 underline"
                        title="Voir dans l'éditeur"
                      >
                        👁️ Voir le contenu
                      </button>
                      <button
                        onClick={() => showGenerationOptions(document.id)}
                        disabled={generatingPdf || generatingWord}
                        className="text-xs text-blue-600 hover:text-blue-800 underline"
                        title="Générer document"
                      >
                        📄 Générer
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex space-x-1">
                  {document.id === 'documents_complementaires' ? (
                    // Complementary documents don't need action buttons - handled in upload section
                    null
                  ) : document.id === 'email_documents' ? (
                    // Email card specific buttons
                    <>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => displayDocument(document.id)}
                        disabled={loading}
                        className="text-xs py-1 px-2 h-auto"
                      >
                        {loading && activeDocument === document.id ? 'Génération...' : 'Générer'}
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={sendDocumentsEmail}
                        disabled={sendingEmail || !documentContents[document.id] || !editableUserEmail}
                        className="text-xs py-1 px-2 h-auto"
                      >
                        {sendingEmail ? (
                          <>
                            <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Envoi...
                          </>
                        ) : (
                          'Envoyer'
                        )}
                      </Button>
                    </>
                  ) : document.id === 'statuts' ? (
                    // Statuts card: Afficher (show in editor) + Générer (PDF/Word from TinyMCE content)
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => displayDocument(document.id)}
                        disabled={loading}
                        className="text-xs py-1 px-2 h-auto mr-1"
                      >
                        Afficher
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => showGenerationOptions(document.id)}
                        disabled={generatingPdf || generatingWord}
                        className="text-xs py-1 px-2 h-auto"
                      >
                        {(generatingPdf || generatingWord) && selectedDocumentForGeneration === document.id
                          ? 'Génération...'
                          : 'Générer'}
                      </Button>
                    </>
                  ) : (
                    // Regular document buttons for other documents
                    <>
                      {document.isGenerated && !document.url ? (
                        // Document is generated but no PDF yet - prioritize PDF generation
                        <>
                          <Button 
                            size="sm" 
                            onClick={() => showGenerationOptions(document.id)}
                            disabled={generatingPdf || generatingWord}
                            className="text-xs py-1 px-2 h-auto"
                          >
                            {(generatingPdf || generatingWord) && selectedDocumentForGeneration === document.id ? 'Génération...' : 'Créer'}
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => displayDocument(document.id)}
                            disabled={loading}
                            className="text-xs py-1 px-2 h-auto"
                          >
                            Voir
                          </Button>
                        </>
                      ) : document.url ? (
                        // Document has PDF - show view and regenerate options
                        <>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => displayDocument(document.id)}
                            disabled={loading}
                            className="text-xs py-1 px-2 h-auto"
                          >
                            Modifier
                          </Button>
                          <Button 
                            variant="outline"
                            size="sm" 
                            onClick={() => showGenerationOptions(document.id)}
                            disabled={generatingPdf || generatingWord}
                            className="text-xs py-1 px-2 h-auto"
                          >
                            {(generatingPdf || generatingWord) && selectedDocumentForGeneration === document.id ? 'Regénération...' : 'Regénérer'}
                          </Button>
                        </>
                      ) : (
                        // No content generated yet - show standard options
                        <>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => displayDocument(document.id)}
                            disabled={loading}
                            className="text-xs py-1 px-2 h-auto"
                          >
                            Afficher
                          </Button>
                          <Button 
                            variant="outline"
                            size="sm" 
                            onClick={() => showGenerationOptions(document.id)}
                            disabled={generatingPdf || generatingWord}
                            className="text-xs py-1 px-2 h-auto"
                          >
                            {(generatingPdf || generatingWord) && selectedDocumentForGeneration === document.id ? 'Génération...' : 'Générer'}
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Side - Standard TinyMCE Editor */}
        <div className="flex-1 bg-white border border-gray-200 rounded flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex-shrink-0">
            <h3 className="font-medium text-gray-900">
              Éditeur - {documents.find(d => d.id === activeDocument)?.name || 'Document'}
            </h3>
          </div>
          
          <div className="flex-1 overflow-hidden">
            <Editor
              onInit={(_evt: any, editor: any) => {
                editorRef.current = editor;
              }}
              apiKey={TINYMCE_API_KEY}
              id="content"
              init={{
                height: '100%',
                menubar: true,
                plugins: [
                  'advlist autolink lists link image charmap print preview anchor',
                  'searchreplace visualblocks code fullscreen',
                  'insertdatetime media table paste code help wordcount'
                ],
                toolbar: 'undo redo | formatselect | ' +
                  'bold italic backcolor | alignleft aligncenter ' +
                  'alignright alignjustify | bullist numlist outdent indent | ' +
                  'removeformat | help',
                content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:14px; max-width: 80%; margin: 0 auto; }',
                branding: false
              }}
              value={documentContents[activeDocument] || ''}
              onEditorChange={handleEditorChange}
            />
          </div>
        </div>
      </div>

      {/* Hidden div for PDF generation (EXACT as reference file) */}
      <div className="hidden">
        <div ref={contentRef} className="pdf-content"></div>
      </div>

      {/* Generation Options Modal */}
      <Dialog open={showGenerationModal} onOpenChange={setShowGenerationModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Choisir le format de génération</DialogTitle>
            <DialogDescription>
              Sélectionnez le format dans lequel vous souhaitez générer le document "
              {documents.find(d => d.id === selectedDocumentForGeneration)?.name || selectedDocumentForGeneration}
              ".
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid grid-cols-2 gap-4 py-4">
            <Button
              onClick={async () => {
                setShowGenerationModal(false);
                await generateExactPdf(selectedDocumentForGeneration);
              }}
              disabled={generatingPdf || generatingWord}
              className="h-20 flex flex-col items-center justify-center space-y-2"
            >
              {generatingPdf ? (
                <>
                  <svg className="animate-spin h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-sm">Génération...</span>
                </>
              ) : (
                <>
                  <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span className="text-sm font-medium">PDF</span>
                </>
              )}
            </Button>
            
            <Button
              onClick={async () => {
                setShowGenerationModal(false);
                await generateWordDocument(selectedDocumentForGeneration);
              }}
              disabled={generatingPdf || generatingWord}
              variant="outline"
              className="h-20 flex flex-col items-center justify-center space-y-2"
            >
              {generatingWord ? (
                <>
                  <svg className="animate-spin h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-sm">Génération...</span>
                </>
              ) : (
                <>
                  <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-sm font-medium">Word</span>
                </>
              )}
            </Button>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowGenerationModal(false)}
              disabled={generatingPdf || generatingWord}
            >
              Annuler
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Footer */}
      <div className="p-6 border-t border-gray-200 flex justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          disabled={loading}
        >
          Retour
        </Button>
        
        <Button
          type="button"
          onClick={handleSave}
          disabled={loading}
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Chargement...
            </>
          ) : 'Enregistrer et continuer'}
        </Button>
      </div>
    </div>
  );
};

export default CreationDocumentsJuridique; 