import React, { useState, useRef, useCallback } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import DatabaseSidebar from './DatabaseSidebar';
import { createRedaction } from '../../../utils/redactionsService';
import { toast } from 'react-hot-toast';
import { ChevronLeft, ChevronRight, Database } from 'lucide-react';
import './DocumentStyles.css';

interface NouvelleRedactionProps {
  user: {
    id: string;
    [key: string]: any;
  };
}

// TinyMCE API Key from environment variables
const TINYMCE_API_KEY = import.meta.env.VITE_TINYMCE_API_KEY || '8zqtjlumo8xzy2pnjvfrjfi9w3bxr22h3kvgt2cqgxg8ianm';

// Creation steps from CreationManagement
const creationSteps = [
  { id: 1, label: 'Dénomination' },
  { id: 2, label: 'Documents Juridique' },
  { id: 3, label: 'Enregistrement Fiscale' },
  { id: 4, label: 'Immatriculation' },
  { id: 5, label: 'Publication Légales' },
  { id: 6, label: 'Finalisation' }
];

const NouvelleRedaction: React.FC<NouvelleRedactionProps> = ({ user }) => {
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [typeRedaction, setTypeRedaction] = useState<'Email' | 'Document'>('Document');
  const [etapeRedaction, setEtapeRedaction] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const [wordCount, setWordCount] = useState(0);
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  const editorRef = useRef<any>(null);

  // Page calculation constants (standard A4 page)
  const A4_WIDTH_MM = 210; // A4 width in millimeters
  const A4_HEIGHT_MM = 297; // A4 height in millimeters
  const A4_MARGIN_MM = 25; // Standard Word margins in mm
  const MM_TO_PX = 3.7795; // Conversion ratio at 96 DPI
  
  const A4_WIDTH_PX = A4_WIDTH_MM * MM_TO_PX; // ~794px
  const A4_HEIGHT_PX = A4_HEIGHT_MM * MM_TO_PX; // ~1123px
  const A4_MARGIN_PX = A4_MARGIN_MM * MM_TO_PX; // ~95px
  const USABLE_A4_HEIGHT = A4_HEIGHT_PX - (A4_MARGIN_PX * 2); // ~933px
  const USABLE_A4_WIDTH = A4_WIDTH_PX - (A4_MARGIN_PX * 2); // ~604px

  // Calculate page count based on content height
  const calculatePageCount = useCallback(() => {
    if (editorRef.current) {
      try {
        const editor = editorRef.current;
        const body = editor.getBody();
        
        if (body) {
          // Get the actual content height
          const contentHeight = body.scrollHeight;
          
          // Calculate pages based on A4 page height
          const calculatedPages = Math.max(1, Math.ceil(contentHeight / USABLE_A4_HEIGHT));
          
          setPageCount(calculatedPages);
        }
      } catch (error) {
        console.warn('Error calculating page count:', error);
      }
    }
  }, []);

  // Update word count
  const updateWordCount = useCallback(() => {
    if (editorRef.current) {
      try {
        const editor = editorRef.current;
        const text = editor.getContent({ format: 'text' });
        const words = text.trim().split(/\s+/).filter((word: string) => word.length > 0);
        setWordCount(words.length);
      } catch (error) {
        console.warn('Error calculating word count:', error);
      }
    }
  }, []);

  // Add visual page break indicators
  const addPageBreakIndicators = useCallback((editor: any) => {
    try {
      const body = editor.getBody();
      if (!body) return;

      // Remove existing auto page break indicators
      const existingBreaks = body.querySelectorAll('.page-break-auto');
      existingBreaks.forEach((breakEl: any) => breakEl.remove());

      // Calculate where page breaks should occur
      const elements = Array.from(body.children);
      let currentHeight = 0;
      let pageNumber = 1;

      elements.forEach((element: any, index: number) => {
        const elementHeight = element.offsetHeight;
        
        // Check if adding this element would exceed page height
        if (currentHeight + elementHeight > USABLE_A4_HEIGHT && currentHeight > 0) {
          // Insert page break indicator before this element
          const pageBreak = document.createElement('div');
          pageBreak.className = 'page-break-auto';
          pageBreak.style.cssText = `
            border-top: 1px dashed #ccc;
            margin: 10px 0;
            position: relative;
            height: 1px;
          `;
          
          // Add page number indicator
          const pageIndicator = document.createElement('span');
          pageIndicator.style.cssText = `
            position: absolute;
            top: -8px;
            right: 0;
            background: white;
            padding: 0 5px;
            font-size: 10px;
            color: #999;
            font-style: italic;
          `;
          pageIndicator.textContent = `--- Page ${pageNumber + 1} ---`;
          pageBreak.appendChild(pageIndicator);
          
          element.parentNode?.insertBefore(pageBreak, element);
          currentHeight = elementHeight; // Reset height for new page
          pageNumber++;
        } else {
          currentHeight += elementHeight;
        }
      });
    } catch (error) {
      console.warn('Error adding page break indicators:', error);
    }
  }, [USABLE_A4_HEIGHT]);

  const handleEditorChange = (content: string) => {
    setContent(content);
    
    // Debounce the calculations for performance
    setTimeout(() => {
      calculatePageCount();
      updateWordCount();
    }, 100);
  };

  // Process editor content to simplify database references before saving
  const processContentForSaving = (htmlContent: string): string => {
    // Create a DOM parser to work with the HTML content
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlContent, 'text/html');
    
    // Process DB schema references (table references)
    const tableRefs = doc.querySelectorAll('.db-schema-reference');
    tableRefs.forEach(tableRef => {
      const tableName = tableRef.getAttribute('data-table');
      if (tableName) {
        // Replace the complex HTML with a simple database table reference
        const replacement = document.createElement('div');
        replacement.classList.add('db-ref-table');
        replacement.textContent = `[TABLE:${tableName}]`;
        tableRef.replaceWith(replacement);
      }
    });
    
    // Process DB column references
    const columnRefs = doc.querySelectorAll('.db-column-reference');
    columnRefs.forEach(columnRef => {
      const tableName = columnRef.getAttribute('data-table');
      const columnName = columnRef.getAttribute('data-column');
      if (tableName && columnName) {
        // Replace the complex HTML with a simple column reference
        const replacement = document.createElement('span');
        replacement.classList.add('db-ref-column');
        replacement.textContent = `[${tableName}.${columnName}]`;
        columnRef.replaceWith(replacement);
      }
    });
    
    // Return the simplified HTML
    return doc.body.innerHTML;
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('Veuillez saisir un titre pour votre rédaction');
      return;
    }

    if (!content.trim()) {
      toast.error('Veuillez saisir du contenu pour votre rédaction');
      return;
    }

    setIsSaving(true);

    try {
      // Process the content to simplify database references
      const processedContent = processContentForSaving(content);
      
      const { data, error } = await createRedaction({
        title,
        content: processedContent,
        type_redaction: typeRedaction,
        etape_redaction: etapeRedaction,
        user_id: user.id,
        status: 'draft'
      });

      if (error) {
        toast.error('Erreur lors de l\'enregistrement: ' + error.message);
        console.error('Error saving redaction:', error);
      } else {
        toast.success('Rédaction enregistrée avec succès!');
        // Optionally reset form or redirect
        // setTitle('');
        // setContent('');
      }
    } catch (error) {
      toast.error('Une erreur inattendue s\'est produite');
      console.error('Unexpected error saving redaction:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectDatabaseItem = (item: any) => {
    if (editorRef.current) {
      // Create HTML to insert based on what was selected
      let insertHtml = '';
      
      if (item.isFullTable) {
        // Full table schema was selected
        insertHtml = formatTableSchema(item.table, item.columns);
      } else if (item.table && item.column) {
        // Single column was selected
        insertHtml = formatColumnReference(item.table, item.column);
      }
      
      // Insert the HTML at the current cursor position if we have something to insert
      if (insertHtml) {
        editorRef.current.insertContent(insertHtml);
      }
    }
  };

  // Format a table schema as HTML
  const formatTableSchema = (tableName: string, columns: { name: string, type: string }[]) => {
    let html = `
      <div class="db-schema-reference" data-table="${tableName}" style="background-color: #f8fafc; border: 2px solid #cbd5e1; border-radius: 6px; margin: 15px 0; padding: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
        <div style="display: flex; align-items: center; margin-bottom: 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 8px;">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4f46e5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 8px;">
            <path d="M3 3v18h18"></path><path d="M18.4 3H5.6a2.6 2.6 0 0 0-2.6 2.6v12.8a2.6 2.6 0 0 0 2.6 2.6h12.8a2.6 2.6 0 0 0 2.6-2.6V5.6A2.6 2.6 0 0 0 18.4 3z"></path><path d="M3 10h18"></path><path d="M10 3v18"></path>
          </svg>
          <span style="font-weight: bold; color: #4f46e5; font-size: 16px; font-family: sans-serif;">
            Table: ${tableName}
          </span>
        </div>
        
        <table style="border-collapse: collapse; width: 100%; font-family: sans-serif; font-size: 14px;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="text-align: left; padding: 10px; border: 1px solid #e2e8f0; color: #334155; font-weight: 600;">Colonne</th>
              <th style="text-align: left; padding: 10px; border: 1px solid #e2e8f0; color: #334155; font-weight: 600;">Type</th>
            </tr>
          </thead>
          <tbody>
    `;
    
    columns.forEach((column, index) => {
      const isEven = index % 2 === 0;
      html += `
        <tr style="background-color: ${isEven ? '#ffffff' : '#f8fafc'}">
          <td style="padding: 8px 10px; border: 1px solid #e2e8f0; color: #0f172a;">${column.name}</td>
          <td style="padding: 8px 10px; border: 1px solid #e2e8f0;">
            <span style="color: #64748b; font-style: italic; background-color: #f1f5f9; padding: 2px 6px; border-radius: 3px; font-size: 13px;">${column.type}</span>
          </td>
        </tr>
      `;
    });
    
    html += `
          </tbody>
        </table>
        <div style="margin-top: 8px; font-size: 12px; color: #64748b; text-align: right; font-style: italic; font-family: sans-serif;">
          Référence de la base de données - inséré le ${new Date().toLocaleString('fr-FR')}
        </div>
      </div>
    `;
    
    return html;
  };

  // Format a single column reference
  const formatColumnReference = (tableName: string, column: { name: string, type: string }) => {
    return `<span 
      class="db-column-reference" 
      data-table="${tableName}" 
      data-column="${column.name}" 
      data-type="${column.type}" 
      style="
        display: inline-flex; 
        align-items: center; 
        background-color: #eef2ff; 
        border: 1px solid #c7d2fe; 
        border-radius: 4px; 
        padding: 3px 6px; 
        margin: 0 2px; 
        font-family: monospace; 
        font-size: 0.9em;
        box-shadow: 0 1px 2px rgba(0,0,0,0.05);
        color: #4338ca;
      "
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right: 4px;">
        <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
        <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path>
        <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>
      </svg>
      <span style="font-weight: 500;">${tableName}</span>.<span style="font-weight: 500;">${column.name}</span>
      <span style="
        color: #6366f1; 
        font-size: 11px; 
        margin-left: 4px; 
        background-color: #e0e7ff; 
        padding: 1px 4px; 
        border-radius: 3px;
      ">${column.type}</span>
    </span>`;
  };

  // Toggle sidebar visibility
  const toggleSidebar = () => {
    setIsSidebarVisible(!isSidebarVisible);
  };

  return (
    <div className="flex h-full relative">
      {/* Animated Left sidebar with database tables */}
      <div 
        className={`sidebar-container h-full ${
          isSidebarVisible ? 'visible w-1/4 pr-4' : 'hidden w-0 pr-0'
        }`}
      >
        <div className="h-full">
          <DatabaseSidebar onSelectItem={handleSelectDatabaseItem} />
        </div>
      </div>

      {/* Toggle button */}
      <button
        onClick={toggleSidebar}
        className={`sidebar-toggle-button ${
          isSidebarVisible ? '' : 'left-0'
        }`}
        style={{
          left: isSidebarVisible ? 'calc(25% - 16px)' : '0px',
        }}
        title={isSidebarVisible ? 'Masquer la structure de la base de données' : 'Afficher la structure de la base de données'}
      >
        {isSidebarVisible ? (
          <ChevronLeft size={16} className="text-gray-600" />
        ) : (
          <div className="flex items-center">
            <Database size={16} className="text-gray-600 mr-1" />
            <ChevronRight size={16} className="text-gray-600" />
          </div>
        )}
      </button>
      
      {/* Editor area */}
      <div className={`editor-area ${
        isSidebarVisible ? 'sidebar-visible w-3/4' : 'sidebar-hidden w-full pl-12'
      }`}>
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Nouvelle Rédaction</h1>
          <div className="space-y-4">
            <div className="grid gap-4">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                  Titre
                </label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Titre de la rédaction"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="typeRedaction" className="block text-sm font-medium text-gray-700 mb-1">
                    Type de rédaction
                  </label>
                  <select
                    id="typeRedaction"
                    value={typeRedaction}
                    onChange={(e) => setTypeRedaction(e.target.value as 'Email' | 'Document')}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="Document">Document</option>
                    <option value="Email">Email</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="etapeRedaction" className="block text-sm font-medium text-gray-700 mb-1">
                    Étape de la rédaction
                  </label>
                  <select
                    id="etapeRedaction"
                    value={etapeRedaction}
                    onChange={(e) => setEtapeRedaction(parseInt(e.target.value))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    {creationSteps.map((step) => (
                      <option key={step.id} value={step.id}>
                        {step.id}. {step.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div>
                <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
                  Contenu
                </label>
                
                {/* Page and Word Counter Display */}
                <div className="flex justify-between items-center bg-gray-50 border border-gray-200 rounded-t-md px-4 py-2 text-sm">
                  <div className="flex space-x-6">
                    <div className="flex items-center">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 text-blue-600">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                        <polyline points="14,2 14,8 20,8"></polyline>
                        <line x1="16" y1="13" x2="8" y2="13"></line>
                        <line x1="16" y1="17" x2="8" y2="17"></line>
                        <polyline points="10,9 9,9 8,9"></polyline>
                      </svg>
                      <span className="font-medium text-gray-700">
                        Page {pageCount === 1 ? '1' : `1-${pageCount}`}
                      </span>
                    </div>
                    
                    <div className="flex items-center">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 text-green-600">
                        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path>
                      </svg>
                      <span className="font-medium text-gray-700">
                        {wordCount} mot{wordCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                    
                    <div className="flex items-center text-gray-500">
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12,6 12,12 16,14"></polyline>
                      </svg>
                      <span className="text-sm">
                        {Math.ceil(wordCount / 250)} min de lecture
                      </span>
                    </div>
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    Format A4 (21,0 × 29,7 cm) • Marges: 2,5 cm
                  </div>
                </div>
                
                {/* TinyMCE Editor Container */}
                <div className="bg-white border-l border-r border-b border-gray-200 rounded-b-md shadow-lg">
                  <Editor
                    onInit={(evt: any, editor: any) => {
                      editorRef.current = editor;
                      
                      // Initial calculations
                      setTimeout(() => {
                        calculatePageCount();
                        updateWordCount();
                      }, 500);
                      
                      // Add event listeners for real-time updates
                      editor.on('keyup input paste undo redo', () => {
                        setTimeout(() => {
                          calculatePageCount();
                          updateWordCount();
                        }, 100);
                      });
                      
                      // Add page break indicators
                      editor.on('NodeChange', () => {
                        addPageBreakIndicators(editor);
                      });
                    }}
                    apiKey={TINYMCE_API_KEY}
                    id="content"
                    init={{
                      height: Math.round(A4_HEIGHT_PX * 0.75), // A4-proportional height (~842px)
                      width: '100%', // Full width to match page counter bar
                      menubar: true,
                      toolbar_location: 'top',
                      toolbar_mode: 'sliding',
                      plugins: [
                        'advlist autolink lists link image charmap preview anchor',
                        'searchreplace visualblocks visualchars code fullscreen',
                        'insertdatetime media table help wordcount pagebreak',
                        'nonbreaking emoticons codesample'
                      ],
                      toolbar:
                        'undo redo | blocks | bold italic underline strikethrough | ' +
                        'alignleft aligncenter alignright alignjustify | ' +
                        'outdent indent | numlist bullist | forecolor backcolor removeformat | ' +
                        'pagebreak | charmap emoticons | fullscreen preview | link image media table codesample',
                      statusbar: false,
                      branding: false,
                      resize: false,
                      
                      // A4 Document Setup
                      setup: (editor: any) => {
                        // Add page break functionality
                        editor.ui.registry.addButton('pagebreak', {
                          text: 'Saut de page',
                          tooltip: 'Insérer un saut de page',
                          onAction: () => {
                            editor.insertContent('<div class="page-break-manual" style="page-break-before: always; border-top: 2px dashed #999; margin: 20px 0; padding-top: 20px; position: relative;"><span style="position: absolute; top: -10px; left: 50%; transform: translateX(-50%); background: white; padding: 0 10px; font-size: 12px; color: #666;">Page suivante</span></div>');
                          }
                        });
                      },
                      
                      // A4 Content Styling (matching Microsoft Word defaults)
                      content_style: `
                        body { 
                          font-family: 'Calibri', 'Arial', sans-serif; 
                          font-size: 11pt; 
                          line-height: 1.15; 
                          margin: 0;
                          padding: ${A4_MARGIN_PX}px;
                          background: white;
                          color: #000;
                          box-sizing: border-box;
                          min-height: calc(100vh - 40px);
                          width: 100%;
                          overflow-x: hidden;
                          position: relative;
                        }
                        
                        /* Add margin guidelines */
                        body::before {
                          content: '';
                          position: fixed;
                          top: ${A4_MARGIN_PX}px;
                          left: ${A4_MARGIN_PX}px;
                          right: ${A4_MARGIN_PX}px;
                          bottom: ${A4_MARGIN_PX}px;
                          border: 1px dashed rgba(0, 0, 0, 0.15);
                          pointer-events: none;
                          z-index: -1;
                        }
                        
                        /* Page break styling */
                        .page-break-manual { 
                          page-break-before: always; 
                          border-top: 2px dashed #999 !important; 
                          margin: 20px 0 !important; 
                          padding-top: 20px !important; 
                          position: relative;
                        }
                        
                        .page-break-manual::before {
                          content: "Page suivante";
                          position: absolute;
                          top: -10px;
                          left: 50%;
                          transform: translateX(-50%);
                          background: white;
                          padding: 0 10px;
                          font-size: 12px;
                          color: #666;
                        }
                        
                        /* Auto page break indicators */
                        .page-break-auto {
                          border-top: 1px dashed #ccc;
                          margin: 10px 0;
                          position: relative;
                        }
                        
                        .page-break-auto::before {
                          content: "--- Fin de page ---";
                          position: absolute;
                          top: -8px;
                          right: 0;
                          background: white;
                          padding: 0 5px;
                          font-size: 10px;
                          color: #999;
                          font-style: italic;
                        }
                        
                        /* Paragraph styling similar to Word */
                        p {
                          margin: 0 0 8pt 0;
                          text-align: justify;
                        }
                        
                        h1 { font-size: 16pt; font-weight: bold; margin: 12pt 0 6pt 0; }
                        h2 { font-size: 14pt; font-weight: bold; margin: 10pt 0 6pt 0; }
                        h3 { font-size: 12pt; font-weight: bold; margin: 8pt 0 4pt 0; }
                        
                        /* Table styling */
                        table {
                          border-collapse: collapse;
                          width: 100%;
                          margin: 6pt 0;
                        }
                        
                        table td, table th {
                          border: 1px solid #000;
                          padding: 2pt 4pt;
                          text-align: left;
                        }
                        
                        /* List styling */
                        ul, ol {
                          margin: 6pt 0;
                          padding-left: 24pt;
                        }
                        
                        li {
                          margin: 2pt 0;
                        }
                      `,
                      
                      // Word count configuration
                      wordcount_cleanregex: /[0-9.(),;:!?%#$?\x27\x22_+=\\\/\-]*/g,
                      wordcount_updaterate: 300,
                      
                      // Font options (similar to Word)
                      font_formats: 'Calibri=Calibri,sans-serif;Arial=Arial,sans-serif;Times New Roman=Times New Roman,serif;Courier New=Courier New,monospace;Verdana=Verdana,sans-serif',
                      fontsize_formats: '8pt 9pt 10pt 11pt 12pt 14pt 16pt 18pt 20pt 22pt 24pt 26pt 28pt 36pt 48pt 72pt',
                    }}
                    value={content}
                    onEditorChange={handleEditorChange}
                  />
                </div>
              </div>
              
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className={`px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    isSaving ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  {isSaving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NouvelleRedaction; 