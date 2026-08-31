import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import MeetingManagement from './MeetingManagement';
import PersonManagement from './PersonManagement';
import MaterialManagement from './MaterialManagement';
import ProcessControl from './ProcessControl';
import CommunicationMonitor from './CommunicationMonitor';
import TerminalControl from './TerminalControl';
import DeliberationArchive from './DeliberationArchive';
import DataArchive from './DataArchive';
import HistoryMaterial from './HistoryMaterial';
import LibraryManagement from './LibraryManagement';
import ApprovalReceived from './ApprovalReceived';
import ApprovalSent from './ApprovalSent';
import AppAggregation from './AppAggregation';
import CollaborativeBoard from './CollaborativeBoard';
import PersonAccountManage from './PersonAccountManage';
import AdminAccountManage from './AdminAccountManage';
import ParamConfig from './ParamConfig';
import AdminDashboard from './AdminDashboard';

const AdminLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeModule, setActiveModule] = useState('会前准备');
  const navigate = useNavigate();
  const location = useLocation();

  const modules = [
    {
      key: '会前准备',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      ),
      subItems: [
        { label: '会议信息管理', path: '/admin/meetings' },
        { label: '人员管理', path: '/admin/persons' },
        { label: '材料管理', path: '/admin/materials' },
      ],
    },
    {
      key: '会中服务',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ),
      subItems: [
        { label: '进程控制', path: '/admin/process' },
        { label: '通信监控', path: '/admin/communication' },
        { label: '终端管控', path: '/admin/terminals' },
      ],
    },
    {
      key: '会后归档',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="21 8 21 21 3 21 3 8" />
          <rect x="1" y="3" width="22" height="5" />
          <line x1="10" y1="12" x2="14" y2="12" />
        </svg>
      ),
      subItems: [
        { label: '审议摘录', path: '/admin/deliberation' },
        { label: '数据归档', path: '/admin/data-archive' },
        { label: '历史材料', path: '/admin/history' },
      ],
    },
    {
      key: '文库管理',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      ),
      subItems: [
        { label: '文库资源', path: '/admin/library' },
      ],
    },
    {
      key: '签批管理',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
        </svg>
      ),
      subItems: [
        { label: '我收到的签批', path: '/admin/approval-received' },
        { label: '我发出的签批', path: '/admin/approval-sent' },
      ],
    },
    {
      key: '工具管理',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
      subItems: [
        { label: '应用聚合', path: '/admin/app-aggregation' },
        { label: '协作白板', path: '/admin/board' },
      ],
    },
    {
      key: '系统设置',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 14.15A7.94 7.94 0 0 1 12 16c-3.89 0-7.13-2.82-7.84-6.5a7.94 7.94 0 0 1 11.78-6.35" />
          <path d="M20.21 7.85A7.94 7.94 0 0 1 12 8c-3.89 0-7.13 2.82-7.84 6.5" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
      subItems: [
        { label: '人员账号', path: '/admin/person-accounts' },
        { label: '管理员账号', path: '/admin/admin-accounts' },
        { label: '参数配置', path: '/admin/params' },
      ],
    },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: sidebarCollapsed ? '64px' : 'var(--sidebar-width)',
        background: 'var(--color-primary)',
        color: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width var(--transition-normal)',
        overflow: 'hidden',
        flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{
          height: 'var(--header-height)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          gap: '12px',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          {!sidebarCollapsed && (
            <span style={{
              fontSize: '15px',
              fontWeight: 600,
              letterSpacing: '0.5px',
              whiteSpace: 'nowrap',
            }}>
              后台管理系统
            </span>
          )}
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, overflow: 'auto', padding: '8px 0' }}>
          {modules.map((mod) => (
            <div key={mod.key}>
              <button
                onClick={() => setActiveModule(activeModule === mod.key ? '' : mod.key)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  background: activeModule === mod.key ? 'rgba(3,105,161,0.2)' : 'transparent',
                  border: 'none',
                  color: activeModule === mod.key ? '#38BDF8' : 'rgba(226,232,240,0.7)',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <span style={{ flexShrink: 0 }}>{mod.icon}</span>
                {!sidebarCollapsed && (
                  <>
                    <span style={{ flex: 1, textAlign: 'left', whiteSpace: 'nowrap' }}>{mod.key}</span>
                    <svg
                      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      style={{
                        transform: activeModule === mod.key ? 'rotate(90deg)' : 'rotate(0deg)',
                        transition: 'transform var(--transition-fast)',
                      }}
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </>
                )}
              </button>
              {activeModule === mod.key && !sidebarCollapsed && (
                <div style={{ padding: '4px 0 4px 48px' }}>
                  {mod.subItems.map((sub) => (
                    <button
                      key={sub.path}
                      onClick={() => navigate(sub.path)}
                      style={{
                        width: '100%',
                        display: 'block',
                        padding: '8px 16px',
                        background: isActive(sub.path) ? 'rgba(3,105,161,0.15)' : 'transparent',
                        border: 'none',
                        borderLeft: isActive(sub.path) ? '2px solid #38BDF8' : '2px solid transparent',
                        color: isActive(sub.path) ? '#38BDF8' : 'rgba(226,232,240,0.6)',
                        fontSize: '13px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'all var(--transition-fast)',
                        borderRadius: '0 4px 4px 0',
                      }}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {/* Collapse button */}
        <div style={{
          padding: '12px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '6px',
              color: 'rgba(226,232,240,0.6)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              style={{
                transform: sidebarCollapsed ? 'rotate(0deg)' : 'rotate(180deg)',
                transition: 'transform var(--transition-fast)',
              }}
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
      }}>
        {/* Header */}
        <header style={{
          height: 'var(--header-height)',
          background: '#FFFFFF',
          borderBottom: '1px solid var(--color-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          flexShrink: 0,
        }}>
          <div style={{ fontSize: '15px', fontWeight: 500, color: 'var(--color-secondary)' }}>
            {modules.find(m => m.subItems.some(s => isActive(s.path)))?.key || '后台管理系统'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button
              onClick={() => navigate('/login')}
              style={{
                padding: '6px 16px',
                fontSize: '13px',
                background: 'transparent',
                border: '1px solid var(--color-border)',
                borderRadius: '6px',
                color: 'var(--color-secondary)',
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
            >
              退出登录
            </button>
          </div>
        </header>

        {/* Page content */}
        <div style={{ flex: 1, padding: '24px', overflow: 'auto', background: 'var(--color-background)' }}>
          <Routes>
            <Route path="/" element={<AdminDashboard />} />
            <Route path="/meetings" element={<MeetingManagement />} />
            <Route path="/persons" element={<PersonManagement />} />
            <Route path="/materials" element={<MaterialManagement />} />
            <Route path="/process" element={<ProcessControl />} />
            <Route path="/communication" element={<CommunicationMonitor />} />
            <Route path="/terminals" element={<TerminalControl />} />
            <Route path="/deliberation" element={<DeliberationArchive />} />
            <Route path="/data-archive" element={<DataArchive />} />
            <Route path="/history" element={<HistoryMaterial />} />
            <Route path="/library" element={<LibraryManagement />} />
            <Route path="/approval-received" element={<ApprovalReceived />} />
            <Route path="/approval-sent" element={<ApprovalSent />} />
            <Route path="/app-aggregation" element={<AppAggregation />} />
            <Route path="/board" element={<CollaborativeBoard />} />
            <Route path="/person-accounts" element={<PersonAccountManage />} />
            <Route path="/admin-accounts" element={<AdminAccountManage />} />
            <Route path="/params" element={<ParamConfig />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;
