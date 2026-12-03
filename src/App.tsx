import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import { ExamProvider } from "@/contexts/ExamContext";
import { QuestionBankProvider } from "@/contexts/QuestionBankContext";
import { AppealProvider } from "@/contexts/AppealContext";
import { validateEnv } from "@/lib/envValidation";
import Index from "./pages/Index";
import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import StudentExam from "./pages/StudentExam";
import StudentResult from "./pages/StudentResult";
import StudentAppeals from "./pages/StudentAppeals";
import AdminDashboard from "./pages/AdminDashboard";
import AdminExamManagement from "./pages/AdminExamManagement";
import AdminAppeals from "./pages/AdminAppeals";
import LiveMonitoring from "./pages/LiveMonitoring";
import ExamAnalytics from "./pages/ExamAnalytics";
import QuestionBank from "./pages/QuestionBank";
import AdminGradebook from "./pages/AdminGradebook";
import AdminStudentReport from "./pages/AdminStudentReport";
import NotFound from "./pages/NotFound";
import CodingProblemsStudent from "./pages/CodingProblemsStudent";
import CodingEnvironment from "./pages/CodingEnvironment";
import AdminCodingProblems from "./pages/AdminCodingProblems";

// Validate environment variables at startup
validateEnv();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 min
      retry: 1,
    },
  },
});

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <QuestionBankProvider>
          <ExamProvider>
            <AppealProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner richColors closeButton />
                <BrowserRouter>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/student" element={<StudentDashboard />} />
                    <Route path="/student/exam" element={<StudentExam />} />
                    <Route path="/student/result" element={<StudentResult />} />
                    <Route path="/student/appeals" element={<StudentAppeals />} />
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="/admin/exams" element={<AdminExamManagement />} />
                    <Route path="/admin/appeals" element={<AdminAppeals />} />
                    <Route path="/admin/monitoring" element={<LiveMonitoring />} />
                    <Route path="/admin/analytics" element={<ExamAnalytics />} />
                    <Route path="/admin/question-bank" element={<QuestionBank />} />
                    <Route path="/admin/gradebook" element={<AdminGradebook />} />
                    <Route path="/admin/students" element={<AdminStudentReport />} />
                    <Route path="/admin/coding" element={<AdminCodingProblems />} />
                    <Route path="/student/code" element={<CodingProblemsStudent />} />
                    <Route path="/student/code/:problemId" element={<CodingEnvironment />} />
                    {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </BrowserRouter>
              </TooltipProvider>
            </AppealProvider>
          </ExamProvider>
        </QuestionBankProvider>
      </AuthProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
