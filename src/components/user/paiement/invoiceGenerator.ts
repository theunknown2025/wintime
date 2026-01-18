import jsPDF from 'jspdf';

interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface CustomerInfo {
  name: string;
  email: string;
  address?: string;
  city?: string;
  phone?: string;
}

interface InvoiceData {
  demandeId: string;
  invoiceNumber: string;
  date: string;
  customer: CustomerInfo;
  items: InvoiceItem[];
  total: number;
  paymentMethod: string;
  transactionId: string;
}

interface QuoteData {
  demandeId: string;
  quoteNumber: string;
  date: string;
  validUntil: string;
  customer: CustomerInfo;
  items: InvoiceItem[];
  total: number;
  capitalSocial?: number;
}

export const generateInvoice = async (data: InvoiceData): Promise<void> => {
  const doc = new jsPDF();
  
  // Colors
  const primaryColor = [59, 130, 246]; // Blue-600
  const grayColor = [107, 114, 128]; // Gray-500
  const lightGray = [245, 245, 245]; // Light gray for backgrounds
  
  // Header - Reduced height for better spacing
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, 210, 45, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('WINTIME', 20, 22);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Création d\'entreprises au Maroc', 20, 30);
  doc.text('www.wintime.ma', 20, 37);
  
  // Invoice Title - Right aligned in header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('FACTURE', 150, 22);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`N°: ${data.invoiceNumber}`, 150, 30);
  doc.text(`Date: ${formatDate(data.date)}`, 150, 37);
  
  // Start content closer to header
  let yPos = 55;
  
  // Customer Information Section - Better organized
  doc.setFillColor(...lightGray);
  doc.rect(20, yPos, 85, 35, 'F');
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('FACTURÉ À:', 25, yPos + 7);
  
  yPos += 12;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text(data.customer.name, 25, yPos);
  yPos += 5;
  
  if (data.customer.email) {
    doc.setTextColor(...grayColor);
    doc.setFontSize(9);
    doc.text(`Email: ${data.customer.email}`, 25, yPos);
    yPos += 5;
  }
  if (data.customer.phone) {
    doc.text(`Tél: ${data.customer.phone}`, 25, yPos);
    yPos += 5;
  }
  if (data.customer.address) {
    doc.text(data.customer.address, 25, yPos);
    yPos += 5;
  }
  if (data.customer.city) {
    doc.text(data.customer.city, 25, yPos);
  }
  
  // Items Table - Better positioned and padded
  yPos = 95;
  
  // Table header with better padding
  doc.setFillColor(230, 230, 230);
  doc.rect(20, yPos, 170, 10, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('Description', 25, yPos + 7);
  doc.text('Qté', 135, yPos + 7);
  doc.text('Prix unitaire', 150, yPos + 7);
  doc.text('Total', 185, yPos + 7);
  
  yPos += 12;
  
  // Items with better spacing
  data.items.forEach((item, index) => {
    // Alternate row background for better readability
    if (index % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(20, yPos - 5, 170, 8, 'F');
    }
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    
    // Description with better wrapping - reduced width by 30%
    const descLines = doc.splitTextToSize(item.description, 70);
    doc.text(descLines[0] || item.description.substring(0, 35), 25, yPos);
    
    doc.text(item.quantity.toString(), 135, yPos);
    doc.text(formatCurrency(item.unitPrice), 150, yPos);
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(item.total), 185, yPos);
    doc.setFont('helvetica', 'normal');
    
    yPos += 9;
    
    // Draw separator line between items
    if (index < data.items.length - 1) {
      doc.setDrawColor(220, 220, 220);
      doc.line(20, yPos - 2, 190, yPos - 2);
    }
  });
  
  // Total Section - Better organized box
  yPos += 5;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(20, yPos, 190, yPos);
  
  yPos += 8;
  
  // Create a box for totals
  const totalBoxY = yPos - 3;
  doc.setFillColor(248, 248, 248);
  doc.rect(130, totalBoxY, 60, 35, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text('TOTAL HT:', 135, yPos);
  doc.setFont('helvetica', 'bold');
  doc.text(formatCurrency(data.total), 185, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayColor);
  doc.setFontSize(9);
  const tva = data.total * 0.20; // 20% TVA
  doc.text('TVA (20%):', 135, yPos);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(formatCurrency(tva), 185, yPos);
  
  yPos += 8;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.line(135, yPos - 4, 185, yPos - 4);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('TOTAL TTC:', 135, yPos + 3);
  doc.text(formatCurrency(data.total + tva), 185, yPos + 3);
  
  // Payment Information - More visible section
  yPos += 15;
  doc.setFillColor(...lightGray);
  doc.rect(20, yPos, 170, 20, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('Informations de Paiement:', 25, yPos + 7);
  
  yPos += 10;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  doc.text(`Méthode: ${data.paymentMethod}`, 25, yPos);
  if (data.transactionId) {
    yPos += 6;
    doc.setTextColor(...grayColor);
    doc.setFontSize(8);
    doc.text(`ID Transaction: ${data.transactionId}`, 25, yPos);
  }
  
  // Footer - Better positioned
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(...grayColor);
  doc.text(
    'Merci de votre confiance. Wintime - Création d\'entreprises au Maroc',
    105,
    pageHeight - 15,
    { align: 'center' }
  );
  doc.text('www.wintime.ma | support@wintime.ma', 105, pageHeight - 10, { align: 'center' });
  
  // Save PDF
  doc.save(`Facture-${data.invoiceNumber}.pdf`);
};

export const generateQuote = async (data: QuoteData): Promise<void> => {
  const doc = new jsPDF();
  
  // Colors
  const primaryColor = [59, 130, 246]; // Blue-600
  const grayColor = [107, 114, 128]; // Gray-500
  const lightGray = [245, 245, 245]; // Light gray for backgrounds
  
  // Header - Reduced height for better spacing
  doc.setFillColor(...primaryColor);
  doc.rect(0, 0, 210, 45, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('WINTIME', 20, 22);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Création d\'entreprises au Maroc', 20, 30);
  doc.text('www.wintime.ma', 20, 37);
  
  // Quote Title - Right aligned in header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('DEVIS', 150, 22);
  
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`N°: ${data.quoteNumber}`, 150, 30);
  doc.text(`Date: ${formatDate(data.date)}`, 150, 37);
  
  // Start content closer to header
  let yPos = 55;
  
  // Customer Information Section - Better organized
  doc.setFillColor(...lightGray);
  doc.rect(20, yPos, 85, 35, 'F');
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('DEVISÉ POUR:', 25, yPos + 7);
  
  yPos += 12;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text(data.customer.name, 25, yPos);
  yPos += 5;
  
  if (data.customer.email) {
    doc.setTextColor(...grayColor);
    doc.setFontSize(9);
    doc.text(`Email: ${data.customer.email}`, 25, yPos);
    yPos += 5;
  }
  if (data.customer.phone) {
    doc.text(`Tél: ${data.customer.phone}`, 25, yPos);
    yPos += 5;
  }
  if (data.customer.address) {
    doc.text(data.customer.address, 25, yPos);
    yPos += 5;
  }
  if (data.customer.city) {
    doc.text(data.customer.city, 25, yPos);
  }
  
  // Items Table - Better positioned and padded
  yPos = 95;
  
  // Table header with better padding
  doc.setFillColor(230, 230, 230);
  doc.rect(20, yPos, 170, 10, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('Description', 25, yPos + 7);
  doc.text('Qté', 135, yPos + 7);
  doc.text('Prix unitaire', 150, yPos + 7);
  doc.text('Total', 185, yPos + 7);
  
  yPos += 12;
  
  // Items with better spacing
  data.items.forEach((item, index) => {
    // Alternate row background for better readability
    if (index % 2 === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(20, yPos - 5, 170, 8, 'F');
    }
    
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    
    // Description with better wrapping - reduced width by 30%
    const descLines = doc.splitTextToSize(item.description, 70);
    doc.text(descLines[0] || item.description.substring(0, 35), 25, yPos);
    
    doc.text(item.quantity.toString(), 135, yPos);
    doc.text(formatCurrency(item.unitPrice), 150, yPos);
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(item.total), 185, yPos);
    doc.setFont('helvetica', 'normal');
    
    yPos += 9;
    
    // Draw separator line between items
    if (index < data.items.length - 1) {
      doc.setDrawColor(220, 220, 220);
      doc.line(20, yPos - 2, 190, yPos - 2);
    }
  });
  
  // Total Section - Better organized box
  yPos += 5;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(20, yPos, 190, yPos);
  
  yPos += 8;
  
  // Create a box for totals
  const totalBoxY = yPos - 3;
  doc.setFillColor(248, 248, 248);
  doc.rect(130, totalBoxY, 60, 35, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text('TOTAL HT:', 135, yPos);
  doc.setFont('helvetica', 'bold');
  doc.text(formatCurrency(data.total), 185, yPos);
  
  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...grayColor);
  doc.setFontSize(9);
  const tva = data.total * 0.20; // 20% TVA
  doc.text('TVA (20%):', 135, yPos);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text(formatCurrency(tva), 185, yPos);
  
  yPos += 8;
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.3);
  doc.line(135, yPos - 4, 185, yPos - 4);
  
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('TOTAL TTC:', 135, yPos + 3);
  doc.text(formatCurrency(data.total + tva), 185, yPos + 3);
  
  // Capital Social (if provided) - Better positioned
  if (data.capitalSocial && data.capitalSocial > 0) {
    yPos += 12;
    doc.setFillColor(...lightGray);
    doc.rect(20, yPos, 100, 12, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);
    doc.text(`Capital social: ${formatCurrency(data.capitalSocial)}`, 25, yPos + 8);
    yPos += 15;
  } else {
    yPos += 10;
  }
  
  // Terms and Conditions - Better organized box
  doc.setFillColor(...lightGray);
  doc.rect(20, yPos, 170, 25, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 0, 0);
  doc.text('Conditions:', 25, yPos + 7);
  
  yPos += 12;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0, 0, 0);
  doc.text('• Ce devis est valable 30 jours à compter de la date d\'émission.', 25, yPos);
  yPos += 6;
  doc.text('• Le paiement peut être effectué par carte bancaire ou virement.', 25, yPos);
  yPos += 6;
  doc.text('• Les services débuteront après réception du paiement.', 25, yPos);
  
  // Footer - Better positioned
  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(8);
  doc.setTextColor(...grayColor);
  doc.text(
    'Merci de votre confiance. Wintime - Création d\'entreprises au Maroc',
    105,
    pageHeight - 15,
    { align: 'center' }
  );
  doc.text('www.wintime.ma | support@wintime.ma', 105, pageHeight - 10, { align: 'center' });
  
  // Save PDF
  doc.save(`Devis-${data.quoteNumber}.pdf`);
};

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-MA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ' DH';
};

