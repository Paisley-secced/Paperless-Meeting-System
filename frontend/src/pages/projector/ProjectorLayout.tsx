import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { projectorAPI, type Meeting } from '../../services/api';

type DisplayMode = 'welcome' | 'signin' | 'agenda' | 'vote';

const DISPLAY_MODES: DisplayMode[] = ['welcome', 'signin', 'agenda', 'vote'];

const MODE_LABELS: Record<DisplayMode, string> = {
  welcome: '会议信息',
  signin: '签到统计',
  agenda: '当前议程',
  vote: '表决结果',
};

const MODE_DURATION: Record<DisplayMode, number> = {
  welcome: 8000,
  signin: 6000,
  agenda: 8000,
  vote: 8000,
};

const ProjectorHome: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(0);
  const [displayData, setDisplayData] = useState<any>({});
  const [signinStats, setSigninStats] = useState<any>(null);
  const [mode, setMode] = useState<DisplayMode>('welcome');
  const [autoCycle, setAutoCycle] = useState(true);
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadMeetings();
  }, []);

  useEffect(() => {
    if (selectedMeetingId) {
      loadDisplayData(selectedMeetingId);
    }
  }, [selectedMeetingId]);

  useEffect(() => {
    if (!autoCycle) return;
    const timer = setTimeout(() => {
      const idx = DISPLAY_MODES.indexOf(mode);
      const next = DISPLAY_MODES[(idx + 1) % DISPLAY_MODES.length];
      setMode(next);
    }, MODE_DURATION[mode]);
    return () => clearTimeout(timer);
  }, [mode, autoCycle]);

  const loadMeetings = async () => {
    try {
      setLoading(true);
      const data = await projectorAPI.getMeetings();
      setMeetings(data || []);
      if (data && data.length > 0) {
        setSelectedMeetingId(data[0].id);
      }
    } catch (err) {
      console.error('加载会议列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDisplayData = async (meetingId: number) => {
    try {
      const [data, stats] = await Promise.all([
        projectorAPI.getDisplay(meetingId),
        projectorAPI.getSigninStats(meetingId),
      ]);
      setDisplayData(data || {});
      setSigninStats(stats || null);
    } catch (err) {
      console.error('加载显示数据失败:', err);
    }
  };

  const meeting = displayData.meeting || {};
  const agendaItems = displayData.agendas || [];
  const voteResult = displayData.vote_result || null;

  const formatTime = useCallback((d: Date) => {
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    const s = String(d.getSeconds()).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }, []);

  const formatDate = useCallback((d: Date) => {
    const y = d.getFullYear();
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
    return `${y}年${mon}月${day}日 星期${weekDays[d.getDay()]}`;
  }, []);

  const shouldCount = signinStats?.should_count || 0;
  const actualCount = signinStats?.actual_count || 0;
  const attendCount = signinStats?.attend_count || 0;
  const observeCount = signinStats?.observe_count || 0;
  const attendActual = signinStats?.attend_actual || 0;
  const observeActual = signinStats?.observe_actual || 0;

  const totalVotes = voteResult
    ? (voteResult.agreeCount || 0) + (voteResult.disagreeCount || 0) + (voteResult.abstainCount || 0)
    : 0;
  const getPercent = (c: number) => totalVotes ? Math.round((c / totalVotes) * 100) : 0;

  const renderWelcome = () => (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100%', padding: '60px 80px', textAlign: 'center',
    }}>
      <div style={{
        width: '100px', height: '100px', borderRadius: '50%',
        border: '2px solid rgba(56, 189, 248, 0.4)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: '40px', background: 'rgba(56, 189, 248, 0.08)',
      }}>
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/>
          <path d="M9 12l2 2 4-4" strokeWidth="1.5"/>
        </svg>
      </div>

      <h1 style={{
        fontSize: '48px', fontWeight: 600, fontFamily: 'var(--font-display)',
        color: '#FFFFFF', letterSpacing: '4px', marginBottom: '24px', lineHeight: '1.3',
      }}>
        {meeting.name || '无纸化会议系统'}
      </h1>

      <div style={{ fontSize: '22px', color: 'rgba(226, 232, 240, 0.7)', letterSpacing: '2px', marginBottom: '48px' }}>
        {meeting.date || ''} · {meeting.time || ''}
      </div>

      <div style={{ fontSize: '18px', color: 'rgba(226, 232, 240, 0.5)', letterSpacing: '1px', whiteSpace: 'pre-line', lineHeight: '1.8' }}>
        {meeting.schedule || ''}
      </div>
    </div>
  );

  const renderSignIn = () => (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100%', padding: '60px 80px',
    }}>
      <h2 style={{
        fontSize: '36px', fontWeight: 600, fontFamily: 'var(--font-display)',
        color: '#FFFFFF', letterSpacing: '4px', marginBottom: '60px',
      }}>
        会议签到
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '40px', width: '100%', maxWidth: '900px' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '14px', color: 'rgba(226, 232, 240, 0.6)', letterSpacing: '2px', marginBottom: '16px' }}>应到</div>
          <div style={{ fontSize: '72px', fontWeight: 700, color: '#7DD3FC', fontFamily: 'var(--font-body)', lineHeight: '1' }}>
            {shouldCount}
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '14px', color: 'rgba(226, 232, 240, 0.6)', letterSpacing: '2px', marginBottom: '16px' }}>实到</div>
          <div style={{ fontSize: '72px', fontWeight: 700, color: '#86EFAC', fontFamily: 'var(--font-body)', lineHeight: '1' }}>
            {actualCount}
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '14px', color: 'rgba(226, 232, 240, 0.6)', letterSpacing: '2px', marginBottom: '16px' }}>出席</div>
          <div style={{ fontSize: '72px', fontWeight: 700, color: '#FFFFFF', fontFamily: 'var(--font-body)', lineHeight: '1' }}>
            {attendActual}/{attendCount}
          </div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '14px', color: 'rgba(226, 232, 240, 0.6)', letterSpacing: '2px', marginBottom: '16px' }}>列席</div>
          <div style={{ fontSize: '72px', fontWeight: 700, color: '#C084FC', fontFamily: 'var(--font-body)', lineHeight: '1' }}>
            {observeActual}/{observeCount}
          </div>
        </div>
      </div>
    </div>
  );

  const renderAgenda = () => (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100%', padding: '60px 80px',
    }}>
      <div style={{ fontSize: '16px', color: 'rgba(56, 189, 248, 0.8)', letterSpacing: '2px', marginBottom: '30px' }}>
        当前议程
      </div>

      {agendaItems.map((item: any, idx: number) => (
        <div key={item.id || idx} style={{
          display: 'flex', alignItems: 'center', gap: '20px',
          padding: '18px 0', width: '100%', maxWidth: '800px',
          borderBottom: '1px solid rgba(226, 232, 240, 0.1)',
          opacity: idx === 0 ? 1 : (idx === 1 ? 0.6 : 0.35),
        }}>
          <span style={{
            width: '36px', height: '36px', borderRadius: '50%',
            background: idx === 0 ? 'rgba(56, 189, 248, 0.3)' : 'rgba(255, 255, 255, 0.1)',
            color: idx === 0 ? '#7DD3FC' : 'rgba(226, 232, 240, 0.6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '16px', fontWeight: 600, flexShrink: 0,
          }}>
            {idx + 1}
          </span>
          <span style={{
            fontSize: idx === 0 ? '32px' : '20px',
            fontWeight: idx === 0 ? 600 : 400,
            fontFamily: 'var(--font-display)',
            color: idx === 0 ? '#FFFFFF' : 'rgba(226, 232, 240, 0.6)',
            letterSpacing: '1px', lineHeight: '1.4',
          }}>
            {item.title}
          </span>
          {idx === 0 && (
            <span style={{
              padding: '4px 12px', borderRadius: '20px',
              background: 'rgba(56, 189, 248, 0.2)',
              color: '#7DD3FC', fontSize: '14px', fontWeight: 500,
              letterSpacing: '1px', flexShrink: 0,
            }}>
              进行中
            </span>
          )}
        </div>
      ))}
    </div>
  );

  const renderVote = () => (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      height: '100%', padding: '60px 80px',
    }}>
      <h2 style={{
        fontSize: '32px', fontWeight: 600, fontFamily: 'var(--font-display)',
        color: '#FFFFFF', letterSpacing: '3px', marginBottom: '20px',
      }}>
        {voteResult?.title || '表决结果'}
      </h2>
      <div style={{ fontSize: '16px', color: 'rgba(226, 232, 240, 0.6)', letterSpacing: '1px', marginBottom: '50px' }}>
        应到 {voteResult?.shouldCount || 0} 人 · 实到 {voteResult?.actualCount || 0} 人
      </div>

      <div style={{ width: '100%', maxWidth: '700px', display: 'flex', flexDirection: 'column', gap: '30px' }}>
        {[
          { label: '同意', count: voteResult?.agreeCount || 0, color: '#22C55E', bg: 'rgba(34, 197, 94, 0.15)' },
          { label: '不同意', count: voteResult?.disagreeCount || 0, color: '#EF4444', bg: 'rgba(239, 68, 68, 0.15)' },
          { label: '弃权', count: voteResult?.abstainCount || 0, color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.15)' },
        ].map((item) => {
          const pct = getPercent(item.count);
          return (
            <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <span style={{
                width: '80px', fontSize: '22px', fontWeight: 600,
                color: item.color, textAlign: 'right', letterSpacing: '1px', flexShrink: 0,
              }}>
                {item.label}
              </span>
              <div style={{
                flex: 1, height: '48px', background: item.bg,
                borderRadius: '8px', overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%', width: `${pct}%`,
                  background: item.color, borderRadius: '8px',
                  transition: 'width 1200ms ease', minWidth: pct > 0 ? '4px' : '0',
                  display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
                  paddingRight: pct > 15 ? '16px' : '0',
                }}>
                  {pct > 15 && (
                    <span style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF' }}>
                      {item.count} 票
                    </span>
                  )}
                </div>
              </div>
              <span style={{
                width: '60px', fontSize: '28px', fontWeight: 700,
                color: item.color, textAlign: 'right', fontFamily: 'var(--font-body)', flexShrink: 0,
              }}>
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderContent = () => {
    switch (mode) {
      case 'welcome': return renderWelcome();
      case 'signin': return renderSignIn();
      case 'agenda': return renderAgenda();
      case 'vote': return renderVote();
      default: return renderWelcome();
    }
  };

  if (loading) {
    return (
      <div style={{
        width: '100vw', height: '100vh',
        background: '#0F172A', color: '#FFFFFF',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '14px',
      }}>
        加载中...
      </div>
    );
  }

  return (
    <div style={{
      width: '100vw', height: '100vh',
      background: '#0F172A', color: '#FFFFFF',
      fontFamily: 'var(--font-body)',
      display: 'flex', flexDirection: 'column',
      overflow: 'hidden', position: 'relative',
      userSelect: 'none',
    }}>
      {/* Meeting selector in top-left */}
      <div style={{ position: 'absolute', top: '12px', left: '20px', zIndex: 10 }}>
        <select
          value={selectedMeetingId}
          onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
          style={{
            padding: '4px 8px', borderRadius: '6px',
            border: '1px solid rgba(255,255,255,0.15)',
            background: 'rgba(255,255,255,0.06)',
            color: 'rgba(255,255,255,0.6)', fontSize: '12px',
            outline: 'none', cursor: 'pointer',
          }}
        >
          {meetings.map((m) => (
            <option key={m.id} value={m.id} style={{ color: '#000' }}>
              {m.name.length > 16 ? m.name.slice(0, 16) + '...' : m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Main display area */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {renderContent()}
      </div>

      {/* Bottom bar */}
      <div style={{
        height: '56px', background: 'rgba(15, 23, 42, 0.95)',
        borderTop: '1px solid rgba(226, 232, 240, 0.08)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 30px', flexShrink: 0,
      }}>
        {/* Mode tabs */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {DISPLAY_MODES.map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setAutoCycle(false); }}
              style={{
                padding: '6px 16px',
                background: mode === m ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                color: mode === m ? '#38BDF8' : 'rgba(226, 232, 240, 0.5)',
                border: 'none', borderRadius: '6px',
                fontSize: '13px', fontWeight: mode === m ? 600 : 400,
                cursor: 'pointer', letterSpacing: '0.5px',
              }}
            >
              {MODE_LABELS[m]}
            </button>
          ))}
        </div>

        {/* Center info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={() => setAutoCycle(!autoCycle)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '4px 10px', background: 'transparent',
              color: autoCycle ? 'rgba(56, 189, 248, 0.8)' : 'rgba(226, 232, 240, 0.4)',
              border: '1px solid rgba(226, 232, 240, 0.1)', borderRadius: '4px',
              fontSize: '12px', cursor: 'pointer',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
            </svg>
            {autoCycle ? '自动轮播' : '手动'}
          </button>

          <span style={{ fontSize: '13px', color: 'rgba(226, 232, 240, 0.4)' }}>
            {(meeting.name || '').length > 16 ? (meeting.name || '').slice(0, 16) + '...' : (meeting.name || '')}
          </span>
        </div>

        {/* Right: clock */}
        <div style={{ textAlign: 'right' }}>
          <div style={{
            fontSize: '20px', fontWeight: 700,
            fontFamily: 'var(--font-body)', color: '#38BDF8',
            fontVariantNumeric: 'tabular-nums', letterSpacing: '1px',
          }}>
            {formatTime(clock)}
          </div>
          <div style={{ fontSize: '11px', color: 'rgba(226, 232, 240, 0.4)', letterSpacing: '0.5px' }}>
            {formatDate(clock)}
          </div>
        </div>
      </div>
    </div>
  );
};

const ProjectorLayout: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<ProjectorHome />} />
      <Route path="*" element={<Navigate to="/projector" replace />} />
    </Routes>
  );
};

export default ProjectorLayout;
