import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { appAPI } from '../../services/api';

const typeIcons: Record<string, React.ReactNode> = {
  '常委会': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
    </svg>
  ),
  '办公会': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="6" x2="15" y2="6"/><line x1="9" y1="10" x2="15" y2="10"/><line x1="9" y1="14" x2="15" y2="14"/>
    </svg>
  ),
  '评审会': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  '专题会': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
    </svg>
  ),
  '培训会': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  ),
  '其他': (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2 2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
};

const statusConfig: Record<string, { bg: string; color: string; text: string }> = {
  '未开始': { bg: 'rgba(3, 105, 161, 0.08)', color: '#0369A1', text: '未开始' },
  '进行中': { bg: 'rgba(22, 163, 74, 0.08)', color: '#16A34A', text: '进行中' },
  '已结束': { bg: 'rgba(148, 163, 184, 0.15)', color: '#64748B', text: '已结束' },
};

const agendaTypeColors: Record<string, string> = {
  '签到': '#0369A1',
  '议程议题': '#0F172A',
  '汇报发言': '#D97706',
  '逐项表决': '#16A34A',
  '批量表决': '#16A34A',
  '宣誓标语': '#DC2626',
};

const AppMeeting: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState<any[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [agendaCache, setAgendaCache] = useState<Record<number, any[]>>({});

  useEffect(() => {
    loadMeetings();
  }, []);

  const loadMeetings = async () => {
    try {
      setLoading(true);
      const data = await appAPI.getMyMeetings();
      setMeetings(data || []);
    } catch (err) {
      console.error('加载会议列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = async (meetingId: number) => {
    if (expandedId === meetingId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(meetingId);
    if (!agendaCache[meetingId]) {
      try {
        const files = await appAPI.getLibraryFiles(meetingId);
        setAgendaCache(prev => ({ ...prev, [meetingId]: files || [] }));
      } catch (err) {
        console.error('加载议程文件失败:', err);
        setAgendaCache(prev => ({ ...prev, [meetingId]: [] }));
      }
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>;
  }

  return (
    <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
      <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '16px', fontFamily: 'var(--font-display)' }}>
        会议列表
      </div>

      {meetings.length === 0 ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)', fontSize: '14px' }}>
          暂无会议
        </div>
      ) : (
        meetings.map((meeting) => {
          const isExpanded = expandedId === meeting.id;
          const sc = statusConfig[meeting.status] || statusConfig['未开始'];
          const agendaFiles = agendaCache[meeting.id] || [];

          return (
            <div
              key={meeting.id}
              style={{
                background: '#FFFFFF',
                borderRadius: 'var(--radius-lg)',
                boxShadow: meeting.status === '进行中' ? '0 4px 14px rgba(3, 105, 161, 0.15)' : 'var(--shadow-md)',
                marginBottom: '12px',
                overflow: 'hidden',
                border: meeting.status === '进行中' ? '1.5px solid var(--color-accent)' : '1px solid var(--color-border)',
              }}
            >
              {/* Card Header */}
              <button
                onClick={() => toggleExpand(meeting.id)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '14px 16px', background: 'transparent', border: 'none',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                <div style={{
                  width: '44px', height: '44px', borderRadius: 'var(--radius-md)',
                  background: meeting.status === '进行中' ? 'var(--color-accent)' : 'var(--color-muted)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: meeting.status === '进行中' ? '#FFFFFF' : 'var(--color-secondary)',
                  flexShrink: 0,
                }}>
                  {typeIcons[meeting.type] || typeIcons['其他']}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-foreground)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {meeting.name}
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                    <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>{meeting.date}</span>
                    <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>{meeting.location}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                  <span style={{
                    padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
                    background: sc.bg, color: sc.color,
                  }}>
                    {sc.text}
                  </span>
                  <svg
                    width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                    style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform var(--transition-fast)' }}
                  >
                    <polyline points="6 9 12 15 18 9"/>
                  </svg>
                </div>
              </button>

              {/* Expanded Detail */}
              {isExpanded && (
                <div style={{ borderTop: '1px solid var(--color-border)' }}>
                  {/* Full meeting info */}
                  <div style={{ padding: '14px 16px', background: 'var(--color-background)' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <DetailItem label="会议类型" value={meeting.type || '-'} />
                      <DetailItem label="会议状态" value={meeting.status || '-'} />
                      <DetailItem label="日期" value={meeting.date || '-'} />
                      <DetailItem label="时间" value={meeting.time || '-'} />
                      <DetailItem label="地点" value={meeting.location || '-'} />
                      <DetailItem label="会议室" value={meeting.room || '-'} />
                    </div>
                    {meeting.schedule && (
                      <div style={{
                        marginTop: '10px', padding: '10px', background: '#FFFFFF',
                        borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)',
                      }}>
                        <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginBottom: '4px' }}>日程安排</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-foreground)', whiteSpace: 'pre-line', lineHeight: 1.5 }}>
                          {meeting.schedule}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Agenda Items / Files */}
                  {agendaFiles.length > 0 && (
                    <div style={{ padding: '0 16px 12px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '8px', marginTop: '8px' }}>
                        会议文件
                      </div>
                      {agendaFiles.map((file: any, idx: number) => (
                        <div
                          key={file.id}
                          style={{
                            display: 'flex', alignItems: 'flex-start', gap: '10px',
                            padding: '8px 0', borderBottom: '1px solid var(--color-muted)',
                          }}
                        >
                          <span style={{
                            fontSize: '11px', fontWeight: 600, color: '#FFFFFF',
                            background: 'var(--color-secondary)',
                            padding: '2px 8px', borderRadius: '4px', whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}>
                            {idx + 1}
                          </span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <button
                              onClick={(e) => { e.stopPropagation(); navigate('/app/reader/' + file.id); }}
                              style={{
                                display: 'flex', alignItems: 'center', gap: '8px',
                                padding: '6px 10px', marginBottom: '4px',
                                background: 'var(--color-background)', border: '1px solid var(--color-border)',
                                borderRadius: 'var(--radius-sm)', width: '100%',
                                cursor: 'pointer', textAlign: 'left',
                              }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                              </svg>
                              <span style={{ fontSize: '12px', color: 'var(--color-foreground)', flex: 1 }}>{file.name || file.original_name}</span>
                              <span style={{ fontSize: '10px', color: 'var(--color-secondary)' }}>{file.size ? (file.size + 'B') : ''}</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};

const DetailItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>{label}</span>
    <span style={{ fontSize: '12px', color: 'var(--color-foreground)', fontWeight: 500, marginLeft: '6px' }}>{value}</span>
  </div>
);

export default AppMeeting;
