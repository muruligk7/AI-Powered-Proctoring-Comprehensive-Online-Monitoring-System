import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Search, Filter, GraduationCap, Award, TrendingUp, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AdminLayout } from '@/components/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface GradeRecord {
  sessionId: string;
  studentId: string;
  studentName: string;
  examId: string;
  examTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  grade: string;
  date: Date;
  status: 'completed' | 'flagged' | 'in_progress';
  riskScore: number;
}

const getGradeLetter = (pct: number): string => {
  if (pct >= 90) return 'A';
  if (pct >= 80) return 'B';
  if (pct >= 70) return 'C';
  if (pct >= 60) return 'D';
  return 'F';
};

const getGradeColor = (grade: string): string => {
  switch (grade) {
    case 'A': return 'bg-green-500/10 text-green-600';
    case 'B': return 'bg-blue-500/10 text-blue-600';
    case 'C': return 'bg-yellow-500/10 text-yellow-600';
    case 'D': return 'bg-orange-500/10 text-orange-600';
    default: return 'bg-destructive/10 text-destructive';
  }
};

const AdminGradebook = () => {
  const { user, isAuthenticated } = useAuth();
  const { sessions, exams } = useExam();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [examFilter, setExamFilter] = useState<string>('all');
  const [gradeFilter, setGradeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  // Transform sessions into grade records
  const gradeRecords: GradeRecord[] = useMemo(() => {
    return sessions
      .filter(session => session.score !== undefined && session.totalQuestions !== undefined)
      .map(session => {
        const percentage = Math.round((session.score! / session.totalQuestions!) * 100);
        return {
          sessionId: session.id,
          studentId: session.userId,
          studentName: session.studentName,
          examId: session.examId,
          examTitle: session.examTitle,
          score: session.score!,
          totalQuestions: session.totalQuestions!,
          percentage,
          grade: getGradeLetter(percentage),
          date: new Date(session.startTime),
          status: session.status,
          riskScore: session.riskScore,
        };
      });
  }, [sessions]);

  // Apply filters
  const filteredRecords = useMemo(() => {
    return gradeRecords.filter(record => {
      const matchesSearch = record.studentName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesExam = examFilter === 'all' || record.examId === examFilter;
      const matchesGrade = gradeFilter === 'all' || record.grade === gradeFilter;
      const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
      return matchesSearch && matchesExam && matchesGrade && matchesStatus;
    });
  }, [gradeRecords, searchTerm, examFilter, gradeFilter, statusFilter]);

  // Calculate statistics
  const stats = useMemo(() => {
    if (filteredRecords.length === 0) {
      return { avgScore: 0, passRate: 0, highestScore: 0, lowestScore: 0 };
    }
    const scores = filteredRecords.map(r => r.percentage);
    return {
      avgScore: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      passRate: Math.round((filteredRecords.filter(r => r.percentage >= 60).length / filteredRecords.length) * 100),
      highestScore: Math.max(...scores),
      lowestScore: Math.min(...scores),
    };
  }, [filteredRecords]);

  // Grade distribution
  const gradeDistribution = useMemo(() => {
    const dist = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    filteredRecords.forEach(r => {
      dist[r.grade as keyof typeof dist]++;
    });
    return dist;
  }, [filteredRecords]);

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['Student Name', 'Exam', 'Score', 'Total Questions', 'Percentage', 'Grade', 'Date', 'Status', 'Risk Score'];
    const rows = filteredRecords.map(record => [
      record.studentName,
      record.examTitle,
      record.score.toString(),
      record.totalQuestions.toString(),
      `${record.percentage}%`,
      record.grade,
      format(record.date, 'yyyy-MM-dd HH:mm'),
      record.status,
      record.riskScore.toString(),
    ]);

    const escapeCsvValue = (value: string): string => {
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(escapeCsvValue).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `gradebook-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('Gradebook exported to CSV');
  };

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 animate-fade-in">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
              <GraduationCap className="h-8 w-8 text-primary" />
              Gradebook
            </h1>
            <p className="text-muted-foreground mt-1">View and export student grades across all exams.</p>
          </div>
          <Button onClick={handleExportCSV} disabled={filteredRecords.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Award className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.avgScore}%</p>
                  <p className="text-xs text-muted-foreground">Average Score</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <TrendingUp className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.passRate}%</p>
                  <p className="text-xs text-muted-foreground">Pass Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10">
                  <TrendingUp className="h-5 w-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.highestScore}%</p>
                  <p className="text-xs text-muted-foreground">Highest Score</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-500/10">
                  <TrendingDown className="h-5 w-5 text-orange-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{stats.lowestScore}%</p>
                  <p className="text-xs text-muted-foreground">Lowest Score</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Grade Distribution */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Grade Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-24">
              {Object.entries(gradeDistribution).map(([grade, count]) => {
                const maxCount = Math.max(...Object.values(gradeDistribution), 1);
                const height = (count / maxCount) * 100;
                return (
                  <div key={grade} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className={`w-full rounded-t-md transition-all ${getGradeColor(grade).split(' ')[0]}`}
                      style={{ height: `${Math.max(height, 5)}%` }}
                    />
                    <span className="text-xs font-medium text-foreground">{grade}</span>
                    <span className="text-xs text-muted-foreground">{count}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Search Student</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Exam</Label>
                <Select value={examFilter} onValueChange={setExamFilter}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="All Exams" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border z-50">
                    <SelectItem value="all">All Exams</SelectItem>
                    {exams.map(exam => (
                      <SelectItem key={exam.id} value={exam.id}>{exam.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Grade</Label>
                <Select value={gradeFilter} onValueChange={setGradeFilter}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="All Grades" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border z-50">
                    <SelectItem value="all">All Grades</SelectItem>
                    <SelectItem value="A">A (90-100%)</SelectItem>
                    <SelectItem value="B">B (80-89%)</SelectItem>
                    <SelectItem value="C">C (70-79%)</SelectItem>
                    <SelectItem value="D">D (60-69%)</SelectItem>
                    <SelectItem value="F">F (0-59%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border z-50">
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="flagged">Flagged</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Grades Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Student Grades</CardTitle>
            <CardDescription>
              Showing {filteredRecords.length} of {gradeRecords.length} records
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredRecords.length === 0 ? (
              <div className="text-center py-12">
                <GraduationCap className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">No grade records found</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Grades will appear here once students complete exams
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Exam</TableHead>
                    <TableHead className="text-center">Score</TableHead>
                    <TableHead className="text-center">Percentage</TableHead>
                    <TableHead className="text-center">Grade</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map((record) => (
                    <TableRow key={record.sessionId}>
                      <TableCell className="font-medium">{record.studentName}</TableCell>
                      <TableCell>{record.examTitle}</TableCell>
                      <TableCell className="text-center">
                        {record.score} / {record.totalQuestions}
                      </TableCell>
                      <TableCell className="text-center">{record.percentage}%</TableCell>
                      <TableCell className="text-center">
                        <Badge className={getGradeColor(record.grade)}>
                          {record.grade}
                        </Badge>
                      </TableCell>
                      <TableCell>{format(record.date, 'MMM d, yyyy')}</TableCell>
                      <TableCell className="text-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          record.status === 'flagged'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-green-500/10 text-green-600'
                        }`}>
                          {record.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default AdminGradebook;
