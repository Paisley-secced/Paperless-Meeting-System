import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import './styles/global.css';
import AdminLayout from './pages/admin/AdminLayout';
import AppLayout from './pages/app/AppLayout';
import ServiceLayout from './pages/service/ServiceLayout';
import HostLayout from './pages/host/HostLayout';
import ProjectorLayout from './pages/projector/ProjectorLayout';
import WaitingLayout from './pages/waiting/WaitingLayout';
import LoginPage from './pages/LoginPage';

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/*" element={<AdminLayout />} />
        <Route path="/app/*" element={<AppLayout />} />
        <Route path="/service/*" element={<ServiceLayout />} />
        <Route path="/host/*" element={<HostLayout />} />
        <Route path="/projector/*" element={<ProjectorLayout />} />
        <Route path="/waiting/*" element={<WaitingLayout />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </HashRouter>
  );
};

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
