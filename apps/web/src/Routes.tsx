import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';

import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import Resumes from './components/Resumes';
import {
  expireAuthSession,
  getAuthTokenExpiry,
  hasValidAuthToken,
} from './services/authApi';

function HomeRoute() {
  return hasValidAuthToken() ? <Home /> : <Navigate replace to="/login" />;
}

function ResumesRoute() {
  return hasValidAuthToken() ? <Resumes /> : <Navigate replace to="/login" />;
}

function AuthExpiryRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    let timer: number | undefined;

    const scheduleExpiry = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      const expiry = getAuthTokenExpiry();
      if (expiry === null) return;
      const remaining = expiry - Date.now();
      if (remaining <= 0) {
        expireAuthSession();
        return;
      }
      timer = window.setTimeout(expireAuthSession, remaining);
    };

    const onExpired = () => navigate('/login', { replace: true });
    scheduleExpiry();
    window.addEventListener('auth:updated', scheduleExpiry);
    window.addEventListener('auth:expired', onExpired);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener('auth:updated', scheduleExpiry);
      window.removeEventListener('auth:expired', onExpired);
    };
  }, [navigate]);

  return null;
}

export default function AppRoutes() {
  return (
    <>
      <AuthExpiryRedirect />
      <Routes>
        <Route element={<HomeRoute />} path="/" />
        <Route element={<ResumesRoute />} path="/resumes" />
        <Route element={<Register />} path="/register" />
        <Route element={<Login />} path="/login" />
        <Route element={<Navigate replace to="/register" />} path="*" />
      </Routes>
    </>
  );
}
