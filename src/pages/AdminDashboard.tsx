import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, AlertTriangle, CheckCircle2, FileText, Download, Eye,
  BarChart3, Radio,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RiskScoreGauge } from '@/components/RiskScoreGauge';
import { ViolationBadge } from '@/components/ViolationBadge';
import { AdminLayout } from '@/components/AdminSidebar';
import { StatCard } from '@/components/StatCard';
import { AIExplanationPanel } from '@/components/AIExplanationPanel';
import { SuspiciousEventTimeline } from '@/components/SuspiciousEventTimeline';
import { EmptyState } from '@/components/EmptyState';
import { PageLoadingSkeleton } from '@/components/LoadingSkeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { useAppeal } from '@/contexts/AppealContext';
import { ExamSession } from '@/types';
import { generatePDFReport } from '@/lib/pdfReportGenerator';
import { exportSessionsCSV, exportSessionReportCSV } from '@/lib/csvExport';
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { toast } from 'sonner';
import { ScrollArea } from '@/components/ui/scroll-area';

const riskColors = ['#10b981', '#f59e0b', '#f97316', '#ef4444'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs shadow-lg">
        <p className="font-medium text-foreground">{label ?? payload[0].name}</p>
        <p className="text-primary mt-0.5">{payload[0].value} sessions</p>
      </div>
    );
  }
  return null;
};

