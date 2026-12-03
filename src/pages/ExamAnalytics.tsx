import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, TrendingUp, TrendingDown, Users, AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AdminLayout } from '@/components/AdminSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { useExam } from '@/contexts/ExamContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, AreaChart, Area 
} from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useState } from 'react';
import { format } from 'date-fns';
import { exportSessionsCSV, exportViolationsCSV, exportAnalyticsSummaryCSV } from '@/lib/csvExport';
import { toast } from 'sonner';

const COLORS = {
  passed: '#22c55e',
  failed: '#ef4444',
  primary: 'hsl(var(--primary))',
  low: '#22c55e',
  medium: '#eab308',
  high: '#ef4444',
};

const ExamAnalytics = () => {
  const { user, isAuthenticated } = useAuth();
  const { sessions, exams } = useExam();
  const navigate = useNavigate();
  const [selectedExamId, setSelectedExamId] = useState<string>('all');

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  // Filter sessions by exam
  const filteredSessions = useMemo(() => {
    if (selectedExamId === 'all') return sessions;
    return sessions.filter(s => s.examId === selectedExamId);
  }, [sessions, selectedExamId]);

  // Calculate pass/fail (risk score < 40 = pass, >= 40 = fail for integrity)
  const passFailData = useMemo(() => {
    const passed = filteredSessions.filter(s => s.riskScore < 40).length;
    const failed = filteredSessions.filter(s => s.riskScore >= 40).length;
    return [
      { name: 'Passed', value: passed, color: COLORS.passed },
      { name: 'Flagged', value: failed, color: COLORS.failed },
    ];
  }, [filteredSessions]);

  const passRate = useMemo(() => {
    if (filteredSessions.length === 0) return 0;
    return Math.round((passFailData[0].value / filteredSessions.length) * 100);
  }, [passFailData, filteredSessions]);

  // Score distribution (bucketed)
  const scoreDistribution = useMemo(() => {
    const buckets = [
      { range: '0-9', min: 0, max: 10, count: 0 },
      { range: '10-19', min: 10, max: 20, count: 0 },
      { range: '20-29', min: 20, max: 30, count: 0 },
      { range: '30-39', min: 30, max: 40, count: 0 },
      { range: '40-49', min: 40, max: 50, count: 0 },
      { range: '50-59', min: 50, max: 60, count: 0 },
      { range: '60-69', min: 60, max: 70, count: 0 },
      { range: '70-79', min: 70, max: 80, count: 0 },
      { range: '80-89', min: 80, max: 90, count: 0 },
      { range: '90-100', min: 90, max: 101, count: 0 },
    ];

    filteredSessions.forEach(session => {
      const bucket = buckets.find(b => session.riskScore >= b.min && session.riskScore < b.max);
      if (bucket) bucket.count++;
    });

    return buckets.map(b => ({
      range: b.range,
      count: b.count,
      fill: b.min < 40 ? COLORS.low : b.min < 70 ? COLORS.medium : COLORS.high,
    }));
  }, [filteredSessions]);

  // Violation trends by type
  const violationsByType = useMemo(() => {
    const types: Record<string, { low: number; medium: number; high: number }> = {};
    
    filteredSessions.forEach(session => {
      session.events.forEach(event => {
        const typeName = event.eventType.replace(/_/g, ' ');
        if (!types[typeName]) {
          types[typeName] = { low: 0, medium: 0, high: 0 };
        }
        types[typeName][event.severity]++;
      });
    });

    return Object.entries(types).map(([name, counts]) => ({
      name,
      ...counts,
      total: counts.low + counts.medium + counts.high,
    })).sort((a, b) => b.total - a.total);
  }, [filteredSessions]);

  // Violations over time (by day)
  const violationsTrend = useMemo(() => {
    const byDay: Record<string, number> = {};
    
    filteredSessions.forEach(session => {
      const day = format(new Date(session.startTime), 'MMM d');
      if (!byDay[day]) byDay[day] = 0;
      byDay[day] += session.events.length;
    });

    return Object.entries(byDay).map(([day, violations]) => ({
      day,
      violations,
    }));
  }, [filteredSessions]);

  // Per-exam statistics
  const examStats = useMemo(() => {
    const stats: Record<string, { total: number; flagged: number; avgRisk: number; violations: number }> = {};
    
    sessions.forEach(session => {
      if (!stats[session.examTitle]) {
        stats[session.examTitle] = { total: 0, flagged: 0, avgRisk: 0, violations: 0 };
      }
      stats[session.examTitle].total++;
      if (session.status === 'flagged') stats[session.examTitle].flagged++;
      stats[session.examTitle].avgRisk += session.riskScore;
      stats[session.examTitle].violations += session.events.length;
    });

    return Object.entries(stats).map(([name, data]) => ({
      name: name.length > 20 ? name.substring(0, 20) + '...' : name,
      fullName: name,
      sessions: data.total,
      flaggedRate: data.total > 0 ? Math.round((data.flagged / data.total) * 100) : 0,
      avgRisk: data.total > 0 ? Math.round(data.avgRisk / data.total) : 0,
      violations: data.violations,
    }));
  }, [sessions]);

  // Summary stats
  const totalViolations = filteredSessions.reduce((sum, s) => sum + s.events.length, 0);
  const avgRiskScore = filteredSessions.length > 0 
    ? Math.round(filteredSessions.reduce((sum, s) => sum + s.riskScore, 0) / filteredSessions.length) 
    : 0;

  return (
    <AdminLayout>
      <div className="flex-1 p-6 lg:p-8 animate-fade-in">
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Exam Analytics</h1>
            <p className="text-muted-foreground mt-1">Analyze exam performance, integrity scores, and violation patterns.</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedExamId} onValueChange={setSelectedExamId}>
              <SelectTrigger className="w-[200px] bg-background">
                <SelectValue placeholder="Filter by exam" />
              </SelectTrigger>
              <SelectContent className="bg-popover border border-border">
                <SelectItem value="all">All Exams</SelectItem>
                {exams.map(exam => (
                  <SelectItem key={exam.id} value={exam.id}>{exam.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-popover border border-border">
                <DropdownMenuItem onClick={() => {
                  const selectedExam = exams.find(e => e.id === selectedExamId);
                  exportAnalyticsSummaryCSV(filteredSessions, selectedExam?.title);
                  toast.success('Analytics summary exported');
                }}>
                  Export Summary (CSV)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  exportSessionsCSV(filteredSessions);
                  toast.success('Sessions exported');
                }}>
                  Export Sessions (CSV)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  exportViolationsCSV(filteredSessions);
                  toast.success('Violations exported');
                }}>
                  Export Violations (CSV)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{filteredSessions.length}</p>
                  <p className="text-xs text-muted-foreground">Total Sessions</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-500/10">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{passRate}%</p>
                  <p className="text-xs text-muted-foreground">Pass Rate</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{totalViolations}</p>
                  <p className="text-xs text-muted-foreground">Total Violations</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${avgRiskScore < 40 ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
                  {avgRiskScore < 40 ? (
                    <TrendingDown className="h-5 w-5 text-green-500" />
                  ) : (
                    <TrendingUp className="h-5 w-5 text-destructive" />
                  )}
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{avgRiskScore}</p>
                  <p className="text-xs text-muted-foreground">Avg Risk Score</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Charts Row */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Pass/Fail Rate */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Integrity Status</CardTitle>
              <CardDescription>Pass vs flagged sessions based on risk threshold (40)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center">
                {filteredSessions.length === 0 ? (
                  <p className="text-muted-foreground">No data available</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={passFailData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      >
                        {passFailData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="flex justify-center gap-6 mt-4">
                {passFailData.map(entry => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-sm text-muted-foreground">{entry.name}: {entry.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Risk Score Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Risk Score Distribution</CardTitle>
              <CardDescription>Number of sessions by risk score range</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                {filteredSessions.length === 0 ? (
                  <div className="h-full flex items-center justify-center">
                    <p className="text-muted-foreground">No data available</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={scoreDistribution}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }} 
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {scoreDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Violation Analysis Row */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Violations by Type */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Violations by Type</CardTitle>
              <CardDescription>Breakdown by type and severity</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {violationsByType.length === 0 ? (
                  <div className="h-full flex items-center justify-center">
                    <p className="text-muted-foreground">No violations recorded</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={violationsByType} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }} 
                      />
                      <Legend />
                      <Bar dataKey="low" stackId="a" fill={COLORS.low} name="Low" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="medium" stackId="a" fill={COLORS.medium} name="Medium" />
                      <Bar dataKey="high" stackId="a" fill={COLORS.high} name="High" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Violations Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Violations Trend</CardTitle>
              <CardDescription>Total violations over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {violationsTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center">
                    <p className="text-muted-foreground">No data available</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={violationsTrend}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px'
                        }} 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="violations" 
                        stroke="hsl(var(--primary))" 
                        fill="hsl(var(--primary) / 0.2)" 
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Per-Exam Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Performance by Exam</CardTitle>
            <CardDescription>Compare metrics across different exams</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              {examStats.length === 0 ? (
                <div className="h-full flex items-center justify-center">
                  <p className="text-muted-foreground">No exam data available</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={examStats}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" orientation="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--popover))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                      formatter={(value, name) => {
                        if (name === 'flaggedRate') return [`${value}%`, 'Flagged Rate'];
                        return [value, name];
                      }}
                    />
                    <Legend />
                    <Bar yAxisId="left" dataKey="sessions" fill="hsl(var(--primary))" name="Sessions" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="left" dataKey="avgRisk" fill={COLORS.medium} name="Avg Risk" radius={[4, 4, 0, 0]} />
                    <Bar yAxisId="right" dataKey="flaggedRate" fill={COLORS.high} name="Flagged %" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
};

export default ExamAnalytics;
