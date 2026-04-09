/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { formatCurrency } from './utils';

export const generateInvoicePDF = (order: any) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFillColor(15, 23, 42); // Primary color
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('GROBE TECHNOLOGIES', 20, 25);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Official Project Ledger & Invoice', 105, 34, { align: 'center' });
  
  // Invoice Info
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(18);
  doc.text('INVOICE', 20, 60);
  
  doc.setFontSize(10);
  doc.text(`Invoice No: INV-${order.id}`, 20, 70);
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 75);
  doc.text(`Project ID: ${order.customId || order.id}`, 20, 80);
  
  // Customer Info
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO:', 140, 60);
  doc.setFont('helvetica', 'normal');
  doc.text(order.customerName, 140, 65);
  doc.text(order.place || 'N/A', 140, 70);
  doc.text(order.contact || 'N/A', 140, 75);
  
  // Project Details
  doc.setFont('helvetica', 'bold');
  doc.text('PROJECT TITLE:', 20, 95);
  doc.setFont('helvetica', 'normal');
  doc.text(order.title, 20, 100);
  
  // Components Table
  const components = order.components || [];
  if (components.length > 0) {
    (doc as any).autoTable({
      startY: 110,
      head: [['Component', 'Source', 'Quantity', 'Rate', 'Total']],
      body: components.map((c: any) => [
        c.name,
        c.source,
        c.quantity,
        formatCurrency(c.rate),
        formatCurrency(c.quantity * c.rate)
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42] }
    });
  }
  
  // Financial Summary
  const finalY = (doc as any).lastAutoTable?.finalY || 110;
  doc.setFont('helvetica', 'bold');
  doc.text('FINANCIAL SUMMARY', 140, finalY + 20);
  
  doc.setFont('helvetica', 'normal');
  doc.text(`Gross Budget: ${formatCurrency(order.budget)}`, 140, finalY + 30);
  doc.text(`Discount: -${formatCurrency(order.discount || 0)}`, 140, finalY + 35);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Net Payable: ${formatCurrency(order.budget - (order.discount || 0))}`, 140, finalY + 45);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Advance Received: ${formatCurrency(order.receivedAmount || 0)}`, 140, finalY + 55);
  doc.text(`Balance Due: ${formatCurrency(order.budget - (order.discount || 0) - (order.receivedAmount || 0))}`, 140, finalY + 60);
  
  // Footer
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('Thank you for choosing Grobe Technologies for your innovation needs.', 105, 285, { align: 'center' });
  
  doc.save(`Invoice_${order.customId || order.id}.pdf`);
};

export const generateProgressPDF = (order: any) => {
  const doc = new jsPDF();
  
  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 40, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('PROGRESS REPORT', 20, 25);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Grobe Technologies Architectural Ledger', 105, 34, { align: 'center' });
  
  // Project Info
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.text(order.title, 20, 60);
  doc.setFontSize(10);
  doc.text(`Project ID: ${order.customId || order.id}`, 20, 68);
  doc.text(`Status: ${order.status.toUpperCase()}`, 20, 73);
  
  // Progress Bar
  const completedWeight = order.milestones?.filter((m: any) => m.completed).reduce((sum: number, m: any) => sum + m.weight, 0) || 0;
  doc.setDrawColor(200, 200, 200);
  doc.rect(20, 85, 170, 15);
  doc.setFillColor(16, 185, 129); // Secondary color
  doc.rect(20, 85, 1.7 * completedWeight, 15, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.text(`${completedWeight}% COMPLETE`, 105, 95, { align: 'center' });
  
  // Milestones Table
  if (order.milestones && order.milestones.length > 0) {
    (doc as any).autoTable({
      startY: 110,
      head: [['Milestone Phase', 'Weight', 'Status', 'Notes']],
      body: order.milestones.map((m: any) => [
        m.title,
        `${m.weight}%`,
        m.completed ? 'COMPLETED' : 'PENDING',
        m.completed ? 'Verified by Architect' : 'In Queue'
      ]),
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42] }
    });
  }
  
  // Component Summary
  const finalY = (doc as any).lastAutoTable?.finalY || 110;
  doc.setFontSize(14);
  doc.text('Component Registry Status', 20, finalY + 20);
  
  const components = order.components || [];
  if (components.length > 0) {
    (doc as any).autoTable({
      startY: finalY + 25,
      head: [['Component', 'Quantity', 'Status']],
      body: components.map((c: any) => [c.name, c.quantity, c.status || 'Allocated']),
      theme: 'striped'
    });
  } else {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('No components registered for this project phase.', 20, finalY + 30);
  }
  
  // Footer
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text('This report is generated in real-time from the Grobe Technologies Ledger.', 105, 280, { align: 'center' });
  
  doc.save(`Progress_Report_${order.customId || order.id}.pdf`);
};
