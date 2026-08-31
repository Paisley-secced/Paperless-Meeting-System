import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { waitingAPI, type Meeting } from '../../services/api';

const WAITING_TIPS = [
  '请将手机调至静音或关闭状态',
  '请勿在会议室内吸烟或饮食',
  '请按座次表入座，保持会场秩序',
  '如有需要可使用参会终端发起服务请求',
  '会议资料可通过参会终端在线查阅',
  '请提前5分钟入场，做好参会准备',
];

const MEETING_ROOM_INFO: Record<string, { floor: string; capacity: string; facilities: string[] }> = {
  '第一会议室': { floor: '3楼', capacity: '30人', facilities: ['投影', '视频会议', '同声传译'] },
  '主会议厅A': { floor: '5楼', capacity: '80人', facilities: ['投影', '视频会议', '表决系统', '同声传译'] },
  '审委会会议室': { floor: '7楼', capacity: '15人', facilities: ['投影', '视频会议'] },
};

const WaitingHome: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [config, setConfig] = useState<any>({});
  const [clock, setClock] = useState(new Date());
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % WAITING_TIPS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [meetingsData, configData] = await Promise.all([
        waitingAPI.getMeetings(),
        waitingAPI.getConfig(),
      ]);
      setMeetings(meetingsData || []);
      setConfig(configData || {});
    } catch (err) {
      console.error('加载候会数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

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

  // Sort: in-progress first, then not-started, then ended
  const sortedMeetings = [...meetings].sort((a, b) => {
    const order: Record<string, number> = { '进行中': 0, '未开始': 1, '已结束': 2 };
    return (order[a.status] ?? 3) - (order[b.status] ?? 3);
  });

  const getStatusStyle = (status: string) => {
    switch (status) {
      case '进行中':
        return { bg: 'rgba(34, 197, 94, 0.15)', color: '#86EFAC', dot: '#22C55E' };
      case '未开始':
        return { bg: 'rgba(56, 189, 248, 0.15)', color: '#7DD3FC', dot: '#38BDF8' };
      case '已结束':
        return { bg: 'rgba(148, 163, 184, 0.1)', color: 'rgba(226, 232, 240, 0.5)', dot: '#94A3B8' };
      default:
        return { bg: 'transparent', color: '#fff', dot: '#fff' };
    }
  };

  if (loading) {
    return (
      <div style={{
        width: '100vw', height: '100vh',
        background: '#0F172A', color: '#FFFFFF',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '14px', userSelect: 'none',
      }}>
        加载中...
      </div>
    );
  }

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: '#0F172A',
      color: '#FFFFFF',
      fontFamily: 'var(--font-body)',
      display: 'flex',
      overflow: 'hidden',
      userSelect: 'none',
    }}>
      {/* Left sidebar - tips & info */}
      <div style={{
        width: '340px',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid rgba(226, 232, 240, 0.08)',
        padding: '30px',
      }}>
        {/* Logo / Title */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '40px',
        }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            background: 'rgba(56, 189, 248, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid rgba(56, 189, 248, 0.2)',
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
            </svg>
          </div>
          <span style={{
            fontSize: '18px',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            letterSpacing: '2px',
            color: '#FFFFFF',
          }}>
            候会大厅
          </span>
        </div>

        {/* Clock */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{
            fontSize: '56px',
            fontWeight: 700,
            fontFamily: 'var(--font-body)',
            color: '#38BDF8',
            letterSpacing: '2px',
            lineHeight: '1',
            fontVariantNumeric: 'tabular-nums',
          }}>
            {formatTime(clock)}
          </div>
          <div style={{
            fontSize: '14px',
            color: 'rgba(226, 232, 240, 0.45)',
            marginTop: '8px',
            letterSpacing: '1px',
          }}>
            {formatDate(clock)}
          </div>
        </div>

        {/* Divider */}
        <div style={{
          height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(226, 232, 240, 0.12), transparent)',
          marginBottom: '30px',
        }}/>

        {/* Waiting Tips */}
        <div style={{ flex: 1 }}>
          <div style={{
            fontSize: '12px',
            fontWeight: 600,
            color: 'rgba(226, 232, 240, 0.4)',
            letterSpacing: '1px',
            textTransform: 'uppercase',
            marginBottom: '16px',
          }}>
            参会须知
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}>
            {WAITING_TIPS.map((tip, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: idx === tipIndex ? 'rgba(56, 189, 248, 0.08)' : 'transparent',
                  transition: 'all 500ms ease',
                }}
              >
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  background: idx === tipIndex ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: '1px',
                }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={idx === tipIndex ? '#38BDF8' : 'rgba(226,232,240,0.4)'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <span style={{
                  fontSize: '13px',
                  color: idx === tipIndex ? 'rgba(226, 232, 240, 0.85)' : 'rgba(226, 232, 240, 0.4)',
                  lineHeight: '1.5',
                  transition: 'color 500ms ease',
                  letterSpacing: '0.3px',
                }}>
                  {tip}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom info */}
        <div style={{
          fontSize: '11px',
          color: 'rgba(226, 232, 240, 0.2)',
          textAlign: 'center',
          letterSpacing: '0.5px',
        }}>
          无纸化会议系统 v2.1.0
        </div>
      </div>

      {/* Right main area - meeting list */}
      <div style={{
        flex: 1,
        padding: '40px 50px',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'auto',
      }}>
        <div style={{
          textAlign: 'center',
          marginBottom: '40px',
        }}>
          <h2 style={{
            fontSize: '28px',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            color: '#FFFFFF',
            letterSpacing: '4px',
            marginBottom: '8px',
          }}>
            今日会议安排
          </h2>
          <div style={{ fontSize: '14px', color: 'rgba(226, 232, 240, 0.4)', letterSpacing: '1px' }}>
            请各位参会人员根据会议时间提前候会
          </div>
        </div>

        {sortedMeetings.length === 0 ? (
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'rgba(226, 232, 240, 0.3)',
            fontSize: '18px',
          }}>
            今日暂无会议安排
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
            {sortedMeetings.map((meeting, idx) => {
              const st = getStatusStyle(meeting.status);
              const roomInfo = MEETING_ROOM_INFO[meeting.room] || { floor: '-', capacity: '-', facilities: [] };
              const isActive = meeting.status === '进行中';
              const isHighlighted = idx === 0;

              return (
                <div
                  key={meeting.id}
                  style={{
                    borderRadius: '14px',
                    padding: '24px 30px',
                    background: isHighlighted ? 'rgba(56, 189, 248, 0.06)' : 'rgba(255, 255, 255, 0.02)',
                    border: isHighlighted ? '1px solid rgba(56, 189, 248, 0.2)' : '1px solid rgba(226, 232, 240, 0.06)',
                    position: 'relative',
                  }}
                >
                  {/* Status badge */}
                  <div style={{
                    position: 'absolute',
                    top: '20px',
                    right: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    background: st.bg,
                    fontSize: '13px',
                    fontWeight: 600,
                    color: st.color,
                    letterSpacing: '0.5px',
                  }}>
                    <span style={{
                      width: '6px',
                      height: '6px',
                      borderRadius: '50%',
                      background: st.dot,
                      display: 'inline-block',
                      animation: isActive ? 'pulse 2s infinite' : 'none',
                    }}/>
                    {meeting.status}
                  </div>

                  {/* Meeting type */}
                  <span style={{
                    display: 'inline-block',
                    padding: '2px 10px',
                    borderRadius: '4px',
                    border: '1px solid rgba(226, 232, 240, 0.15)',
                    fontSize: '11px',
                    color: 'rgba(226, 232, 240, 0.5)',
                    letterSpacing: '1px',
                    marginBottom: '14px',
                  }}>
                    {meeting.type}
                  </span>

                  {/* Meeting name */}
                  <div style={{
                    fontSize: '22px',
                    fontWeight: 600,
                    fontFamily: 'var(--font-display)',
                    color: '#FFFFFF',
                    letterSpacing: '1px',
                    marginBottom: '14px',
                    lineHeight: '1.4',
                    paddingRight: '100px',
                  }}>
                    {meeting.name}
                  </div>

                  {/* Details row */}
                  <div style={{
                    display: 'flex',
                    gap: '30px',
                    flexWrap: 'wrap',
                  }}>
                    {/* Time */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(56, 189, 248, 0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                      </svg>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 600, color: 'rgba(226, 232, 240, 0.9)', letterSpacing: '0.5px' }}>
                          {meeting.time}
                        </div>
                        <div style={{ fontSize: '11px', color: 'rgba(226, 232, 240, 0.4)' }}>
                          {meeting.date}
                        </div>
                      </div>
                    </div>

                    {/* Location */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(56, 189, 248, 0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: 600, color: 'rgba(226, 232, 240, 0.9)', letterSpacing: '0.5px' }}>
                          {meeting.location}
                        </div>
                        <div style={{ fontSize: '11px', color: 'rgba(226, 232, 240, 0.4)' }}>
                          {roomInfo.floor} · {meeting.room} · 容量{roomInfo.capacity}
                        </div>
                      </div>
                    </div>

                    {/* Schedule preview */}
                    {meeting.schedule && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(56, 189, 248, 0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
                        </svg>
                        <div style={{
                          fontSize: '13px',
                          color: 'rgba(226, 232, 240, 0.5)',
                          whiteSpace: 'pre-line',
                          lineHeight: '1.5',
                        }}>
                          {meeting.schedule}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Facilities */}
                  <div style={{
                    display: 'flex',
                    gap: '8px',
                    marginTop: '16px',
                    paddingTop: '16px',
                    borderTop: '1px solid rgba(226, 232, 240, 0.06)',
                  }}>
                    {roomInfo.facilities.map((f) => (
                      <span key={f} style={{
                        padding: '3px 10px',
                        borderRadius: '4px',
                        background: 'rgba(255, 255, 255, 0.04)',
                        color: 'rgba(226, 232, 240, 0.4)',
                        fontSize: '11px',
                        letterSpacing: '0.3px',
                      }}>
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom decoration */}
        <div style={{
          marginTop: 'auto',
          paddingTop: '30px',
          textAlign: 'center',
          fontSize: '11px',
          color: 'rgba(226, 232, 240, 0.15)',
          letterSpacing: '1px',
        }}>
          -- 请保持安静，文明候会 --
        </div>
      </div>
    </div>
  );
};

const WaitingLayout: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<WaitingHome />} />
      <Route path="*" element={<Navigate to="/waiting" replace />} />
    </Routes>
  );
};

export default WaitingLayout;
