import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, FileText, MessageSquare, Plus, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Header } from '@/components/Header';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { useAppeal } from '@/contexts/AppealContext';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ExamSession, BehavioralEvent, AppealStatus } from '@/types';

const getStatusBadge = (status: AppealStatus) => {
  switch (status) {
    case 'pending':
      return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20"><Clock className="h-3 w-3 mr-1" /> Pending</Badge>;
    case 'approved':
      return <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20"><CheckCircle2 className="h-3 w-3 mr-1" /> Approved</Badge>;
    case 'rejected':
      return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20"><XCircle className="h-3 w-3 mr-1" /> Rejected</Badge>;
  }
};

const StudentAppeals = () => {
  const { user, isAuthenticated } = useAuth();
  const { sessions } = useExam();
  const { appeals, getAppealsByStudent, submitAppeal } = useAppeal();
  const navigate = useNavigate();

  const [showNewAppealDialog, setShowNewAppealDialog] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [selectedViolations, setSelectedViolations] = useState<string[]>([]);
  const [appealReason, setAppealReason] = useState('');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'student') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  const studentAppeals = user ? getAppealsByStudent(user.id) : [];
  
  // Get sessions that belong to this student and have violations
  const studentSessions = sessions.filter(
    (s) => s.userId === user?.id && s.events.length > 0
  );

  // Get sessions that haven't been appealed yet
  const appealableSessions = studentSessions.filter(
    (s) => !appeals.some((a) => a.sessionId === s.id)
  );

  const selectedSession = studentSessions.find((s) => s.id === selectedSessionId);

  const handleToggleViolation = (violationId: string) => {
    setSelectedViolations((prev) =>
      prev.includes(violationId)
        ? prev.filter((id) => id !== violationId)
        : [...prev, violationId]
    );
  };

  const handleSubmitAppeal = () => {
    if (!selectedSession || !user || selectedViolations.length === 0 || !appealReason.trim()) {
      toast.error('Please select violations and provide a reason');
      return;
    }

    submitAppeal({
      sessionId: selectedSession.id,
      studentId: user.id,
      studentName: user.name,
      examTitle: selectedSession.examTitle,
      violationIds: selectedViolations,
      reason: appealReason.trim(),
    });

    toast.success('Appeal submitted successfully');
    setShowNewAppealDialog(false);
    setSelectedSessionId('');
    setSelectedViolations([]);
    setAppealReason('');
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Appeals</h1>
            <p className="text-muted-foreground mt-1">
              Dispute flagged violations and track your appeal status.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/student')}>
              Back to Dashboard
            </Button>
            {appealableSessions.length > 0 && (
              <Button onClick={() => setShowNewAppealDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New Appeal
              </Button>
            )}
          </div>
        </div>

        {studentAppeals.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No Appeals Yet</h3>
              <p className="text-muted-foreground mb-4">
                You haven't submitted any appeals. If you believe a violation was flagged incorrectly, you can submit an appeal.
              </p>
              {appealableSessions.length > 0 && (
                <Button onClick={() => setShowNewAppealDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Submit an Appeal
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {studentAppeals.map((appeal) => (
              <Card key={appeal.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{appeal.examTitle}</CardTitle>
                      <CardDescription>
                        Submitted on {format(new Date(appeal.createdAt), 'MMM d, yyyy h:mm a')}
                      </CardDescription>
                    </div>
                    {getStatusBadge(appeal.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Disputed Violations</p>
                    <p className="text-sm text-foreground">{appeal.violationIds.length} violation(s) disputed</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Your Reason</p>
                    <p className="text-sm text-foreground">{appeal.reason}</p>
                  </div>
                  {appeal.adminResponse && (
                    <div className="p-4 rounded-lg bg-muted/30 border border-border">
                      <div className="flex items-center gap-2 mb-2">
                        <MessageSquare className="h-4 w-4 text-primary" />
                        <p className="text-sm font-medium text-foreground">Admin Response</p>
                      </div>
                      <p className="text-sm text-foreground">{appeal.adminResponse}</p>
                      {appeal.respondedAt && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Responded by {appeal.respondedBy} on {format(new Date(appeal.respondedAt), 'MMM d, yyyy h:mm a')}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* New Appeal Dialog */}
      <Dialog open={showNewAppealDialog} onOpenChange={setShowNewAppealDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit an Appeal</DialogTitle>
            <DialogDescription>
              Select the exam session and violations you want to dispute.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Select Exam Session</Label>
              <Select value={selectedSessionId} onValueChange={(value) => {
                setSelectedSessionId(value);
                setSelectedViolations([]);
              }}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Choose an exam session" />
                </SelectTrigger>
                <SelectContent>
                  {appealableSessions.map((session) => (
                    <SelectItem key={session.id} value={session.id}>
                      {session.examTitle} - {format(new Date(session.startTime), 'MMM d, yyyy')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedSession && (
              <div>
                <Label>Select Violations to Dispute</Label>
                <div className="mt-2 space-y-2 max-h-48 overflow-y-auto border border-border rounded-lg p-3">
                  {selectedSession.events.map((event) => (
                    <div key={event.id} className="flex items-start gap-3">
                      <Checkbox
                        id={event.id}
                        checked={selectedViolations.includes(event.id)}
                        onCheckedChange={() => handleToggleViolation(event.id)}
                      />
                      <label htmlFor={event.id} className="text-sm cursor-pointer">
                        <span className="font-medium text-foreground">{event.eventType.replace('_', ' ')}</span>
                        <span className="text-muted-foreground"> - {event.details}</span>
                        <span className="text-xs text-muted-foreground block">
                          {format(new Date(event.timestamp), 'h:mm:ss a')}
                        </span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <Label>Reason for Appeal</Label>
              <Textarea
                className="mt-1"
                placeholder="Explain why you believe these violations were flagged incorrectly..."
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewAppealDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmitAppeal}
              disabled={!selectedSessionId || selectedViolations.length === 0 || !appealReason.trim()}
            >
              Submit Appeal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentAppeals;
