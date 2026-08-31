import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import AppHome from './AppHome';
import AppMeeting from './AppMeeting';
import AppLibrary from './AppLibrary';
import AppApproval from './AppApproval';
import AppTools from './AppTools';
import AppProfile from './AppProfile';
import AppService from './AppService';
import AppFileReader from './AppFileReader';

const AppLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isDesktop] = useState(() => {
    const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
    return params.get('mode') === 'desktop';
  });

  // ========== 判断是否为文件阅读器页面 ==========
  const isReaderPage = location.pathname.startsWith('/app/reader');

  const tabs = [
    { path: '/app/home', label: '首页', icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
      </svg>
    )},
    { path: '/app/meeting', label: '会议', icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
      </svg>
    )},
    { path: '/app/library', label: '文库', icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
      </svg>
    )},
    { path: '/app/approval', label: '签批', icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
      </svg>
    )},
    { path: '/app/tools', label: '工具', icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1-2 2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
      </svg>
    )},
    { path: '/app/profile', label: '个人', icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      </svg>
    )},
    !isDesktop ? { path: '/app/service', label: '服务', icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
      </svg>
    )} : null,
  ].filter(Boolean) as { path: string; label: string; icon: React.ReactNode }[];

  const isActive = (path: string) => location.pathname.startsWith(path);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--color-background)',
    }}>
      {/* Header */}
      <header style={{
        height: '48px',
        background: 'var(--color-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
          <span style={{ fontSize: '15px', fontWeight: 600, color: '#FFFFFF', letterSpacing: '0.5px' }}>
            {isDesktop ? '无纸化会议系统(桌面端)' : '无纸化会议'}
          </span>
        </div>
        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
          {isDesktop ? '桌面端' : '出席人员'}
        </span>
      </header>

      {/* Main content */}
      <div style={{ flex: 1, overflow: 'auto', paddingBottom: isReaderPage ? '0' : '64px' }}>
        <Routes>
          <Route path="/" element={<AppHome />} />
          <Route path="/home" element={<AppHome />} />
          <Route path="/meeting" element={<AppMeeting />} />
          <Route path="/library" element={<AppLibrary />} />
          <Route path="/approval" element={<AppApproval />} />
          <Route path="/tools" element={<AppTools />} />
          <Route path="/profile" element={<AppProfile />} />
          <Route path="/service" element={<AppService />} />
          <Route path="/reader/:fileId" element={<AppFileReader />} />
        </Routes>
      </div>

      {/* Bottom Tab Bar - 仅在非阅读器页面显示 */}
      {!isReaderPage && (
        <nav style={{
          height: '56px',
          background: '#FFFFFF',
          borderTop: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          flexShrink: 0,
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}>
          {tabs.map((tab) => (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '2px',
                padding: '4px 8px',
                background: 'transparent',
                border: 'none',
                color: isActive(tab.path) ? 'var(--color-accent)' : 'var(--color-secondary)',
                fontSize: '10px',
                fontWeight: isActive(tab.path) ? 600 : 400,
                cursor: 'pointer',
                transition: 'color var(--transition-fast)',
                minWidth: '48px',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
};

export default AppLayout;