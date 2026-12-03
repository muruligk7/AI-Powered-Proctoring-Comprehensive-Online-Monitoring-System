import { ExamSession, BehavioralEvent } from '@/types';
import { format } from 'date-fns';

// Convert data to CSV string
const convertToCSV = (headers: string[], rows: string[][]): string => {
  const escapeCsvValue = (value: string): string => {
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const headerRow = headers.map(escapeCsvValue).join(',');
  const dataRows = rows.map(row => row.map(escapeCsvValue).join(','));
  
  return [headerRow, ...dataRows].join('\n');
};

// Download CSV file
const downloadCSV = (csv: string, filename: string): void => {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Export all sessions as CSV
export const exportSessionsCSV = (sessions: ExamSession[]): void => {
  const headers = [
    'Session ID',
    'Student Name',
    'Exam Title',
    'Start Time',
    'End Time',
    'Duration (min)',
    'Status',
    'Risk Score',
    'Total Violations',
  ];

  const rows = sessions.map(session => {
    const duration = session.endTime 
      ? Math.round((new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / 60000)
      : 0;
    
    return [
      session.id,
      session.studentName,
      session.examTitle,
      format(new Date(session.startTime), 'yyyy-MM-dd HH:mm:ss'),
      session.endTime ? format(new Date(session.endTime), 'yyyy-MM-dd HH:mm:ss') : 'In Progress',
      duration.toString(),
      session.status,
      session.riskScore.toString(),
      session.events.length.toString(),
    ];
  });

  const csv = convertToCSV(headers, rows);
  downloadCSV(csv, `exam-sessions-${format(new Date(), 'yyyy-MM-dd')}`);
};

// Export violations/events as CSV
export const exportViolationsCSV = (sessions: ExamSession[]): void => {
  const headers = [
    'Event ID',
    'Session ID',
    'Student Name',
    'Exam Title',
    'Timestamp',
    'Event Type',
    'Severity',
    'Details',
  ];

  const rows: string[][] = [];
  
  sessions.forEach(session => {
    session.events.forEach(event => {
      rows.push([
        event.id,
        session.id,
        session.studentName,
        session.examTitle,
        format(new Date(event.timestamp), 'yyyy-MM-dd HH:mm:ss'),
        event.eventType,
        event.severity,
        event.details || '',
      ]);
    });
  });

  const csv = convertToCSV(headers, rows);
  downloadCSV(csv, `violations-${format(new Date(), 'yyyy-MM-dd')}`);
};

// Export analytics summary as CSV
export const exportAnalyticsSummaryCSV = (
  sessions: ExamSession[],
  examTitle?: string
): void => {
  // Summary stats
  const totalSessions = sessions.length;
  const passedSessions = sessions.filter(s => s.riskScore < 40).length;
  const flaggedSessions = sessions.filter(s => s.riskScore >= 40).length;
  const totalViolations = sessions.reduce((sum, s) => sum + s.events.length, 0);
  const avgRiskScore = totalSessions > 0 
    ? Math.round(sessions.reduce((sum, s) => sum + s.riskScore, 0) / totalSessions) 
    : 0;

  // Violation breakdown
  const violationCounts: Record<string, { low: number; medium: number; high: number }> = {};
  sessions.forEach(session => {
    session.events.forEach(event => {
      if (!violationCounts[event.eventType]) {
        violationCounts[event.eventType] = { low: 0, medium: 0, high: 0 };
      }
      violationCounts[event.eventType][event.severity]++;
    });
  });

  // Build CSV content
  let csvContent = '';
  
  // Summary section
  csvContent += 'ANALYTICS SUMMARY\n';
  csvContent += `Generated,${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}\n`;
  if (examTitle) csvContent += `Exam Filter,${examTitle}\n`;
  csvContent += '\n';
  
  csvContent += 'OVERVIEW\n';
  csvContent += 'Metric,Value\n';
  csvContent += `Total Sessions,${totalSessions}\n`;
  csvContent += `Passed Sessions,${passedSessions}\n`;
  csvContent += `Flagged Sessions,${flaggedSessions}\n`;
  csvContent += `Pass Rate,${totalSessions > 0 ? Math.round((passedSessions / totalSessions) * 100) : 0}%\n`;
  csvContent += `Total Violations,${totalViolations}\n`;
  csvContent += `Average Risk Score,${avgRiskScore}\n`;
  csvContent += '\n';
  
  csvContent += 'VIOLATIONS BY TYPE\n';
  csvContent += 'Type,Low,Medium,High,Total\n';
  Object.entries(violationCounts).forEach(([type, counts]) => {
    const total = counts.low + counts.medium + counts.high;
    csvContent += `${type},${counts.low},${counts.medium},${counts.high},${total}\n`;
  });
  csvContent += '\n';
  
  // Risk score distribution
  const riskBuckets = [
    { range: '0-9', count: sessions.filter(s => s.riskScore < 10).length },
    { range: '10-19', count: sessions.filter(s => s.riskScore >= 10 && s.riskScore < 20).length },
    { range: '20-29', count: sessions.filter(s => s.riskScore >= 20 && s.riskScore < 30).length },
    { range: '30-39', count: sessions.filter(s => s.riskScore >= 30 && s.riskScore < 40).length },
    { range: '40-49', count: sessions.filter(s => s.riskScore >= 40 && s.riskScore < 50).length },
    { range: '50-59', count: sessions.filter(s => s.riskScore >= 50 && s.riskScore < 60).length },
    { range: '60-69', count: sessions.filter(s => s.riskScore >= 60 && s.riskScore < 70).length },
    { range: '70-79', count: sessions.filter(s => s.riskScore >= 70 && s.riskScore < 80).length },
    { range: '80-89', count: sessions.filter(s => s.riskScore >= 80 && s.riskScore < 90).length },
    { range: '90-100', count: sessions.filter(s => s.riskScore >= 90).length },
  ];
  
  csvContent += 'RISK SCORE DISTRIBUTION\n';
  csvContent += 'Range,Sessions\n';
  riskBuckets.forEach(bucket => {
    csvContent += `${bucket.range},${bucket.count}\n`;
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const filename = examTitle 
    ? `analytics-${examTitle.replace(/\s+/g, '-').toLowerCase()}-${format(new Date(), 'yyyy-MM-dd')}`
    : `analytics-summary-${format(new Date(), 'yyyy-MM-dd')}`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Export single session report as CSV
export const exportSessionReportCSV = (session: ExamSession): void => {
  let csvContent = '';
  
  // Session info
  csvContent += 'SESSION REPORT\n';
  csvContent += `Generated,${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}\n`;
  csvContent += '\n';
  
  csvContent += 'SESSION DETAILS\n';
  csvContent += 'Field,Value\n';
  csvContent += `Session ID,${session.id}\n`;
  csvContent += `Student Name,${session.studentName}\n`;
  csvContent += `Exam Title,${session.examTitle}\n`;
  csvContent += `Start Time,${format(new Date(session.startTime), 'yyyy-MM-dd HH:mm:ss')}\n`;
  csvContent += `End Time,${session.endTime ? format(new Date(session.endTime), 'yyyy-MM-dd HH:mm:ss') : 'In Progress'}\n`;
  
  const duration = session.endTime 
    ? Math.round((new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / 60000)
    : 0;
  csvContent += `Duration (min),${duration}\n`;
  csvContent += `Status,${session.status}\n`;
  csvContent += `Risk Score,${session.riskScore}\n`;
  csvContent += `Total Violations,${session.events.length}\n`;
  csvContent += '\n';
  
  // Violations
  if (session.events.length > 0) {
    csvContent += 'VIOLATIONS\n';
    csvContent += 'Timestamp,Event Type,Severity,Details\n';
    session.events.forEach(event => {
      csvContent += `${format(new Date(event.timestamp), 'HH:mm:ss')},${event.eventType},${event.severity},${event.details || ''}\n`;
    });
  }

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `session-${session.studentName.replace(/\s+/g, '-')}-${format(new Date(session.startTime), 'yyyy-MM-dd')}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
