import jsPDF from 'jspdf';
import { ExamSession, ViolationReport } from '@/types';

export const generatePDFReport = (report: ViolationReport, session: ExamSession): void => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 20;

  // Header
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('APPCOM', pageWidth / 2, yPos, { align: 'center' });
  yPos += 8;
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('AI-Powered Proctoring System', pageWidth / 2, yPos, { align: 'center' });
  yPos += 15;

  // Title
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Violation Report', pageWidth / 2, yPos, { align: 'center' });
  yPos += 15;

  // Horizontal line
  doc.setDrawColor(200);
  doc.line(20, yPos, pageWidth - 20, yPos);
  yPos += 10;

  // Session Info Section
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Session Information', 20, yPos);
  yPos += 8;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  
  const sessionInfo = [
    ['Student:', report.studentName],
    ['Exam:', report.examTitle],
    ['Session ID:', report.sessionId],
    ['Date:', new Date(session.startTime).toLocaleDateString()],
    ['Start Time:', new Date(session.startTime).toLocaleTimeString()],
    ['End Time:', session.endTime ? new Date(session.endTime).toLocaleTimeString() : 'N/A'],
    ['Status:', session.status.toUpperCase()],
  ];

  sessionInfo.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 25, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(value, 70, yPos);
    yPos += 6;
  });
  yPos += 5;

  // Risk Summary Section
  doc.setDrawColor(200);
  doc.line(20, yPos, pageWidth - 20, yPos);
  yPos += 10;

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Risk Assessment', 20, yPos);
  yPos += 10;

  // Risk score box
  const riskColor = report.totalRiskScore >= 75 ? [239, 68, 68] : 
                    report.totalRiskScore >= 50 ? [249, 115, 22] :
                    report.totalRiskScore >= 25 ? [234, 179, 8] : [34, 197, 94];
  
  doc.setFillColor(riskColor[0], riskColor[1], riskColor[2]);
  doc.roundedRect(25, yPos - 5, 40, 20, 3, 3, 'F');
  
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text(`${report.totalRiskScore}/100`, 45, yPos + 7, { align: 'center' });
  
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text(`Risk Score`, 75, yPos + 2);
  doc.text(`Total Violations: ${report.totalViolations}`, 75, yPos + 9);
  yPos += 25;

  // Violations by Type Section
  if (Object.keys(report.violationsByType).length > 0) {
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Violations by Type', 20, yPos);
    yPos += 8;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    
    Object.entries(report.violationsByType).forEach(([type, count]) => {
      const formattedType = type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
      doc.text(`• ${formattedType}: ${count}`, 25, yPos);
      yPos += 6;
    });
    yPos += 5;
  }

  // Detailed Log Section
  if (report.violations.length > 0) {
    doc.setDrawColor(200);
    doc.line(20, yPos, pageWidth - 20, yPos);
    yPos += 10;

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Detailed Violation Log', 20, yPos);
    yPos += 10;

    doc.setFontSize(10);
    
    // Table header
    doc.setFillColor(240, 240, 240);
    doc.rect(20, yPos - 5, pageWidth - 40, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('Time', 25, yPos);
    doc.text('Event Type', 55, yPos);
    doc.text('Severity', 110, yPos);
    doc.text('Details', 140, yPos);
    yPos += 8;

    doc.setFont('helvetica', 'normal');
    report.violations.forEach((violation) => {
      // Check if we need a new page
      if (yPos > 270) {
        doc.addPage();
        yPos = 20;
      }

      const time = new Date(violation.timestamp).toLocaleTimeString();
      const eventType = violation.eventType.replace(/_/g, ' ');
      const severity = violation.severity.toUpperCase();
      const details = violation.details.length > 30 
        ? violation.details.substring(0, 27) + '...' 
        : violation.details;

      doc.text(time, 25, yPos);
      doc.text(eventType, 55, yPos);
      
      // Color code severity
      if (violation.severity === 'high') {
        doc.setTextColor(239, 68, 68);
      } else if (violation.severity === 'medium') {
        doc.setTextColor(249, 115, 22);
      } else {
        doc.setTextColor(34, 197, 94);
      }
      doc.text(severity, 110, yPos);
      doc.setTextColor(0, 0, 0);
      
      doc.text(details, 140, yPos);
      yPos += 6;
    });
  }

  // Footer
  yPos = doc.internal.pageSize.getHeight() - 20;
  doc.setFontSize(9);
  doc.setTextColor(128, 128, 128);
  doc.text(`Report generated: ${report.generatedAt.toLocaleString()}`, 20, yPos);
  doc.text('APPCOM - AI Powered Proctoring System', pageWidth - 20, yPos, { align: 'right' });

  // Save the PDF
  doc.save(`violation-report-${session.studentName.replace(/\s+/g, '-')}-${session.id}.pdf`);
};
