import React, { useState, useEffect, useRef } from 'react';
import { appAPI, type PersonAccount } from '../../services/api';

type ToolView = 'grid' | 'contacts' | 'timer';

interface ToolItem {
  id: string;
  name: string;
  desc: string;
  view: ToolView;
  icon: React.ReactNode;
}

const tools: ToolItem[] = [
  {
    id: 'whiteboard', name: '协作白板', desc: '多人实时协作白板',
    view: 'grid',
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
      </svg>
    ),
  },
  {
    id: 'calendar', name: '日历日程', desc: '查看会议日程安排',
    view: 'grid',
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
      </svg>
    ),
  },
  {
    id: 'contacts', name: '通讯录', desc: '会议人员联系方式',
    view: 'contacts',
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
      </svg>
    ),
  },
  {
    id: 'timer', name: '计时器', desc: '发言计时与控制',
    view: 'timer',
    icon: (
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
    ),
  },
];

const toolColors: Record<string, { bg: string; color: string }> = {
  whiteboard: { bg: 'rgba(3, 105, 161, 0.08)', color: '#0369A1' },
  calendar: { bg: 'rgba(217, 119, 6, 0.08)', color: '#D97706' },
  contacts: { bg: 'rgba(22, 163, 74, 0.08)', color: '#16A34A' },
  timer: { bg: 'rgba(15, 23, 42, 0.06)', color: '#0F172A' },
};

const ContactsView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<Record<string, PersonAccount[]>>({});

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      setLoading(true);
      const data = await appAPI.getContacts();
      setContacts(data || {});
    } catch (err) {
      console.error('加载通讯录失败:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <button onClick={onBack} style={{
            width: '36px', height: '36px', border: 'none', background: 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', fontFamily: 'var(--font-display)' }}>
            通讯录
          </span>
        </div>
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
        <button onClick={onBack} style={{
          width: '36px', height: '36px', border: 'none', background: 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', fontFamily: 'var(--font-display)' }}>
          通讯录
        </span>
      </div>

      {Object.keys(contacts).length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)', fontSize: '14px' }}>
          暂无联系人
        </div>
      ) : (
        Object.entries(contacts).map(([unit, members]) => (
          <div key={unit} style={{ marginBottom: '16px' }}>
            <div style={{
              fontSize: '12px', fontWeight: 700, color: 'var(--color-secondary)',
              padding: '6px 0', borderBottom: '1px solid var(--color-border)',
              marginBottom: '6px', letterSpacing: '0.5px',
            }}>
              {unit}
            </div>
            {members.map((person) => (
              <div
                key={person.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '12px 0', borderBottom: '1px solid var(--color-muted)',
                }}
              >
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%',
                  background: 'var(--color-primary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#FFFFFF', fontSize: '16px', fontWeight: 700,
                  flexShrink: 0,
                }}>
                  {(person.name || '').charAt(0)}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)' }}>
                    {person.name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>
                    {person.position} · {person.phone}
                  </div>
                </div>
                <button style={{
                  width: '36px', height: '36px', borderRadius: '50%',
                  background: 'var(--color-muted)', border: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer',
                }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                  </svg>
                </button>
              </div>
            ))}
          </div>
        ))
      )}
    </div>
  );
};

