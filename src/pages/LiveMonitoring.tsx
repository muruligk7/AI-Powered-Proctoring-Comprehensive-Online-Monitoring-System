import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RiskScoreGauge } from '@/components/RiskScoreGauge';
import { ViolationBadge } from '@/components/ViolationBadge';
import { AdminLayout } from '@/components/AdminSidebar';
import { EmptyState } from '@/components/EmptyState';
import { StatCard } from '@/components/StatCard';
import { Activity, Users, AlertTriangle, Clock, XCircle, Radio } from 'lucide-react';
import { ExamSession } from '@/types';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

const LiveMonitoring: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { activeSessions, terminateSession } = useExam();
  const [selectedSession, setSelectedSession] = useState<ExamSession | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showTerminateDialog, setShowTerminateDialog] = useState(false);
  const [sessionToTerminate, setSessionToTerminate] = useState<ExamSession | null>(null);
  const [terminateReason, setTerminateReason] = useState('');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') navigate('/login');
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedSession && !activeSessions.find(s => s.id === selectedSession.id)) {
      setSelectedSession(null);
    }
  }, [activeSessions, selectedSession]);

  const getElapsedTime = (startTime: Date) => {
    const elapsed = Math.floor((currentTime.getTime() - new Date(startTime).getTime()) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getRiskBadge = (score: number) => {
    if (score >= 60) return <Badge variant="destructive">High Risk</Badge>;
    if (score >= 30) return <Badge variant="secondary">Medium Risk</Badge>;
    return <Badge variant="outline" className="text-emerald-600 border-emerald-600/30">Low Risk</Badge>;
  };

  const handleTerminateClick = (session: ExamSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessionToTerminate(session);
    setTerminateReason('');
    setShowTerminateDialog(true);
  };

  const handleConfirmTerminate = async () => {
    if (sessionToTerminate) {
      await terminateSession(sessionToTerminate.id, terminateReason || undefined);
      toast.success(`Session for ${sessionToTerminate.studentName} has been terminated`);
      if (selectedSession?.id === sessionToTerminate.id) setSelectedSession(null);
    }
    setShowTerminateDialog(false);
    setSessionToTerminate(null);
    setTerminateReason('');
  };

  const activeCount = activeSessions.length;
  const highRiskCount = activeSessions.filter(s => s.riskScore >= 60).length;
  const totalViolations = activeSessions.reduce((sum, s) => sum + s.events.length, 0);

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 space-y-6 animate-fade-in">
        {/* ── Header ─────────────────────────────────── */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center h-9 w-9 rounded-xl bg-destructive/10">
            <Radio className="h-5 w-5 text-destructive" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-destructive">
              <span className="live-dot absolute inset-0 rounded-full bg-destructive animate-ping opacity-75" />
            </span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Live Monitoring</h1>
            <p className="text-sm text-muted-foreground">Real-time exam session oversight</p>
          </div>
        </div>

        {/* ── Stats ──────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard icon={<Users className="h-5 w-5" />} value={activeCount} label="Active Sessions" delay={0} />
          <StatCard icon={<AlertTriangle className="h-5 w-5" />} value={highRiskCount} label="High Risk" colorClass="text-red-500" delay={60} />
          <StatCard icon={<Activity className="h-5 w-5" />} value={totalViolations} label="Total Events" colorClass="text-amber-500" delay={120} />
        </div>

        {/* ── Sessions + Details ──────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Session list */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-primary" />
                  Active Exam Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {activeSessions.length === 0 ? (
                  <EmptyState
                    icon={<Users className="h-8 w-8" />}
                    title="No active sessions"
                    description="Sessions will appear here when students start their exams. Check back later."
                  />
                ) : (
                  <div className="space-y-3">
                    {activeSessions.map((session) => (
                      <button
                        key={session.id}
                        className={`w-full text-left p-4 rounded-xl border transition-all duration-150 ${
                          selectedSession?.id === session.id
                            ? 'border-primary bg-primary/5 shadow-sm shadow-primary/10'
                            : 'border-border hover:border-primary/40 hover:bg-muted/30'
                        }`}
                        onClick={() => setSelectedSession(session)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2.5">
                            <div className="relative h-2 w-2">
                              <span className="absolute inset-0 rounded-full bg-emerald-500" />
                              <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75" />
                            </div>
                            <span className="font-semibold text-sm text-foreground">{session.studentName}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {getRiskBadge(session.riskScore)}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={(e) => handleTerminateClick(session, e)}
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> End
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span className="truncate max-w-[160px]">{session.examTitle}</span>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {getElapsedTime(session.startTime)}
                            </span>
                            <span>{session.events.length} events</span>
                            <span className="font-semibold text-foreground">
                              {session.riskScore}%
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Detail panel */}
          <div>
            <Card className="sticky top-20">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Session Details</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedSession ? (
                  <div className="space-y-5">
                    <div className="text-center">
                      <p className="font-semibold text-foreground">{selectedSession.studentName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{selectedSession.examTitle}</p>
                    </div>

                    <div className="flex justify-center">
                      <RiskScoreGauge score={selectedSession.riskScore} size="md" />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="rounded-xl bg-muted/30 py-3">
                        <p className="text-xl font-bold text-foreground">{selectedSession.events.length}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Events</p>
                      </div>
                      <div className="rounded-xl bg-muted/30 py-3">
                        <p className="text-xl font-bold text-foreground font-mono">
                          {getElapsedTime(selectedSession.startTime)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">Elapsed</p>
                      </div>
                    </div>

                    <Button
                      variant="destructive"
                      className="w-full"
                      onClick={(e) => handleTerminateClick(selectedSession, e)}
                    >
                      <XCircle className="h-4 w-4 mr-2" /> Terminate Session
                    </Button>

                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                        Recent Events
                      </p>
                      <ScrollArea className="h-48 custom-scrollbar">
                        {selectedSession.events.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-4">No events yet</p>
                        ) : (
                          <div className="space-y-2">
                            {[...selectedSession.events].reverse().slice(0, 15).map((event) => (
                              <div key={event.id} className="flex items-center justify-between gap-2 py-1.5 border-b border-border/50 last:border-0">
                                <ViolationBadge eventType={event.eventType} severity={event.severity} />
                                <span className="text-xs text-muted-foreground font-mono flex-shrink-0">
                                  {new Date(event.timestamp).toLocaleTimeString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </ScrollArea>
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    icon={<Activity className="h-7 w-7" />}
                    title="No session selected"
                    description="Click on a session from the list to view real-time details."
                    className="py-8"
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* ── Terminate Dialog ─── */}
      <AlertDialog open={showTerminateDialog} onOpenChange={setShowTerminateDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Terminate Exam Session</AlertDialogTitle>
            <AlertDialogDescription>
              This will immediately end <strong>{sessionToTerminate?.studentName}'s</strong> exam session.
              The session will be marked as flagged.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-3">
            <Label htmlFor="terminate-reason" className="text-sm font-medium">Reason (optional)</Label>
            <Input
              id="terminate-reason"
              placeholder="e.g., Suspected cheating, Technical issues…"
              value={terminateReason}
              onChange={(e) => setTerminateReason(e.target.value)}
              className="mt-2"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmTerminate}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Terminate Session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default LiveMonitoring;
