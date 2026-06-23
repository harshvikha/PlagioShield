import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect } from "react";
import API from "./api";

import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import CheckerPage from './pages/CheckerPage';
import HistoryPage from './pages/HistoryPage';
import ResultPage from './pages/ResultPage';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user } = useAuth();
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {

  // 🔗 Backend connection test
  useEffect(() => {
    API.get("/")
      .then(res => console.log("Backend:", res.data))
      .catch(err => console.error(err));
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            className: 'font-sans text-sm',
            style: { borderRadius: '12px', border: '1px solid #e2e8f0' }
          }}
        />

        <Routes>
          <Route path="/" element={<LandingPage />} />
          
          <Route
            path="/login"
            element={<PublicRoute><LoginPage /></PublicRoute>}
          />

          <Route
            path="/register"
            element={<PublicRoute><RegisterPage /></PublicRoute>}
          />

          <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/check" element={<CheckerPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/result/:id" element={<ResultPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

      </BrowserRouter>
    </AuthProvider>
  );
}