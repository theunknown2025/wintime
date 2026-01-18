import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import { useParams, useNavigate } from 'react-router-dom';
import DatabaseSidebar from './DatabaseSidebar';
import { getRedactionById, updateRedaction } from '../../../utils/redactionsService';
import { toast } from 'react-hot-toast';
import { ChevronLeft, ChevronRight, Database, Save, ArrowLeft } from 'lucide-react';
import AdminDashboardLayout from '../DashboardLayout';
import { Toaster } from 'react-hot-toast';
import './DocumentStyles.css';

interface EditRedactionProps {
  user: {
    id: string;
    [key: string]: any;
  };
  onLogout: () => void;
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

const EditRedaction: React.FC<EditRedactionProps> = ({ user, onLogout }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [typeRedaction, setTypeRedaction] = useState<'Email' | 'Document'>('Document');
  const [etapeRedaction, setEtapeRedaction] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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

  // Load existing redaction data
  useEffect(() => {
    const loadRedaction = async () => {
      if (!id) {
        setError('ID de rédaction manquant');
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await getRedactionById(id);
        
        if (error) {
          setError('Erreur lors du chargement de la rédaction');
          console.error('Error fetching redaction:', error);
        } else if (data) {
          setTitle(data.title);
          setContent(data.content);
          setTypeRedaction(data.type_redaction || 'Document');
          setEtapeRedaction(data.etape_redaction || 1);
        } else {
          setError('Rédaction non trouvée');
        }
      } catch (err) {
        setError('Une erreur inattendue s\'est produite');
        console.error('Unexpected error loading redaction:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadRedaction();
  }, [id]);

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

      elements.forEach((element: any) => {
        const elementHeight = element.offsetHeight;
        currentHeight += elementHeight;

        if (currentHeight > USABLE_A4_HEIGHT) {
          // Insert page break before this element
          const pageBreak = document.createElement('div');
          pageBreak.className = 'page-break-auto';
          pageBreak.style.cssText = `
            page-break-before: always;
            height: 0;
            margin: 0;
            padding: 0;
            border: none;
            background: #f0f0f0;
            position: relative;
          `;
          
          // Add page number indicator
          const pageNumber = document.createElement('span');
          pageNumber.style.cssText = `
            position: absolute;
            top: -20px;
            right: 10px;
            font-size: 12px;
            color: #666;
            background: #f0f0f0;
            padding: 2px 6px;
            border-radius: 3px;
          `;
          pageNumber.textContent = `Page ${Math.ceil(currentHeight / USABLE_A4_HEIGHT)}`;
          pageBreak.appendChild(pageNumber);

          element.parentNode.insertBefore(pageBreak, element);
          currentHeight = elementHeight; // Reset for next page
        }
      });
    } catch (error) {
      console.warn('Error adding page break indicators:', error);
    }
  }, []);

  // Handle editor change
  const handleEditorChange = (content: string) => {
    setContent(content);
    // Debounce the calculations
    setTimeout(() => {
      calculatePageCount();
      updateWordCount();
    }, 100);
  };

  // Handle editor init
  const handleEditorInit = (evt: any, editor: any) => {
    editorRef.current = editor;
    
    // Set up event listeners for content changes
    editor.on('Change', () => {
      setTimeout(() => {
        calculatePageCount();
        updateWordCount();
        addPageBreakIndicators(editor);
      }, 100);
    });

    // Initial calculations
    setTimeout(() => {
      calculatePageCount();
      updateWordCount();
      addPageBreakIndicators(editor);
    }, 500);
  };

  // Handle save
  const handleSave = async () => {
    if (!id) {
      toast.error('ID de rédaction manquant');
      return;
    }

    if (!title.trim()) {
      toast.error('Le titre est requis');
      return;
    }

    setIsSaving(true);
    
    try {
      const { data, error } = await updateRedaction(id, {
        title: title.trim(),
        content,
        type_redaction: typeRedaction,
        etape_redaction: etapeRedaction
      });

      if (error) {
        toast.error('Erreur lors de la sauvegarde');
        console.error('Error updating redaction:', error);
      } else if (data) {
        toast.success('Rédaction mise à jour avec succès');
        // Navigate back to the list
        navigate('/admin/tools/redacteur');
      }
    } catch (err) {
      toast.error('Une erreur inattendue s\'est produite');
      console.error('Unexpected error saving redaction:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle database item selection
  const handleSelectDatabaseItem = (item: any) => {
    if (editorRef.current) {
      const editor = editorRef.current;
      const selection = editor.selection.getContent();
      
      // Insert the selected item at cursor position
      const insertText = `[${item.table}.${item.column}]`;
      editor.insertContent(insertText);
      
      // Update content state
      setContent(editor.getContent());
    }
  };

  if (isLoading) {
    return (
      <AdminDashboardLayout user={user} onLogout={onLogout}>
        <Toaster position="top-right" />
        <div className="flex" style={{height: 'calc(100vh - 160px)'}}>
          <div className="w-1/4 pr-4 h-full">
            <DatabaseSidebar onSelectItem={handleSelectDatabaseItem} />
          </div>
          <div className="w-3/4">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p>Chargement de la rédaction...</p>
              </div>
            </div>
          </div>
        </div>
      </AdminDashboardLayout>
    );
  }

  if (error) {
    return (
      <AdminDashboardLayout user={user} onLogout={onLogout}>
        <Toaster position="top-right" />
        <div className="flex" style={{height: 'calc(100vh - 160px)'}}>
          <div className="w-1/4 pr-4 h-full">
            <DatabaseSidebar onSelectItem={handleSelectDatabaseItem} />
          </div>
          <div className="w-3/4">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="text-center py-8 text-red-600">
                <p>{error}</p>
                <button
                  onClick={() => navigate('/admin/tools/redacteur')}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Retour à la liste
                </button>
              </div>
            </div>
          </div>
        </div>
      </AdminDashboardLayout>
    );
  }

  return (
    <AdminDashboardLayout user={user} onLogout={onLogout}>
      <Toaster position="top-right" />
      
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
          onClick={() => setIsSidebarVisible(!isSidebarVisible)}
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
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => navigate('/admin/tools/redacteur')}
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-800"
                >
                  <ArrowLeft size={20} />
                  <span>Retour</span>
                </button>
                <h1 className="text-2xl font-bold text-gray-800">Modifier la Rédaction</h1>
              </div>
              
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => setIsSidebarVisible(!isSidebarVisible)}
                  className="p-2 text-gray-600 hover:text-gray-800 rounded-lg hover:bg-gray-100"
                  title={isSidebarVisible ? 'Masquer la base de données' : 'Afficher la base de données'}
                >
                  <Database size={20} />
                </button>
                
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save size={18} />
                  <span>{isSaving ? 'Sauvegarde...' : 'Sauvegarder'}</span>
                </button>
              </div>
            </div>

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
                      onChange={(e) => setEtapeRedaction(Number(e.target.value))}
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
                      onInit={handleEditorInit}
                      apiKey={TINYMCE_API_KEY}
                      id="content"
                      value={content}
                      onEditorChange={handleEditorChange}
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
                    />
                  </div>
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
    </AdminDashboardLayout>
  );
};

export default EditRedaction;