const AdminDashboard = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { sessions, generateReport, loading: sessionsLoading } = useExam();
  const { getPendingAppeals } = useAppeal();
  const navigate = useNavigate();
  const [selectedSession, setSelectedSession] = useState<ExamSession | null>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);

  const pendingAppealsCount = getPendingAppeals().length;

  useEffect(() => {
    if (!authLoading && (!isAuthenticated || user?.role !== 'admin')) {
      navigate('/');
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  if (sessionsLoading) return (
    <AdminLayout>
      <PageLoadingSkeleton />
    </AdminLayout>
  );

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalSessions    = sessions.length;
  const flaggedSessions  = sessions.filter((s) => s.status === 'flagged').length;
  const completedSessions = sessions.filter((s) => s.status === 'completed').length;
  const avgRiskScore     = totalSessions > 0
    ? Math.round(sessions.reduce((acc, s) => acc + s.riskScore, 0) / totalSessions)
    : 0;

  // ── Chart data ─────────────────────────────────────────────────────────────
  const riskDistribution = [
    { name: 'Low (0-24)',      value: sessions.filter((s) => s.riskScore < 25).length },
    { name: 'Moderate (25-49)', value: sessions.filter((s) => s.riskScore >= 25 && s.riskScore < 50).length },
    { name: 'High (50-74)',    value: sessions.filter((s) => s.riskScore >= 50 && s.riskScore < 75).length },
    { name: 'Critical (75+)', value: sessions.filter((s) => s.riskScore >= 75).length },
  ];

  const violationTypes: Record<string, number> = {};
  sessions.forEach((session) => {
    session.events.forEach((event) => {
      violationTypes[event.eventType] = (violationTypes[event.eventType] || 0) + 1;
    });
  });

  const violationChartData = Object.entries(violationTypes)
    .map(([type, count]) => ({ name: type.replace(/_/g, ' '), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const handleViewDetails = (session: ExamSession) => {
    setSelectedSession(session);
    setShowDetailsDialog(true);
  };

  const handleDownloadReport = (session: ExamSession) => {
    const report = generateReport(session.id);
    if (!report) return;
    generatePDFReport(report, session);
  };

  const statusPill = (status: ExamSession['status']) => {
    const map = {
      flagged:     'bg-red-500/10 text-red-500 border border-red-500/20',
      completed:   'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
      in_progress: 'bg-blue-500/10 text-blue-500 border border-blue-500/20',
    };
    const labelMap = { flagged: 'Flagged', completed: 'Completed', in_progress: 'Live' };
    return (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${map[status]}`}>
        {labelMap[status]}
      </span>
    );
  };

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 space-y-6 animate-fade-in">
        {/* ── Page Header ──────────────────────────────── */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Monitor exam sessions and review student behaviour.
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => navigate('/admin/monitoring')}>
              <Radio className="h-4 w-4 mr-1.5 text-destructive animate-pulse" /> Live
            </Button>
            <Button size="sm" variant="outline" onClick={() => {
              exportSessionsCSV(sessions);
              toast.success('All sessions exported to CSV');
            }}>
              <Download className="h-4 w-4 mr-1.5" /> Export
            </Button>
          </div>
        </div>

        {/* ── Stats Grid ───────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<Users className="h-5 w-5" />}
            value={totalSessions}
            label="Total Sessions"
            delay={0}
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            value={completedSessions}
            label="Completed"
            colorClass="text-emerald-500"
            delay={60}
          />
          <StatCard
            icon={<AlertTriangle className="h-5 w-5" />}
            value={flaggedSessions}
            label="Flagged"
            colorClass="text-red-500"
            delay={120}
          />
          <StatCard
            icon={<BarChart3 className="h-5 w-5" />}
            value={avgRiskScore}
            label="Avg Risk Score"
            colorClass="text-amber-500"
            delay={180}
          />
        </div>

        {/* ── Charts ───────────────────────────────────── */}
        <div className="grid md:grid-cols-2 gap-5">
          <Card className="animate-fade-in-up stagger-3">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Risk Distribution</CardTitle>
              <CardDescription>Sessions by risk level</CardDescription>
            </CardHeader>
            <CardContent>
              {totalSessions === 0 ? (
                <EmptyState
                  icon={<BarChart3 className="h-8 w-8" />}
                  title="No data yet"
                  description="Risk distribution will appear once students complete exams."
                  className="py-8"
                />
              ) : (
                <>
                  <div className="h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={riskDistribution}
                          cx="50%" cy="50%"
                          innerRadius={55} outerRadius={80}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {riskDistribution.map((_, i) => (
                            <Cell key={i} fill={riskColors[i]} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-1">
                    {riskDistribution.map((entry, i) => (
                      <div key={entry.name} className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: riskColors[i] }} />
                        <span className="text-xs text-muted-foreground">{entry.name}: <strong>{entry.value}</strong></span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="animate-fade-in-up stagger-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Violation Types</CardTitle>
              <CardDescription>Most common violations detected</CardDescription>
            </CardHeader>
            <CardContent>
              {violationChartData.length === 0 ? (
                <EmptyState
                  icon={<AlertTriangle className="h-8 w-8" />}
                  title="No violations"
                  description="Violation data will appear once sessions are recorded."
                  className="py-8"
                />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={violationChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Sessions Table ────────────────────────────── */}
        <Card className="animate-fade-in-up stagger-5">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-3">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Exam Sessions
              </CardTitle>
              <CardDescription>View and manage all recorded sessions</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {sessions.length === 0 ? (
              <EmptyState
                icon={<FileText className="h-8 w-8" />}
                title="No sessions yet"
                description="Sessions will appear here once students start taking exams."
                className="py-12"
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-6">Student</TableHead>
                      <TableHead>Exam</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Risk</TableHead>
                      <TableHead>Events</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right pr-6">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map((session) => (
                      <TableRow key={session.id} className="hover:bg-muted/30">
                        <TableCell className="pl-6 font-medium">{session.studentName}</TableCell>
                        <TableCell className="text-muted-foreground text-sm max-w-[160px] truncate">
                          {session.examTitle}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(session.startTime).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <RiskScoreGauge score={session.riskScore} size="sm" showLabel={false} />
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">{session.events.length}</span>
                        </TableCell>
                        <TableCell>{statusPill(session.status)}</TableCell>
                        <TableCell className="text-right pr-6">
                          <div className="flex justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2"
                              onClick={() => handleViewDetails(session)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 px-2">
                                  <Download className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-popover border border-border">
                                <DropdownMenuItem onClick={() => handleDownloadReport(session)}>
                                  Download PDF
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => {
                                  exportSessionReportCSV(session);
                                  toast.success('Session exported to CSV');
                                }}>
                                  Download CSV
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Session Details Dialog ─────────────────────────────────────── */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              Session Details
            </DialogTitle>
            <DialogDescription>
              {selectedSession?.studentName} — {selectedSession?.examTitle}
            </DialogDescription>
          </DialogHeader>

          {selectedSession && (
            <ScrollArea className="flex-1 custom-scrollbar">
              <div className="space-y-5 pr-2">
                {/* Meta grid */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Student', value: selectedSession.studentName },
                    { label: 'Exam', value: selectedSession.examTitle },
                    { label: 'Score', value: selectedSession.score != null
                        ? `${selectedSession.score}/${selectedSession.totalQuestions}`
                        : 'N/A' },
                    { label: 'Duration', value: selectedSession.endTime
                        ? `${Math.round((new Date(selectedSession.endTime).getTime() - new Date(selectedSession.startTime).getTime()) / 60000)} min`
                        : 'In Progress' },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-border bg-muted/30 p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">{item.label}</p>
                      <p className="text-sm font-semibold text-foreground">{item.value}</p>
                    </div>
                  ))}
                </div>

                {/* Risk gauge */}
                <div className="flex justify-center py-2">
                  <RiskScoreGauge score={selectedSession.riskScore} size="lg" />
                </div>

                {/* AI Explanation */}
                <AIExplanationPanel session={selectedSession} />

                {/* Event timeline */}
                <div>
                  <p className="text-sm font-semibold text-foreground mb-3">
                    Behavioral Event Timeline
                    <span className="ml-2 text-xs text-muted-foreground font-normal">
                      ({selectedSession.events.length} events)
                    </span>
                  </p>
                  <SuspiciousEventTimeline events={selectedSession.events} maxItems={30} />
                </div>

                {/* Download button */}
                <Button
                  className="w-full gradient-primary text-white"
                  onClick={() => handleDownloadReport(selectedSession)}
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Full PDF Report
                </Button>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminDashboard;
