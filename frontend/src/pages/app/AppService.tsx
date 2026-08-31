import React, { useState, useEffect } from 'react';
import { serviceAPI, type ServiceRequest } from '../../services/api';

interface ServiceButton {
  id: string;
  type: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  bg: string;
}

const serviceButtons: ServiceButton[] = [
  {
    id: 's1', type: '茶水', label: '茶水',
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.08)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>
      </svg>
    ),
  },
  {
    id: 's2', type: '纸笔', label: '纸笔',
    color: '#0F172A',
    bg: 'rgba(15, 23, 42, 0.06)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
      </svg>
    ),
  },
  {
    id: 's3', type: '话筒', label: '话筒',
    color: '#0369A1',
    bg: 'rgba(3, 105, 161, 0.08)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
      </svg>
    ),
  },
  {
    id: 's4', type: '技术员', label: '技术员',
    color: '#16A34A',
    bg: 'rgba(22, 163, 74, 0.08)',
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2 2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
      </svg>
    ),
  },
];

const AppService: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [customText, setCustomText] = useState('');
  const [showToast, setShowToast] = useState<string | null>(null);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await serviceAPI.getRequests({});
      setRequests(data || []);
    } catch (err) {
      console.error('加载请求记录失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickService = async (type: string) => {
    try {
      await serviceAPI.createRequest(type, '需要' + type + '服务');
      setShowToast(type + '服务请求已发出');
      setTimeout(() => setShowToast(null), 2000);
      loadRequests();
    } catch (err) {
      console.error('服务请求失败:', err);
      setShowToast('请求失败，请重试');
      setTimeout(() => setShowToast(null), 2000);
    }
  };

  const handleCustomRequest = async () => {
    if (!customText.trim()) return;
    try {
      await serviceAPI.createRequest('自定义', customText.trim());
      const msg = '自定义服务请求已发出';
      setShowToast(msg);
      setTimeout(() => setShowToast(null), 2000);
      setCustomText('');
      loadRequests();
    } catch (err) {
      console.error('服务请求失败:', err);
      setShowToast('请求失败，请重试');
      setTimeout(() => setShowToast(null), 2000);
    }
  };

  const statusStyle = (status: string) => {
    if (status === '待处理') {
      return { bg: 'rgba(217, 119, 6, 0.08)', color: '#D97706' };
    }
    return { bg: 'rgba(22, 163, 74, 0.08)', color: '#16A34A' };
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>;
  }

  return (
    <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto', position: 'relative' }}>
      {/* Toast */}
      {showToast && (
        <div style={{
          position: 'fixed', top: '60px', left: '50%', transform: 'translateX(-50%)',
          background: 'var(--color-primary)', color: '#FFFFFF',
          padding: '10px 20px', borderRadius: '20px',
          fontSize: '13px', fontWeight: 600, zIndex: 1000,
          boxShadow: 'var(--shadow-lg)',
        }}>
          {showToast}
        </div>
      )}

      <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '16px', fontFamily: 'var(--font-display)' }}>
        会议服务
      </div>

      {/* Quick Service Buttons - 2x2 Grid */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px',
        marginBottom: '20px',
      }}>
        {serviceButtons.map((btn) => (
          <button
            key={btn.id}
            onClick={() => handleQuickService(btn.type)}
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              padding: '20px 16px',
              textAlign: 'center',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: '10px',
              transition: 'all var(--transition-fast)',
            }}
          >
            <div style={{
              width: '56px', height: '56px', borderRadius: 'var(--radius-md)',
              background: btn.bg, display: 'flex', alignItems: 'center',
              justifyContent: 'center',
            }}>
              {btn.icon}
            </div>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-foreground)' }}>
              {btn.label}
            </span>
          </button>
        ))}
      </div>

      {/* Custom Service Input */}
      <div style={{
        background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-md)', padding: '14px', marginBottom: '20px',
      }}>
        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '10px' }}>
          自定义服务需求
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="请输入您的服务需求..."
            onKeyDown={(e) => { if (e.key === 'Enter') handleCustomRequest(); }}
            style={{
              flex: 1, height: '44px', border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)', padding: '0 12px',
              fontSize: '14px', color: 'var(--color-foreground)',
              outline: 'none',
            }}
          />
          <button
            onClick={handleCustomRequest}
            disabled={!customText.trim()}
            style={{
              height: '44px', padding: '0 20px',
              background: customText.trim() ? 'var(--color-primary)' : 'var(--color-muted)',
              color: customText.trim() ? '#FFFFFF' : 'var(--color-secondary)',
              border: 'none', borderRadius: 'var(--radius-md)',
              fontSize: '14px', fontWeight: 600, cursor: customText.trim() ? 'pointer' : 'default',
            }}
          >
            发送
          </button>
        </div>
      </div>

      {/* Request History */}
      <div>
        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '10px' }}>
          请求记录
        </div>
        {requests.length === 0 ? (
          <div style={{
            textAlign: 'center', padding: '30px', color: 'var(--color-secondary)',
            fontSize: '13px',
          }}>
            暂无服务请求记录
          </div>
        ) : (
          requests.map((req) => {
            const st = statusStyle(req.status);
            return (
              <div
                key={req.id}
                style={{
                  background: '#FFFFFF', borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)',
                  padding: '12px 14px', marginBottom: '8px',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{
                      fontSize: '12px', fontWeight: 700, color: 'var(--color-foreground)',
                    }}>
                      {req.type}
                    </span>
                    <span style={{
                      padding: '2px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: 600,
                      background: st.bg, color: st.color,
                    }}>
                      {req.status}
                    </span>
                  </div>
                  <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>
                    {req.created_at}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>
                  {req.content}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '4px' }}>
                  {req.requester_name}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AppService;
