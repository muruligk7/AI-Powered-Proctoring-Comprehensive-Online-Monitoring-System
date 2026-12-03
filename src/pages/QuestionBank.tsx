import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Save, X, ArrowLeft, BookOpen, Filter, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { AdminLayout } from '@/components/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { useQuestionBank } from '@/contexts/QuestionBankContext';
import { QuestionBankItem } from '@/types';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from 'sonner';

interface QuestionFormData {
  text: string;
  options: { id: string; text: string }[];
  correctAnswer: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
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
  category: '',
  difficulty: 'medium',
  tags: [],
};

const QuestionBank = () => {
  const { user, isAuthenticated } = useAuth();
  const { questions, categories, addQuestion, updateQuestion, deleteQuestion } = useQuestionBank();
  const navigate = useNavigate();
  
  const [showQuestionDialog, setShowQuestionDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuestionBankItem | null>(null);
  const [questionToDelete, setQuestionToDelete] = useState<string | null>(null);
  const [questionForm, setQuestionForm] = useState<QuestionFormData>(emptyQuestion);
  const [tagInput, setTagInput] = useState('');
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = q.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || q.category === categoryFilter;
    const matchesDifficulty = difficultyFilter === 'all' || q.difficulty === difficultyFilter;
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  const handleAddQuestion = () => {
    setEditingQuestion(null);
    setQuestionForm(emptyQuestion);
    setTagInput('');
    setShowQuestionDialog(true);
  };

  const handleEditQuestion = (question: QuestionBankItem) => {
    setEditingQuestion(question);
    setQuestionForm({
      text: question.text,
      options: question.options,
      correctAnswer: question.correctAnswer,
      category: question.category,
      difficulty: question.difficulty,
      tags: question.tags,
    });
    setTagInput(question.tags.join(', '));
    setShowQuestionDialog(true);
  };

  const handleDeleteClick = (questionId: string) => {
    setQuestionToDelete(questionId);
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (questionToDelete) {
      deleteQuestion(questionToDelete);
      toast.success('Question deleted');
      setShowDeleteDialog(false);
      setQuestionToDelete(null);
    }
  };

  const handleSaveQuestion = () => {
    if (!questionForm.text.trim()) {
      toast.error('Question text is required');
      return;
    }
    
    const emptyOptions = questionForm.options.filter(opt => !opt.text.trim());
    if (emptyOptions.length > 0) {
      toast.error('All options must have text');
      return;
    }

    if (!questionForm.category.trim()) {
      toast.error('Category is required');
      return;
    }

    const tags = tagInput.split(',').map(t => t.trim()).filter(t => t.length > 0);

    if (editingQuestion) {
      updateQuestion(editingQuestion.id, {
        text: questionForm.text,
        options: questionForm.options,
        correctAnswer: questionForm.correctAnswer,
        category: questionForm.category,
        difficulty: questionForm.difficulty,
        tags,
      });
      toast.success('Question updated');
    } else {
      addQuestion({
        text: questionForm.text,
        options: questionForm.options,
        correctAnswer: questionForm.correctAnswer,
        category: questionForm.category,
        difficulty: questionForm.difficulty,
        tags,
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

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-500/10 text-green-600 border-green-500/30';
      case 'medium': return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/30';
      case 'hard': return 'bg-red-500/10 text-red-600 border-red-500/30';
      default: return '';
    }
  };

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 animate-fade-in">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Question Bank</h1>
            <p className="text-muted-foreground mt-1 text-sm">Manage your pool of questions for randomized exams.</p>
          </div>
          <Button onClick={handleAddQuestion}>
            <Plus className="h-4 w-4 mr-2" />
            Add Question
          </Button>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search questions or tags..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[180px] bg-background">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="bg-popover border border-border">
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
                <SelectTrigger className="w-[150px] bg-background">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent className="bg-popover border border-border">
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl font-bold">{questions.length}</p>
              <p className="text-xs text-muted-foreground">Total Questions</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl font-bold">{categories.length}</p>
              <p className="text-xs text-muted-foreground">Categories</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl font-bold">{questions.filter(q => q.difficulty === 'easy').length}</p>
              <p className="text-xs text-muted-foreground">Easy</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-center">
              <p className="text-2xl font-bold">{questions.filter(q => q.difficulty === 'hard').length}</p>
              <p className="text-xs text-muted-foreground">Hard</p>
            </CardContent>
          </Card>
        </div>

        {/* Questions List */}
        <div className="space-y-4">
          {filteredQuestions.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No questions found</p>
                <p className="text-sm text-muted-foreground mb-4">
                  {searchQuery || categoryFilter !== 'all' || difficultyFilter !== 'all' 
                    ? 'Try adjusting your filters' 
                    : 'Add your first question to the bank'}
                </p>
                {!searchQuery && categoryFilter === 'all' && difficultyFilter === 'all' && (
                  <Button onClick={handleAddQuestion}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Question
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            filteredQuestions.map((question) => (
              <Card key={question.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-base font-medium">{question.text}</CardTitle>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <Badge variant="outline">{question.category}</Badge>
                        <Badge variant="outline" className={getDifficultyColor(question.difficulty)}>
                          {question.difficulty}
                        </Badge>
                        {question.tags.map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleEditQuestion(question)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDeleteClick(question.id)}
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
            ))
          )}
        </div>
      </div>

      {/* Question Dialog */}
      <Dialog open={showQuestionDialog} onOpenChange={setShowQuestionDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Input
                  id="category"
                  value={questionForm.category}
                  onChange={(e) => setQuestionForm(prev => ({ ...prev, category: e.target.value }))}
                  placeholder="e.g., Algorithms"
                  list="categories"
                />
                <datalist id="categories">
                  {categories.map(cat => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-2">
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select 
                  value={questionForm.difficulty} 
                  onValueChange={(value: 'easy' | 'medium' | 'hard') => 
                    setQuestionForm(prev => ({ ...prev, difficulty: value }))
                  }
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border">
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input
                id="tags"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="e.g., sorting, complexity, basics"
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this question from the bank? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default QuestionBank;
