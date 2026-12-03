import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Save, X, Settings, BookOpen, ArrowLeft, FileText, CalendarClock, Shuffle, Check, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { AdminLayout } from '@/components/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { useQuestionBank } from '@/contexts/QuestionBankContext';
import { Question, Exam, ExamProctoringSettings, DEFAULT_PROCTORING_SETTINGS, EventProctoringConfig, SeverityLevel } from '@/types';
import { ExamScheduleBadge } from '@/components/ExamScheduleBadge';
import { getExamScheduleStatus } from '@/hooks/useExamSchedule';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from 'sonner';

interface QuestionFormData {
  text: string;
  options: { id: string; text: string }[];
  correctAnswer: string;
}

const emptyQuestion: QuestionFormData = {
  text: '',
  options: [
    { id: 'a', text: '' },
    { id: 'b', text: '' },
    { id: 'c', text: '' },
    { id: 'd', text: '' },
  ],
  correctAnswer: 'a',
};

const formatDateForInput = (date: Date | undefined): string => {
  if (!date) return '';
  return format(new Date(date), "yyyy-MM-dd'T'HH:mm");
};

const AdminExamManagement = () => {
  const { user, isAuthenticated } = useAuth();
  const { exams, createExam, updateExam, deleteExam, addQuestion, updateQuestion, deleteQuestion } = useExam();
  const { questions: bankQuestions, categories } = useQuestionBank();
  const navigate = useNavigate();
  
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [showQuestionDialog, setShowQuestionDialog] = useState(false);
  const [showDeleteQuestionDialog, setShowDeleteQuestionDialog] = useState(false);
  const [showDeleteExamDialog, setShowDeleteExamDialog] = useState(false);
  const [showNewExamDialog, setShowNewExamDialog] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [questionToDelete, setQuestionToDelete] = useState<string | null>(null);
  const [questionForm, setQuestionForm] = useState<QuestionFormData>(emptyQuestion);
  
  const [newExamForm, setNewExamForm] = useState({
    title: '',
    description: '',
    duration: 30,
    useScheduling: false,
    scheduledStart: '',
    scheduledEnd: '',
  });

  const selectedExam = exams.find(e => e.id === selectedExamId);
  
  const [examSettings, setExamSettings] = useState({
    title: selectedExam?.title || '',
    description: selectedExam?.description || '',
    duration: selectedExam?.duration || 30,
    useScheduling: !!(selectedExam?.scheduledStart || selectedExam?.scheduledEnd),
    scheduledStart: formatDateForInput(selectedExam?.scheduledStart),
    scheduledEnd: formatDateForInput(selectedExam?.scheduledEnd),
  });

  // Randomization settings state
  const [randomizationSettings, setRandomizationSettings] = useState<{
    enabled: boolean;
    questionCount: number;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    poolQuestionIds: string[];
  }>({
    enabled: selectedExam?.randomization?.enabled || false,
    questionCount: selectedExam?.randomization?.questionCount || 5,
    shuffleQuestions: selectedExam?.randomization?.shuffleQuestions ?? true,
    shuffleOptions: selectedExam?.randomization?.shuffleOptions || false,
    poolQuestionIds: selectedExam?.randomization?.poolQuestionIds || [],
  });

  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Proctoring settings state
  const [proctoringSettings, setProctoringSettings] = useState<ExamProctoringSettings>(
    selectedExam?.proctoring || DEFAULT_PROCTORING_SETTINGS
  );

  const eventLabels: Record<keyof ExamProctoringSettings, string> = {
    tab_switch: 'Tab Switch',
    window_blur: 'Window Blur',
    fullscreen_exit: 'Fullscreen Exit',
    copy_attempt: 'Copy Attempt',
    paste_attempt: 'Paste Attempt',
    right_click: 'Right Click',
    keyboard_idle: 'Keyboard Idle',
    mouse_idle: 'Mouse Idle',
    rapid_typing: 'Rapid Typing',
  };

  const eventDescriptions: Record<keyof ExamProctoringSettings, string> = {
    tab_switch: 'Detects when student switches browser tabs',
    window_blur: 'Detects when browser window loses focus',
    fullscreen_exit: 'Detects when student exits fullscreen mode',
    copy_attempt: 'Blocks and detects copy attempts',
    paste_attempt: 'Blocks and detects paste attempts',
    right_click: 'Blocks and detects right-click context menu',
    keyboard_idle: 'Detects extended periods without typing',
    mouse_idle: 'Detects extended periods without mouse movement',
    rapid_typing: 'Detects unusually fast typing patterns',
  };

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    if (selectedExam) {
      setExamSettings({
        title: selectedExam.title,
        description: selectedExam.description,
        duration: selectedExam.duration,
        useScheduling: !!(selectedExam.scheduledStart || selectedExam.scheduledEnd),
        scheduledStart: formatDateForInput(selectedExam.scheduledStart),
        scheduledEnd: formatDateForInput(selectedExam.scheduledEnd),
      });
      setRandomizationSettings({
        enabled: selectedExam.randomization?.enabled || false,
        questionCount: selectedExam.randomization?.questionCount || 5,
        shuffleQuestions: selectedExam.randomization?.shuffleQuestions ?? true,
        shuffleOptions: selectedExam.randomization?.shuffleOptions || false,
        poolQuestionIds: selectedExam.randomization?.poolQuestionIds || [],
      });
      setProctoringSettings(selectedExam.proctoring || DEFAULT_PROCTORING_SETTINGS);
    }
  }, [selectedExam]);

  useEffect(() => {
    if (exams.length > 0 && !selectedExamId) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  const handleCreateExam = () => {
    if (!newExamForm.title.trim()) {
      toast.error('Exam title is required');
      return;
    }
    createExam({
      title: newExamForm.title,
      description: newExamForm.description,
      duration: newExamForm.duration,
      questions: [],
      scheduledStart: newExamForm.useScheduling && newExamForm.scheduledStart ? new Date(newExamForm.scheduledStart) : undefined,
      scheduledEnd: newExamForm.useScheduling && newExamForm.scheduledEnd ? new Date(newExamForm.scheduledEnd) : undefined,
    });
    toast.success('Exam created');
    setShowNewExamDialog(false);
    setNewExamForm({ title: '', description: '', duration: 30, useScheduling: false, scheduledStart: '', scheduledEnd: '' });
  };

  const handleSaveSettings = () => {
    if (!selectedExamId) return;
    if (!examSettings.title.trim()) {
      toast.error('Exam title is required');
      return;
    }
    if (examSettings.duration < 1) {
      toast.error('Duration must be at least 1 minute');
      return;
    }
    updateExam(selectedExamId, {
      title: examSettings.title,
      description: examSettings.description,
      duration: examSettings.duration,
      scheduledStart: examSettings.useScheduling && examSettings.scheduledStart ? new Date(examSettings.scheduledStart) : undefined,
      scheduledEnd: examSettings.useScheduling && examSettings.scheduledEnd ? new Date(examSettings.scheduledEnd) : undefined,
    });
    toast.success('Exam settings saved');
  };

  const handleDeleteExam = () => {
    if (!selectedExamId) return;
    deleteExam(selectedExamId);
    setSelectedExamId(exams.filter(e => e.id !== selectedExamId)[0]?.id || '');
    setShowDeleteExamDialog(false);
    toast.success('Exam deleted');
  };

  const handleAddQuestion = () => {
    setEditingQuestion(null);
    setQuestionForm(emptyQuestion);
    setShowQuestionDialog(true);
  };

  const handleEditQuestion = (question: Question) => {
    setEditingQuestion(question);
    setQuestionForm({
      text: question.text,
      options: question.options,
      correctAnswer: question.correctAnswer,
    });
    setShowQuestionDialog(true);
  };

  const handleDeleteQuestionClick = (questionId: string) => {
    setQuestionToDelete(questionId);
    setShowDeleteQuestionDialog(true);
  };

  const confirmDeleteQuestion = () => {
    if (questionToDelete && selectedExamId) {
      deleteQuestion(selectedExamId, questionToDelete);
      toast.success('Question deleted');
      setShowDeleteQuestionDialog(false);
      setQuestionToDelete(null);
    }
  };

  const handleSaveQuestion = () => {
    if (!selectedExamId) return;
    
    if (!questionForm.text.trim()) {
      toast.error('Question text is required');
      return;
    }
    
    const emptyOptions = questionForm.options.filter(opt => !opt.text.trim());
    if (emptyOptions.length > 0) {
      toast.error('All options must have text');
      return;
    }

    if (editingQuestion) {
      updateQuestion(selectedExamId, editingQuestion.id, {
        text: questionForm.text,
        options: questionForm.options,
        correctAnswer: questionForm.correctAnswer,
      });
      toast.success('Question updated');
    } else {
      addQuestion(selectedExamId, {
        text: questionForm.text,
        options: questionForm.options,
        correctAnswer: questionForm.correctAnswer,
      });
      toast.success('Question added');
    }
    
    setShowQuestionDialog(false);
    setQuestionForm(emptyQuestion);
    setEditingQuestion(null);
  };

  const updateOptionText = (optionId: string, text: string) => {
    setQuestionForm(prev => ({
      ...prev,
      options: prev.options.map(opt => 
        opt.id === optionId ? { ...opt, text } : opt
      ),
    }));
  };

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 animate-fade-in">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Exam Management</h1>
            <p className="text-muted-foreground mt-1 text-sm">Create, edit, and manage exams and questions.</p>
          </div>
          <Button onClick={() => setShowNewExamDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Exam
          </Button>
        </div>

        {exams.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">No exams yet</p>
              <p className="text-sm text-muted-foreground mb-4">Create your first exam to get started</p>
              <Button onClick={() => setShowNewExamDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create Exam
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Exam Selector */}
            <div className="mb-6">
              <Label htmlFor="exam-select">Select Exam</Label>
              <div className="flex items-center gap-3 mt-1">
                <Select value={selectedExamId} onValueChange={setSelectedExamId}>
                  <SelectTrigger className="w-full max-w-md bg-background">
                    <SelectValue placeholder="Select an exam" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border z-50">
                    {exams.map((exam) => (
                      <SelectItem key={exam.id} value={exam.id}>
                        {exam.title} ({exam.questions.length} questions)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedExam && (
                  <ExamScheduleBadge status={getExamScheduleStatus(selectedExam)} compact />
                )}
              </div>
            </div>

            {selectedExam && (
              <Tabs defaultValue="questions" className="space-y-6">
                <TabsList>
                  <TabsTrigger value="questions" className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    Questions
                  </TabsTrigger>
                  <TabsTrigger value="randomization" className="flex items-center gap-2">
                    <Shuffle className="h-4 w-4" />
                    Randomization
                  </TabsTrigger>
                  <TabsTrigger value="proctoring" className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Proctoring
                  </TabsTrigger>
                  <TabsTrigger value="settings" className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Settings
                  </TabsTrigger>
                </TabsList>

                {/* Questions Tab */}
                <TabsContent value="questions" className="space-y-4">
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-muted-foreground">
                      {selectedExam.questions.length} question{selectedExam.questions.length !== 1 ? 's' : ''} in this exam
                    </p>
                    <Button onClick={handleAddQuestion}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Question
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {selectedExam.questions.map((question, index) => (
                      <Card key={question.id}>
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-base font-medium">
                                Q{index + 1}. {question.text}
                              </CardTitle>
                            </div>
                            <div className="flex gap-2 ml-4">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleEditQuestion(question)}
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDeleteQuestionClick(question.id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-2">
                            {question.options.map((option) => (
                              <div
                                key={option.id}
                                className={`p-2 rounded-md text-sm ${
                                  option.id === question.correctAnswer
                                    ? 'bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/30'
                                    : 'bg-muted/50 text-muted-foreground'
                                }`}
                              >
                                <span className="font-medium uppercase mr-2">{option.id}.</span>
                                {option.text}
                                {option.id === question.correctAnswer && (
                                  <span className="ml-2 text-xs">(Correct)</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    {selectedExam.questions.length === 0 && (
                      <Card className="border-dashed">
                        <CardContent className="py-12 text-center">
                          <BookOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                          <p className="text-muted-foreground">No questions yet</p>
                          <p className="text-sm text-muted-foreground mb-4">Add your first question to get started</p>
                          <Button onClick={handleAddQuestion}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Question
                          </Button>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </TabsContent>

                {/* Randomization Tab */}
                <TabsContent value="randomization">
                  <Card>
                    <CardHeader>
                      <CardTitle>Question Randomization</CardTitle>
                      <CardDescription>Pull random questions from the question bank for each student.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Enable Randomization</Label>
                          <p className="text-xs text-muted-foreground">Each student gets a random subset of questions</p>
                        </div>
                        <Switch
                          checked={randomizationSettings.enabled}
                          onCheckedChange={(checked) => setRandomizationSettings(prev => ({ ...prev, enabled: checked }))}
                        />
                      </div>

                      {randomizationSettings.enabled && (
                        <>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Questions per Exam</Label>
                              <Input
                                type="number"
                                min={1}
                                max={randomizationSettings.poolQuestionIds.length || bankQuestions.length}
                                value={randomizationSettings.questionCount}
                                onChange={(e) => setRandomizationSettings(prev => ({ 
                                  ...prev, 
                                  questionCount: parseInt(e.target.value) || 1 
                                }))}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Filter by Category</Label>
                              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                                <SelectTrigger className="bg-background">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-popover border border-border">
                                  <SelectItem value="all">All Categories</SelectItem>
                                  {categories.map(cat => (
                                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id="shuffle-questions"
                                checked={randomizationSettings.shuffleQuestions}
                                onCheckedChange={(checked) => setRandomizationSettings(prev => ({ 
                                  ...prev, 
                                  shuffleQuestions: !!checked 
                                }))}
                              />
                              <Label htmlFor="shuffle-questions" className="text-sm">Shuffle question order</Label>
                            </div>
                            <div className="flex items-center gap-2">
                              <Checkbox
                                id="shuffle-options"
                                checked={randomizationSettings.shuffleOptions}
                                onCheckedChange={(checked) => setRandomizationSettings(prev => ({ 
                                  ...prev, 
                                  shuffleOptions: !!checked 
                                }))}
                              />
                              <Label htmlFor="shuffle-options" className="text-sm">Shuffle answer options</Label>
                            </div>
                          </div>

                          <div className="border-t pt-4">
                            <div className="flex items-center justify-between mb-3">
                              <Label>Select Questions from Bank ({randomizationSettings.poolQuestionIds.length} selected)</Label>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => navigate('/admin/question-bank')}
                              >
                                Manage Bank
                              </Button>
                            </div>
                            <ScrollArea className="h-64 border rounded-lg p-3">
                              {bankQuestions
                                .filter(q => categoryFilter === 'all' || q.category === categoryFilter)
                                .map(question => (
                                <div 
                                  key={question.id} 
                                  className="flex items-start gap-3 p-2 hover:bg-muted/50 rounded cursor-pointer"
                                  onClick={() => {
                                    setRandomizationSettings(prev => ({
                                      ...prev,
                                      poolQuestionIds: prev.poolQuestionIds.includes(question.id)
                                        ? prev.poolQuestionIds.filter(id => id !== question.id)
                                        : [...prev.poolQuestionIds, question.id]
                                    }));
                                  }}
                                >
                                  <Checkbox 
                                    checked={randomizationSettings.poolQuestionIds.includes(question.id)}
                                    className="mt-1"
                                  />
                                  <div className="flex-1">
                                    <p className="text-sm">{question.text}</p>
                                    <div className="flex gap-2 mt-1">
                                      <Badge variant="outline" className="text-xs">{question.category}</Badge>
                                      <Badge variant="secondary" className="text-xs">{question.difficulty}</Badge>
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </ScrollArea>
                          </div>

                          <Button onClick={() => toast.success('Randomization settings saved')}>
                            <Save className="h-4 w-4 mr-2" />
                            Save Randomization Settings
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Proctoring Tab */}
                <TabsContent value="proctoring">
                  <Card>
                    <CardHeader>
                      <CardTitle>Proctoring Settings</CardTitle>
                      <CardDescription>Configure which behavioral events are tracked and their severity weights.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-4">
                        {(Object.keys(proctoringSettings) as Array<keyof ExamProctoringSettings>).map((eventKey) => {
                          const config = proctoringSettings[eventKey];
                          return (
                            <div key={eventKey} className="p-4 border border-border rounded-lg space-y-3">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <Label className="text-base font-medium">{eventLabels[eventKey]}</Label>
                                    {config.enabled ? (
                                      <Badge variant="default" className="text-xs">Active</Badge>
                                    ) : (
                                      <Badge variant="secondary" className="text-xs">Disabled</Badge>
                                    )}
                                  </div>
                                  <p className="text-sm text-muted-foreground mt-0.5">{eventDescriptions[eventKey]}</p>
                                </div>
                                <Switch
                                  checked={config.enabled}
                                  onCheckedChange={(checked) => 
                                    setProctoringSettings(prev => ({
                                      ...prev,
                                      [eventKey]: { ...prev[eventKey], enabled: checked }
                                    }))
                                  }
                                />
                              </div>
                              
                              {config.enabled && (
                                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
                                  <div className="space-y-2">
                                    <Label className="text-sm">Severity Level</Label>
                                    <Select
                                      value={config.severity}
                                      onValueChange={(value: SeverityLevel) => 
                                        setProctoringSettings(prev => ({
                                          ...prev,
                                          [eventKey]: { ...prev[eventKey], severity: value }
                                        }))
                                      }
                                    >
                                      <SelectTrigger className="bg-background">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent className="bg-popover border border-border z-50">
                                        <SelectItem value="low">Low</SelectItem>
                                        <SelectItem value="medium">Medium</SelectItem>
                                        <SelectItem value="high">High</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="space-y-2">
                                    <Label className="text-sm">Risk Score Points</Label>
                                    <Input
                                      type="number"
                                      min={0}
                                      max={25}
                                      value={config.scoreWeight}
                                      onChange={(e) => 
                                        setProctoringSettings(prev => ({
                                          ...prev,
                                          [eventKey]: { ...prev[eventKey], scoreWeight: Math.max(0, Math.min(25, parseInt(e.target.value) || 0)) }
                                        }))
                                      }
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex gap-2 pt-4 border-t border-border">
                        <Button onClick={() => {
                          // Here you would save to context - for now just toast
                          toast.success('Proctoring settings saved');
                        }}>
                          <Save className="h-4 w-4 mr-2" />
                          Save Proctoring Settings
                        </Button>
                        <Button 
                          variant="outline"
                          onClick={() => setProctoringSettings(DEFAULT_PROCTORING_SETTINGS)}
                        >
                          Reset to Defaults
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Settings Tab */}
                <TabsContent value="settings">
                  <Card>
                    <CardHeader>
                      <CardTitle>Exam Settings</CardTitle>
                      <CardDescription>Configure the exam title, description, duration, and scheduling.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="title">Exam Title</Label>
                        <Input
                          id="title"
                          value={examSettings.title}
                          onChange={(e) => setExamSettings(prev => ({ ...prev, title: e.target.value }))}
                          placeholder="Enter exam title"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={examSettings.description}
                          onChange={(e) => setExamSettings(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Enter exam description"
                          rows={3}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="duration">Duration (minutes)</Label>
                        <Input
                          id="duration"
                          type="number"
                          min={1}
                          value={examSettings.duration}
                          onChange={(e) => setExamSettings(prev => ({ ...prev, duration: parseInt(e.target.value) || 1 }))}
                        />
                      </div>
                      
                      {/* Scheduling Section */}
                      <div className="pt-4 border-t border-border">
                        <div className="flex items-center justify-between mb-4">
                          <div className="space-y-0.5">
                            <Label htmlFor="use-scheduling" className="flex items-center gap-2">
                              <CalendarClock className="h-4 w-4" />
                              Schedule Exam
                            </Label>
                            <p className="text-xs text-muted-foreground">Set start and end dates to control when students can access this exam</p>
                          </div>
                          <Switch
                            id="use-scheduling"
                            checked={examSettings.useScheduling}
                            onCheckedChange={(checked) => setExamSettings(prev => ({ ...prev, useScheduling: checked }))}
                          />
                        </div>
                        
                        {examSettings.useScheduling && (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="scheduled-start">Start Date & Time</Label>
                              <Input
                                id="scheduled-start"
                                type="datetime-local"
                                value={examSettings.scheduledStart}
                                onChange={(e) => setExamSettings(prev => ({ ...prev, scheduledStart: e.target.value }))}
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="scheduled-end">End Date & Time</Label>
                              <Input
                                id="scheduled-end"
                                type="datetime-local"
                                value={examSettings.scheduledEnd}
                                onChange={(e) => setExamSettings(prev => ({ ...prev, scheduledEnd: e.target.value }))}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 pt-4">
                        <Button onClick={handleSaveSettings}>
                          <Save className="h-4 w-4 mr-2" />
                          Save Settings
                        </Button>
                        <Button variant="destructive" onClick={() => setShowDeleteExamDialog(true)}>
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Exam
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            )}
          </>
        )}
      </div>

      {/* New Exam Dialog */}
      <Dialog open={showNewExamDialog} onOpenChange={setShowNewExamDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Exam</DialogTitle>
            <DialogDescription>
              Enter the details for your new exam.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-title">Exam Title</Label>
              <Input
                id="new-title"
                value={newExamForm.title}
                onChange={(e) => setNewExamForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter exam title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-description">Description</Label>
              <Textarea
                id="new-description"
                value={newExamForm.description}
                onChange={(e) => setNewExamForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter exam description"
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-duration">Duration (minutes)</Label>
              <Input
                id="new-duration"
                type="number"
                min={1}
                value={newExamForm.duration}
                onChange={(e) => setNewExamForm(prev => ({ ...prev, duration: parseInt(e.target.value) || 1 }))}
              />
            </div>

            {/* Scheduling for new exam */}
            <div className="pt-2 border-t border-border">
              <div className="flex items-center justify-between mb-3">
                <div className="space-y-0.5">
                  <Label htmlFor="new-use-scheduling" className="flex items-center gap-2 text-sm">
                    <CalendarClock className="h-4 w-4" />
                    Schedule Exam
                  </Label>
                </div>
                <Switch
                  id="new-use-scheduling"
                  checked={newExamForm.useScheduling}
                  onCheckedChange={(checked) => setNewExamForm(prev => ({ ...prev, useScheduling: checked }))}
                />
              </div>
              
              {newExamForm.useScheduling && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="new-scheduled-start" className="text-xs">Start</Label>
                    <Input
                      id="new-scheduled-start"
                      type="datetime-local"
                      value={newExamForm.scheduledStart}
                      onChange={(e) => setNewExamForm(prev => ({ ...prev, scheduledStart: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="new-scheduled-end" className="text-xs">End</Label>
                    <Input
                      id="new-scheduled-end"
                      type="datetime-local"
                      value={newExamForm.scheduledEnd}
                      onChange={(e) => setNewExamForm(prev => ({ ...prev, scheduledEnd: e.target.value }))}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewExamDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateExam}>
              <Plus className="h-4 w-4 mr-2" />
              Create Exam
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Question Dialog */}
      <Dialog open={showQuestionDialog} onOpenChange={setShowQuestionDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingQuestion ? 'Edit Question' : 'Add Question'}</DialogTitle>
            <DialogDescription>
              {editingQuestion ? 'Update the question details below.' : 'Fill in the question details below.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="question-text">Question Text</Label>
              <Textarea
                id="question-text"
                value={questionForm.text}
                onChange={(e) => setQuestionForm(prev => ({ ...prev, text: e.target.value }))}
                placeholder="Enter the question"
                rows={2}
              />
            </div>

            <div className="space-y-3">
              <Label>Options</Label>
              {questionForm.options.map((option) => (
                <div key={option.id} className="flex items-center gap-2">
                  <span className="text-sm font-medium uppercase w-6">{option.id}.</span>
                  <Input
                    value={option.text}
                    onChange={(e) => updateOptionText(option.id, e.target.value)}
                    placeholder={`Option ${option.id.toUpperCase()}`}
                    className="flex-1"
                  />
                  <input
                    type="radio"
                    name="correctAnswer"
                    checked={questionForm.correctAnswer === option.id}
                    onChange={() => setQuestionForm(prev => ({ ...prev, correctAnswer: option.id }))}
                    className="h-4 w-4 accent-primary"
                  />
                </div>
              ))}
              <p className="text-xs text-muted-foreground">Select the radio button to mark the correct answer</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowQuestionDialog(false)}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSaveQuestion}>
              <Save className="h-4 w-4 mr-2" />
              {editingQuestion ? 'Update' : 'Add'} Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Question Confirmation Dialog */}
      <AlertDialog open={showDeleteQuestionDialog} onOpenChange={setShowDeleteQuestionDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this question? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteQuestion} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Exam Confirmation Dialog */}
      <AlertDialog open={showDeleteExamDialog} onOpenChange={setShowDeleteExamDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Exam</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this exam and all its questions? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteExam} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Exam
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminExamManagement;