const TimerView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [seconds, setSeconds] = useState(300);
  const [isRunning, setIsRunning] = useState(false);
  const [inputMinutes, setInputMinutes] = useState('5');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isRunning && seconds > 0) {
      intervalRef.current = setInterval(() => {
        setSeconds(s => {
          if (s <= 1) {
            setIsRunning(false);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isRunning, seconds > 0]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m.toString().padStart(2, '0') + ':' + sec.toString().padStart(2, '0');
  };

  const handleSetTime = () => {
    const mins = parseInt(inputMinutes) || 0;
    setSeconds(mins * 60);
    setIsRunning(false);
  };

  const progress = seconds / (parseInt(inputMinutes) * 60 || 300);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
        <button onClick={onBack} style={{
          width: '36px', height: '36px', border: 'none', background: 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', fontFamily: 'var(--font-display)' }}>
          计时器
        </span>
      </div>

      <div style={{
        background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-md)', padding: '32px 20px',
        textAlign: 'center', marginBottom: '16px',
      }}>
        <div style={{
          width: '160px', height: '160px', borderRadius: '50%',
          margin: '0 auto 20px',
          background: `conic-gradient(var(--color-primary) ${(1 - progress) * 360}deg, var(--color-muted) ${(1 - progress) * 360}deg)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          position: 'relative',
        }}>
          <div style={{
            width: '130px', height: '130px', borderRadius: '50%',
            background: '#FFFFFF',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{
              fontSize: '36px', fontWeight: 700, fontFamily: 'var(--font-display)',
              color: seconds <= 30 ? 'var(--color-destructive)' : 'var(--color-foreground)',
              letterSpacing: '1px',
            }}>
              {formatTime(seconds)}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '16px' }}>
          <button
            onClick={() => setIsRunning(!isRunning)}
            disabled={seconds === 0}
            style={{
              width: '56px', height: '56px', borderRadius: '50%',
              background: isRunning ? 'var(--color-destructive)' : 'var(--color-success)',
              border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', opacity: seconds === 0 ? 0.5 : 1,
            }}
          >
            {isRunning ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
            )}
          </button>
          <button
            onClick={() => { setIsRunning(false); handleSetTime(); }}
            style={{
              width: '56px', height: '56px', borderRadius: '50%',
              background: 'var(--color-muted)', border: '2px solid var(--color-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="1 4 1 10 7 10"/><path d="M1.05 17A10 10 0 1 0 4 6.55"/>
            </svg>
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>时长:</span>
          <input
            type="number"
            value={inputMinutes}
            onChange={(e) => setInputMinutes(e.target.value)}
            style={{
              width: '50px', height: '32px', textAlign: 'center',
              border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
              fontSize: '14px', fontWeight: 600,
            }}
          />
          <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>分钟</span>
          <button
            onClick={handleSetTime}
            style={{
              padding: '6px 14px', height: '32px',
              background: 'var(--color-primary)', color: '#FFFFFF',
              border: 'none', borderRadius: 'var(--radius-sm)',
              fontSize: '12px', fontWeight: 600, cursor: 'pointer',
            }}
          >
            设置
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px' }}>
        {[1, 3, 5, 10, 15].map(m => (
          <button
            key={m}
            onClick={() => { setSeconds(m * 60); setInputMinutes(String(m)); setIsRunning(false); }}
            style={{
              flex: 1, height: '36px', background: '#FFFFFF',
              border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
              fontSize: '12px', fontWeight: 600, color: 'var(--color-secondary)',
              cursor: 'pointer',
            }}
          >
            {m}min
          </button>
        ))}
      </div>
    </div>
  );
};

const AppTools: React.FC = () => {
  const [currentView, setCurrentView] = useState<ToolView>('grid');

  const handleToolClick = (tool: ToolItem) => {
    if (tool.view === 'grid') {
      alert(tool.name + '功能即将上线');
    } else {
      setCurrentView(tool.view);
    }
  };

  if (currentView === 'contacts') {
    return (
      <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
        <ContactsView onBack={() => setCurrentView('grid')} />
      </div>
    );
  }

  if (currentView === 'timer') {
    return (
      <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
        <TimerView onBack={() => setCurrentView('grid')} />
      </div>
    );
  }

  return (
    <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
      <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '16px', fontFamily: 'var(--font-display)' }}>
        会议工具
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
        {tools.map((tool) => {
          const tc = toolColors[tool.id];
          return (
            <button
              key={tool.id}
              onClick={() => handleToolClick(tool)}
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '20px 16px',
                textAlign: 'center',
                cursor: 'pointer',
                boxShadow: 'var(--shadow-sm)',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                gap: '10px',
                transition: 'all var(--transition-fast)',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.boxShadow = 'var(--shadow-md)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.boxShadow = 'var(--shadow-sm)'; }}
            >
              <div style={{
                width: '56px', height: '56px', borderRadius: 'var(--radius-md)',
                background: tc.bg, display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: tc.color,
              }}>
                {tool.icon}
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '4px' }}>
                  {tool.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', lineHeight: 1.4 }}>
                  {tool.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AppTools;
