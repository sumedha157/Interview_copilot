import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ProtectedRoute } from './components/ui/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { ResumePage } from './pages/ResumePage';
import { ResumeAnalysisPage } from './pages/ResumeAnalysisPage';
import { InterviewConfigPage } from './pages/InterviewConfigPage';
import { MockInterviewRoomPage } from './pages/MockInterviewRoomPage';
import { InterviewResultsPage } from './pages/InterviewResultsPage';
import { PerformanceAnalyticsPage } from './pages/PerformanceAnalyticsPage';
import { InterviewHistoryPage } from './pages/InterviewHistoryPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              className: 'dark:!bg-charcoal-800 dark:!text-charcoal-100 dark:!border-charcoal-700',
              style: {
                background: '#ffffff',
                color: '#1e1e1c',
                border: '1px solid #d8d8d4',
                fontSize: '13px',
                borderRadius: '6px',
              },
            }}
          />

        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected routes wrapped in AppLayout with Sidebar */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/resume" element={<ResumePage />} />
              <Route path="/resume/:id" element={<ResumeAnalysisPage />} />
              <Route path="/interview/config" element={<InterviewConfigPage />} />
              <Route path="/interview/room/:id" element={<MockInterviewRoomPage />} />
              <Route path="/interview/results/:id" element={<InterviewResultsPage />} />
              <Route path="/analytics" element={<PerformanceAnalyticsPage />} />
              <Route path="/history" element={<InterviewHistoryPage />} />
              <Route path="/profile" element={<UserProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </ThemeProvider>
);
}

export default App;
