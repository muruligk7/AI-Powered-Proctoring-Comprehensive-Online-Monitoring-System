import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Download, Search, User, TrendingUp, TrendingDown, Award, BookOpen, AlertTriangle, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AdminLayout } from '@/components/AdminSidebar';
import { RiskScoreGauge } from '@/components/RiskScoreGauge';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface StudentSummary {
  studentId: string;
  studentName: string;
  totalExams: number;
  avgScore: number;
  avgRiskScore: number;
  lastExamDate: Date;
}

interface StudentExamRecord {
  sessionId: string;
  examId: string;
  examTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  grade: string;
  riskScore: number;
  status: string;
  date: Date;
  violations: number;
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

const AdminStudentReport = () => {
  const { user, isAuthenticated } = useAuth();
  const { sessions } = useExam();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  // Get unique students with summaries
  const studentSummaries: StudentSummary[] = useMemo(() => {
    const studentMap = new Map<string, StudentSummary>();

    sessions.forEach(session => {
      if (session.score === undefined || session.totalQuestions === undefined) return;

      const existing = studentMap.get(session.userId);
      const percentage = Math.round((session.score / session.totalQuestions) * 100);
      const sessionDate = new Date(session.startTime);

      if (existing) {
        existing.totalExams++;
        existing.avgScore = Math.round(
          ((existing.avgScore * (existing.totalExams - 1)) + percentage) / existing.totalExams
        );
        existing.avgRiskScore = Math.round(
          ((existing.avgRiskScore * (existing.totalExams - 1)) + session.riskScore) / existing.totalExams
        );
        if (sessionDate > existing.lastExamDate) {
          existing.lastExamDate = sessionDate;
        }
      } else {
        studentMap.set(session.userId, {
          studentId: session.userId,
          studentName: session.studentName,
          totalExams: 1,
          avgScore: percentage,
          avgRiskScore: session.riskScore,
          lastExamDate: sessionDate,
        });
      }
    });

    return Array.from(studentMap.values()).sort((a, b) => 
      a.studentName.localeCompare(b.studentName)
    );
  }, [sessions]);

  // Filter students by search
  const filteredStudents = useMemo(() => {
    if (!searchTerm) return studentSummaries;
    return studentSummaries.filter(s => 
      s.studentName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [studentSummaries, searchTerm]);

  // Get selected student's exam records
  const selectedStudentRecords: StudentExamRecord[] = useMemo(() => {
    if (!selectedStudentId) return [];

    return sessions
      .filter(s => s.userId === selectedStudentId && s.score !== undefined)
      .map(session => {
        const percentage = Math.round((session.score! / session.totalQuestions!) * 100);
        return {
          sessionId: session.id,
          examId: session.examId,
          examTitle: session.examTitle,
          score: session.score!,
          totalQuestions: session.totalQuestions!,
          percentage,
          grade: getGradeLetter(percentage),
          riskScore: session.riskScore,
          status: session.status,
          date: new Date(session.startTime),
          violations: session.events.length,
        };
      })
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [sessions, selectedStudentId]);

  const selectedStudent = studentSummaries.find(s => s.studentId === selectedStudentId);

  // Chart data for performance over time
  const performanceChartData = useMemo(() => {
    return [...selectedStudentRecords]
      .reverse()
      .map((record, index) => ({
        name: format(record.date, 'MMM d'),
        score: record.percentage,
        riskScore: record.riskScore,
        exam: record.examTitle.substring(0, 15) + (record.examTitle.length > 15 ? '...' : ''),
        index: index + 1,
      }));
  }, [selectedStudentRecords]);

  // Grade distribution for selected student
  const gradeDistribution = useMemo(() => {
    const dist = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    selectedStudentRecords.forEach(r => {
      dist[r.grade as keyof typeof dist]++;
    });
    return Object.entries(dist).map(([grade, count]) => ({ grade, count }));
  }, [selectedStudentRecords]);

  // Export student report
  const handleExportReport = () => {
    if (!selectedStudent || selectedStudentRecords.length === 0) return;

    let csvContent = '';
    csvContent += 'STUDENT PERFORMANCE REPORT\n';
    csvContent += `Generated,${format(new Date(), 'yyyy-MM-dd HH:mm:ss')}\n\n`;
    
    csvContent += 'STUDENT INFO\n';
    csvContent += `Name,${selectedStudent.studentName}\n`;
    csvContent += `Total Exams,${selectedStudent.totalExams}\n`;
    csvContent += `Average Score,${selectedStudent.avgScore}%\n`;
    csvContent += `Average Risk Score,${selectedStudent.avgRiskScore}\n\n`;
    
    csvContent += 'EXAM HISTORY\n';
    csvContent += 'Date,Exam,Score,Total,Percentage,Grade,Risk Score,Status,Violations\n';
    selectedStudentRecords.forEach(record => {
      csvContent += `${format(record.date, 'yyyy-MM-dd')},${record.examTitle},${record.score},${record.totalQuestions},${record.percentage}%,${record.grade},${record.riskScore},${record.status},${record.violations}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `student-report-${selectedStudent.studentName.replace(/\s+/g, '-')}-${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('Student report exported');
  };

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 animate-fade-in">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
            <User className="h-8 w-8 text-primary" />
            Student Performance Reports
          </h1>
          <p className="text-muted-foreground mt-1">View individual student history across all exams.</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Student List */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="text-lg">Select Student</CardTitle>
                <CardDescription>Choose a student to view their report</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {filteredStudents.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No students found
                    </p>
                  ) : (
                    filteredStudents.map(student => (
                      <button
                        key={student.studentId}
                        onClick={() => setSelectedStudentId(student.studentId)}
                        className={`w-full p-3 rounded-lg text-left transition-colors ${
                          selectedStudentId === student.studentId
                            ? 'bg-primary/10 border border-primary'
                            : 'bg-muted/30 hover:bg-muted/50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground">{student.studentName}</span>
                          <Badge variant="secondary" className="text-xs">
                            {student.totalExams} exam{student.totalExams !== 1 ? 's' : ''}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          <span>Avg: {student.avgScore}%</span>
                          <span>•</span>
                          <span>Last: {format(student.lastExamDate, 'MMM d')}</span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Student Report */}
          <div className="lg:col-span-2 space-y-6">
            {!selectedStudentId ? (
              <Card>
                <CardContent className="py-16 text-center">
                  <User className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">Select a student to view their performance report</p>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Student Summary */}
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-xl">{selectedStudent?.studentName}</CardTitle>
                      <CardDescription>Performance Summary</CardDescription>
                    </div>
                    <Button onClick={handleExportReport} size="sm">
                      <Download className="h-4 w-4 mr-2" />
                      Export Report
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 rounded-lg bg-muted/30 text-center">
                        <BookOpen className="h-5 w-5 mx-auto text-primary mb-2" />
                        <p className="text-2xl font-bold text-foreground">{selectedStudent?.totalExams}</p>
                        <p className="text-xs text-muted-foreground">Exams Taken</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/30 text-center">
                        <Award className="h-5 w-5 mx-auto text-green-500 mb-2" />
                        <p className="text-2xl font-bold text-foreground">{selectedStudent?.avgScore}%</p>
                        <p className="text-xs text-muted-foreground">Average Score</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/30 text-center">
                        <AlertTriangle className="h-5 w-5 mx-auto text-amber-500 mb-2" />
                        <p className="text-2xl font-bold text-foreground">{selectedStudent?.avgRiskScore}</p>
                        <p className="text-xs text-muted-foreground">Avg Risk Score</p>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/30 text-center">
                        <Calendar className="h-5 w-5 mx-auto text-blue-500 mb-2" />
                        <p className="text-lg font-bold text-foreground">
                          {selectedStudent && format(selectedStudent.lastExamDate, 'MMM d')}
                        </p>
                        <p className="text-xs text-muted-foreground">Last Exam</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Performance Chart */}
                {performanceChartData.length > 1 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Performance Over Time</CardTitle>
                      <CardDescription>Score and risk trends across exams</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={performanceChartData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} />
                            <Tooltip 
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  const data = payload[0].payload;
                                  return (
                                    <div className="bg-popover border border-border p-2 rounded-lg shadow-lg">
                                      <p className="text-sm font-medium">{data.exam}</p>
                                      <p className="text-xs text-muted-foreground">{data.name}</p>
                                      <p className="text-sm text-green-600">Score: {data.score}%</p>
                                      <p className="text-sm text-amber-600">Risk: {data.riskScore}</p>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Legend />
                            <Line 
                              type="monotone" 
                              dataKey="score" 
                              name="Score %" 
                              stroke="hsl(var(--primary))" 
                              strokeWidth={2}
                              dot={{ fill: 'hsl(var(--primary))' }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="riskScore" 
                              name="Risk Score" 
                              stroke="hsl(var(--destructive))" 
                              strokeWidth={2}
                              dot={{ fill: 'hsl(var(--destructive))' }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Grade Distribution */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Grade Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-32">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={gradeDistribution} layout="horizontal">
                          <XAxis dataKey="grade" tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Exam History Table */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Exam History</CardTitle>
                    <CardDescription>All exams taken by this student</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Exam</TableHead>
                          <TableHead className="text-center">Score</TableHead>
                          <TableHead className="text-center">Grade</TableHead>
                          <TableHead className="text-center">Risk</TableHead>
                          <TableHead className="text-center">Violations</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selectedStudentRecords.map(record => (
                          <TableRow key={record.sessionId}>
                            <TableCell>{format(record.date, 'MMM d, yyyy')}</TableCell>
                            <TableCell className="font-medium">{record.examTitle}</TableCell>
                            <TableCell className="text-center">
                              {record.score}/{record.totalQuestions} ({record.percentage}%)
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge className={getGradeColor(record.grade)}>
                                {record.grade}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              <RiskScoreGauge score={record.riskScore} size="sm" showLabel={false} />
                            </TableCell>
                            <TableCell className="text-center">{record.violations}</TableCell>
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
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminStudentReport;
