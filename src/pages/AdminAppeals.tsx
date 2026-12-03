import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, FileText, MessageSquare, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminLayout } from '@/components/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { useAppeal } from '@/contexts/AppealContext';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ViolationBadge } from '@/components/ViolationBadge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Appeal, AppealStatus, BehavioralEvent } from '@/types';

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

const AdminAppeals = () => {
  const { user, isAuthenticated } = useAuth();
  const { sessions, getSession } = useExam();
  const { appeals, getPendingAppeals, respondToAppeal } = useAppeal();
  const navigate = useNavigate();

  const [selectedAppeal, setSelectedAppeal] = useState<Appeal | null>(null);
  const [showResponseDialog, setShowResponseDialog] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [responseAction, setResponseAction] = useState<'approved' | 'rejected' | null>(null);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  const pendingAppeals = getPendingAppeals();
  const resolvedAppeals = appeals.filter((a) => a.status !== 'pending');

  const getDisputedViolations = (appeal: Appeal): BehavioralEvent[] => {
    const session = getSession(appeal.sessionId);
    if (!session) return [];
    return session.events.filter((e) => appeal.violationIds.includes(e.id));
  };

  const handleOpenResponse = (appeal: Appeal, action: 'approved' | 'rejected') => {
    setSelectedAppeal(appeal);
    setResponseAction(action);
    setResponseText('');
    setShowResponseDialog(true);
  };

  const handleSubmitResponse = () => {
    if (!selectedAppeal || !responseAction || !user) return;

    respondToAppeal(selectedAppeal.id, responseAction, responseText.trim(), user.name);
    toast.success(`Appeal ${responseAction}`);
    setShowResponseDialog(false);
    setSelectedAppeal(null);
    setResponseAction(null);
    setResponseText('');
  };

  const AppealCard = ({ appeal, showActions = false }: { appeal: Appeal; showActions?: boolean }) => {
    const disputedViolations = getDisputedViolations(appeal);

    return (
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg">{appeal.studentName}</CardTitle>
              <CardDescription>
                {appeal.examTitle} • Submitted {format(new Date(appeal.createdAt), 'MMM d, yyyy h:mm a')}
              </CardDescription>
            </div>
            {getStatusBadge(appeal.status)}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-2">Disputed Violations</p>
            <div className="space-y-2">
              {disputedViolations.map((violation) => (
                <div key={violation.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <ViolationBadge eventType={violation.eventType} severity={violation.severity} />
                    <span className="text-sm text-muted-foreground">{violation.details}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {format(new Date(violation.timestamp), 'h:mm:ss a')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">Student's Reason</p>
            <p className="text-sm text-foreground p-3 rounded-lg bg-muted/30">{appeal.reason}</p>
          </div>

          {appeal.adminResponse && (
            <div className="p-4 rounded-lg border border-border">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare className="h-4 w-4 text-primary" />
                <p className="text-sm font-medium text-foreground">Your Response</p>
              </div>
              <p className="text-sm text-foreground">{appeal.adminResponse}</p>
              {appeal.respondedAt && (
                <p className="text-xs text-muted-foreground mt-2">
                  Responded by {appeal.respondedBy} on {format(new Date(appeal.respondedAt), 'MMM d, yyyy h:mm a')}
                </p>
              )}
            </div>
          )}

          {showActions && (
            <div className="flex gap-2 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => handleOpenResponse(appeal, 'rejected')}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Button
                className="flex-1"
                onClick={() => handleOpenResponse(appeal, 'approved')}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Approve
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Appeal Management</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Review and respond to student appeals for flagged violations.
          </p>
        </div>

        <Tabs defaultValue="pending" className="space-y-6">
          <TabsList>
            <TabsTrigger value="pending" className="relative">
              Pending
              {pendingAppeals.length > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-amber-500 text-white">
                  {pendingAppeals.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="resolved">Resolved</TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            {pendingAppeals.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <CheckCircle2 className="h-12 w-12 mx-auto text-green-500 mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">All Caught Up!</h3>
                  <p className="text-muted-foreground">No pending appeals to review.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingAppeals.map((appeal) => (
                  <AppealCard key={appeal.id} appeal={appeal} showActions />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="resolved">
            {resolvedAppeals.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">No Resolved Appeals</h3>
                  <p className="text-muted-foreground">Resolved appeals will appear here.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {resolvedAppeals.map((appeal) => (
                  <AppealCard key={appeal.id} appeal={appeal} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Response Dialog */}
      <Dialog open={showResponseDialog} onOpenChange={setShowResponseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {responseAction === 'approved' ? 'Approve Appeal' : 'Reject Appeal'}
            </DialogTitle>
            <DialogDescription>
              Provide a response to the student explaining your decision.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Response (optional)</Label>
              <Textarea
                className="mt-1"
                placeholder="Enter your response to the student..."
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResponseDialog(false)}>
              Cancel
            </Button>
            <Button
              variant={responseAction === 'approved' ? 'default' : 'destructive'}
              onClick={handleSubmitResponse}
            >
              {responseAction === 'approved' ? 'Approve' : 'Reject'} Appeal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminAppeals;
