import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { serviceAPI, type ServiceRequest, type NoteMessage } from '../../services/api';

const TYPE_CONFIG: Record<string, { color: string; bg: string }> = {
  '茶水': { color: '#B45309', bg: '#FEF3C7' },
  '纸笔': { color: '#0369A1', bg: '#E0F2FE' },
  '话筒': { color: '#7C3AED', bg: '#EDE9FE' },
  '技术员': { color: '#DC2626', bg: '#FEE2E2' },
  '自定义': { color: '#334155', bg: '#F1F5F9' },
};

const QUICK_MESSAGES = [
  '请稍等，马上处理',
  '已收到，正在准备',
  '已派人过去',
  '请确认具体需求',
  '已处理完毕',
];

const STATUS_ICON = {
  '待处理': (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  ),
  '已处理': (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
};

const ServiceHome: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [customMessage, setCustomMessage] = useState('');
  const [sentMessages, setSentMessages] = useState<{ text: string; time: string }[]>([]);
  const [meetingId, setMeetingId] = useState<number | undefined>(undefined);

  useEffect(() => {
    loadRequests();
    loadNotes();
  }, []);

  const loadRequests = async () => {
    try {
      setLoading(true);
      const data = await serviceAPI.getRequests({});
      setRequests(data || []);
    } catch (err) {
      console.error('加载服务请求失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadNotes = async () => {
    if (!meetingId) return;
    try {
      const data = await serviceAPI.getNotes(meetingId);
      setSentMessages(data.map((n: NoteMessage) => ({
        text: n.content,
        time: n.created_at || '',
      })));
    } catch (err) {
      console.error('加载消息失败:', err);
    }
  };

  const pendingCount = requests.filter((r) => r.status === '待处理').length;

  const handleMarkProcessed = async (id: number) => {
    try {
      await serviceAPI.updateRequestStatus(id, '已处理');
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: '已处理' } : r))
      );
    } catch (err) {
      console.error('标记处理失败:', err);
    }
  };

  const handleSendMessage = async (text: string) => {
    try {
      await serviceAPI.sendNote(text, meetingId);
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setSentMessages((prev) => [{ text, time }, ...prev]);
    } catch (err) {
      console.error('发送消息失败:', err);
    }
  };

  const handleCustomSend = () => {
    if (!customMessage.trim()) return;
    handleSendMessage(customMessage.trim());
    setCustomMessage('');
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--color-background)',
        paddingBottom: '16px',
      }}>
        <header style={{
          height: '56px',
          background: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
            <span style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF', letterSpacing: '0.5px' }}>
              服务人员端
            </span>
          </div>
        </header>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-secondary)', fontSize: '14px' }}>
          加载中...
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: 'var(--color-background)',
      paddingBottom: '16px',
    }}>
      {/* Header */}
      <header style={{
        height: '56px',
        background: 'var(--color-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
          </svg>
          <span style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF', letterSpacing: '0.5px' }}>
            服务人员端
          </span>
        </div>
        {pendingCount > 0 && (
          <span style={{
            background: '#FEF3C7',
            color: '#92400E',
            fontSize: '12px',
            fontWeight: 600,
            padding: '3px 10px',
            borderRadius: '20px',
            letterSpacing: '0.3px',
          }}>
            待处理 {pendingCount}
          </span>
        )}
      </header>

      {/* Sub header - meeting context */}
      <div style={{
        padding: '12px 16px',
        background: '#FFFFFF',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)' }}>
            服务请求处理
          </div>
          <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginTop: '2px' }}>
            及时处理参会人员服务需求
          </div>
        </div>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          background: 'var(--color-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
      </div>

      {/* Service Request List */}
      <div style={{ flex: 1, padding: '16px', overflow: 'auto' }}>
        {requests.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: 'var(--color-secondary)',
          }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 auto 12px', opacity: 0.4 }}>
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <div style={{ fontSize: '15px', marginBottom: '4px' }}>暂无服务请求</div>
            <div style={{ fontSize: '12px', opacity: 0.6 }}>当参会人员发起服务请求时，将在此处显示</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {requests.map((req) => {
              const typeCfg = TYPE_CONFIG[req.type] || TYPE_CONFIG['自定义'];
              const isPending = req.status === '待处理';
              return (
                <div
                  key={req.id}
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 16px',
                    border: isPending ? '1px solid var(--color-border)' : '1px solid var(--color-border)',
                    boxShadow: 'var(--shadow-sm)',
                    position: 'relative',
                    opacity: isPending ? 1 : 0.7,
                    transition: 'all var(--transition-normal)',
                  }}
                >
                  {/* Top row: type badge + time + status */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '8px',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{
                        display: 'inline-block',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: typeCfg.color,
                        background: typeCfg.bg,
                        letterSpacing: '0.3px',
                      }}>
                        {req.type}
                      </span>
                      <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>
                        {req.created_at}
                      </span>
                    </div>
                    <span style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '12px',
                      fontWeight: 500,
                      color: isPending ? 'var(--color-warning)' : 'var(--color-success)',
                    }}>
                      {req.status === '已处理' ? STATUS_ICON['已处理'] : STATUS_ICON['待处理']}
                      {req.status}
                    </span>
                  </div>

                  {/* Requester + Content */}
                  <div style={{ marginBottom: isPending ? '12px' : '0' }}>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)', marginBottom: '4px' }}>
                      {req.requester_name}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--color-secondary)', lineHeight: '1.5' }}>
                      {req.content}
                    </div>
                  </div>

                  {/* Action button */}
                  {isPending && (
                    <button
                      onClick={() => handleMarkProcessed(req.id)}
                      style={{
                        width: '100%',
                        padding: '8px 0',
                        background: 'var(--color-accent)',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontWeight: 600,
                        letterSpacing: '0.3px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                      标记为已处理
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Send Message Section */}
      <div style={{
        borderTop: '1px solid var(--color-border)',
        background: '#FFFFFF',
        padding: '16px',
        flexShrink: 0,
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          marginBottom: '12px',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0 1 18 14.158V11a6.002 6.002 0 0 0-4-5.659V5a2 2 0 1 0-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9"/>
          </svg>
          <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)', letterSpacing: '0.3px' }}>
            发送消息给主持平板
          </span>
        </div>

        {/* Quick message templates */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
          {QUICK_MESSAGES.map((msg, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(msg)}
              style={{
                padding: '6px 12px',
                background: 'var(--color-muted)',
                color: 'var(--color-foreground)',
                border: '1px solid var(--color-border)',
                borderRadius: '16px',
                fontSize: '12px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                (e.target as HTMLButtonElement).style.background = '#DBEAFE';
                (e.target as HTMLButtonElement).style.borderColor = 'var(--color-accent)';
              }}
              onMouseLeave={(e) => {
                (e.target as HTMLButtonElement).style.background = 'var(--color-muted)';
                (e.target as HTMLButtonElement).style.borderColor = 'var(--color-border)';
              }}
            >
              {msg}
            </button>
          ))}
        </div>

        {/* Custom message input */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleCustomSend(); }}
            placeholder="输入自定义消息..."
            style={{
              flex: 1,
              padding: '8px 12px',
              border: '1px solid var(--color-border)',
              borderRadius: '6px',
              fontSize: '13px',
              outline: 'none',
              background: 'var(--color-background)',
            }}
          />
          <button
            onClick={handleCustomSend}
            disabled={!customMessage.trim()}
            style={{
              padding: '8px 16px',
              background: customMessage.trim() ? 'var(--color-accent)' : 'var(--color-muted)',
              color: customMessage.trim() ? '#FFFFFF' : 'var(--color-secondary)',
              border: 'none',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: customMessage.trim() ? 'pointer' : 'not-allowed',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              letterSpacing: '0.3px',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
            发送
          </button>
        </div>

        {/* Sent messages log */}
        {sentMessages.length > 0 && (
          <div style={{ marginTop: '12px', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
            <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginBottom: '8px', letterSpacing: '0.3px' }}>
              已发送消息
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '80px', overflow: 'auto' }}>
              {sentMessages.map((s, i) => (
                <div key={i} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12px',
                }}>
                  <span style={{ color: 'var(--color-secondary)', fontSize: '11px' }}>{s.time}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  <span style={{ color: 'var(--color-foreground)' }}>{s.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ServiceLayout: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<ServiceHome />} />
      <Route path="*" element={<Navigate to="/service" replace />} />
    </Routes>
  );
};

export default ServiceLayout;
