import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { hostAPI, type Meeting } from '../../services/api';

const HostHome: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(0);
  const [meetingInfo, setMeetingInfo] = useState<any>(null);
  const [agendaItems, setAgendaItems] = useState<any[]>([]);
  const [currentAgendaIndex, setCurrentAgendaIndex] = useState(0);
  const [pushedToProjector, setPushedToProjector] = useState<string | null>(null);
  const [voteResults, setVoteResults] = useState<any>(null);
  const [signinStats, setSigninStats] = useState<any>(null);

  useEffect(() => {
    loadMeetings();
  }, []);

  useEffect(() => {
    if (selectedMeetingId) {
      loadMeetingDetail(selectedMeetingId);
    }
  }, [selectedMeetingId]);

  const loadMeetings = async () => {
    try {
      setLoading(true);
      const data = await hostAPI.getMeetings();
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

  const loadMeetingDetail = async (meetingId: number) => {
    try {
      const [info, stats] = await Promise.all([
        hostAPI.getMeetingInfo(meetingId),
        hostAPI.getSigninStats(meetingId),
      ]);
      setMeetingInfo(info);
      setSigninStats(stats);
      setAgendaItems(info?.agendas || []);
      setCurrentAgendaIndex(0);
      setVoteResults(null);
      setPushedToProjector(null);
    } catch (err) {
      console.error('加载会议详情失败:', err);
    }
  };

  const meeting = meetingInfo?.meeting;
  const currentAgenda = agendaItems[currentAgendaIndex];

  const handlePrevAgenda = async () => {
    if (currentAgendaIndex > 0 && currentAgenda) {
      try {
        await hostAPI.controlAgenda(currentAgenda.id, 'prev');
        setCurrentAgendaIndex(currentAgendaIndex - 1);
        setPushedToProjector(null);
        setVoteResults(null);
      } catch (err) {
        console.error('上一项失败:', err);
      }
    }
  };

  const handleNextAgenda = async () => {
    if (currentAgendaIndex < agendaItems.length - 1 && currentAgenda) {
      try {
        await hostAPI.controlAgenda(currentAgenda.id, 'next');
        setCurrentAgendaIndex(currentAgendaIndex + 1);
        setPushedToProjector(null);
        setVoteResults(null);
      } catch (err) {
        console.error('下一项失败:', err);
      }
    }
  };

  const handleStartAgenda = async () => {
    if (currentAgenda && currentAgenda.status === '未开始') {
      try {
        await hostAPI.controlAgenda(currentAgenda.id, 'start');
        setAgendaItems((prev) =>
          prev.map((a, i) => (i === currentAgendaIndex ? { ...a, status: '进行中' } : a))
        );
      } catch (err) {
        console.error('开始议程失败:', err);
      }
    }
  };

  const handleEndAgenda = async () => {
    if (currentAgenda && currentAgenda.status === '进行中') {
      try {
        await hostAPI.controlAgenda(currentAgenda.id, 'end');
        setAgendaItems((prev) =>
          prev.map((a, i) => (i === currentAgendaIndex ? { ...a, status: '已结束' } : a))
        );
        if (currentAgenda.type === '投票') {
          try {
            const result = await hostAPI.getVoteResults(currentAgenda.id);
            setVoteResults(result);
          } catch (err) {
            console.error('获取投票结果失败:', err);
          }
        }
      } catch (err) {
        console.error('结束议程失败:', err);
      }
    }
  };

  const handleShowResult = async () => {
    if (currentAgenda) {
      try {
        await hostAPI.controlAgenda(currentAgenda.id, 'show_result');
        const result = await hostAPI.getVoteResults(currentAgenda.id);
        setVoteResults(result);
      } catch (err) {
        console.error('显示结果失败:', err);
      }
    }
  };

  const handlePushProjector = async (type: string) => {
    try {
      await hostAPI.setProjectionMode(type);
      setPushedToProjector(type);
    } catch (err) {
      console.error('投屏失败:', err);
    }
  };

  const isFirst = currentAgendaIndex === 0;
  const isLast = currentAgendaIndex === agendaItems.length - 1;

  const agendaStatus = currentAgenda?.status || '未开始';
  const canStart = agendaStatus === '未开始';
  const canEnd = agendaStatus === '进行中';

  const totalVotes = voteResults
    ? (voteResults.agreeCount || 0) + (voteResults.disagreeCount || 0) + (voteResults.abstainCount || 0)
    : 0;

  const getVoteBarPercent = (count: number) => {
    if (!totalVotes) return 0;
    return Math.round((count / totalVotes) * 100);
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--color-background)',
      }}>
        <header style={{
          height: '56px',
          background: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
        }}>
          <span style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF' }}>主持平板</span>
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
            <rect x="4" y="2" width="16" height="20" rx="2"/><polyline points="9 18 12 15 15 18"/>
          </svg>
          <span style={{ fontSize: '16px', fontWeight: 600, color: '#FFFFFF', letterSpacing: '0.5px' }}>
            主持平板
          </span>
        </div>
        <select
          value={selectedMeetingId}
          onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
          style={{
            padding: '4px 8px',
            borderRadius: '6px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.08)',
            color: '#FFFFFF',
            fontSize: '12px',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          {meetings.map((m) => (
            <option key={m.id} value={m.id} style={{ color: '#000' }}>
              {m.name.length > 12 ? m.name.slice(0, 12) + '...' : m.name}
            </option>
          ))}
        </select>
      </header>

      {/* Meeting info bar */}
      <div style={{
        padding: '10px 16px',
        background: '#FFFFFF',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '12px',
        color: 'var(--color-secondary)',
      }}>
        <span>{meeting?.time || '-'}</span>
        <span>{meeting?.location || '-'}</span>
        <span style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: meeting?.status === '进行中' ? 'var(--color-success)' : 'var(--color-warning)',
            display: 'inline-block',
          }}/>
          {meeting?.status || '-'}
        </span>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Current Agenda Card */}
        <div style={{
          background: 'var(--color-primary)',
          borderRadius: 'var(--radius-lg)',
          padding: '24px 20px',
          color: '#FFFFFF',
        }}>
          <div style={{ fontSize: '11px', fontWeight: 600, opacity: 0.6, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>
            当前议程 · {currentAgenda?.type || '-'}
          </div>
          <div style={{
            fontSize: '20px',
            fontWeight: 600,
            fontFamily: 'var(--font-display)',
            lineHeight: '1.4',
            letterSpacing: '0.5px',
            marginBottom: '12px',
          }}>
            {currentAgenda?.title || '暂无议程'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              padding: '3px 10px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              background: agendaStatus === '进行中'
                ? 'rgba(22, 163, 74, 0.25)'
                : agendaStatus === '已结束'
                  ? 'rgba(255, 255, 255, 0.15)'
                  : 'rgba(255, 255, 255, 0.1)',
              color: agendaStatus === '进行中' ? '#86EFAC' : 'rgba(255,255,255,0.8)',
            }}>
              {agendaStatus}
            </span>
            <span style={{ fontSize: '12px', opacity: 0.5 }}>
              {agendaItems.length > 0 ? (currentAgendaIndex + 1) + ' / ' + agendaItems.length : '-'}
            </span>
          </div>
        </div>

        {/* Process Control Buttons */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '8px',
        }}>
          <button
            onClick={handlePrevAgenda}
            disabled={isFirst}
            style={{
              padding: '14px 8px',
              background: isFirst ? 'var(--color-muted)' : '#FFFFFF',
              color: isFirst ? 'var(--color-secondary)' : 'var(--color-foreground)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: isFirst ? 'not-allowed' : 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              boxShadow: isFirst ? 'none' : 'var(--shadow-sm)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            <span style={{ fontSize: '10px' }}>上一项</span>
          </button>

          <button
            onClick={handleStartAgenda}
            disabled={!canStart}
            style={{
              padding: '14px 8px',
              background: canStart ? 'var(--color-accent)' : 'var(--color-muted)',
              color: canStart ? '#FFFFFF' : 'var(--color-secondary)',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: canStart ? 'pointer' : 'not-allowed',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            <span style={{ fontSize: '10px' }}>开始</span>
          </button>

          <button
            onClick={handleShowResult}
            disabled={agendaStatus === '未开始'}
            style={{
              padding: '14px 8px',
              background: agendaStatus === '未开始' ? 'var(--color-muted)' : '#FFFFFF',
              color: agendaStatus === '未开始' ? 'var(--color-secondary)' : 'var(--color-foreground)',
              border: agendaStatus === '未开始' ? '1px solid var(--color-border)' : '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: agendaStatus === '未开始' ? 'not-allowed' : 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              boxShadow: agendaStatus === '未开始' ? 'none' : 'var(--shadow-sm)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
            </svg>
            <span style={{ fontSize: '10px' }}>显示结果</span>
          </button>

          <button
            onClick={handleEndAgenda}
            disabled={!canEnd}
            style={{
              padding: '14px 8px',
              background: canEnd ? '#FFFFFF' : 'var(--color-muted)',
              color: canEnd ? 'var(--color-destructive)' : 'var(--color-secondary)',
              border: canEnd ? '1px solid var(--color-destructive)' : '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: canEnd ? 'pointer' : 'not-allowed',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            </svg>
            <span style={{ fontSize: '10px' }}>结束</span>
          </button>

          <button
            onClick={handleNextAgenda}
            disabled={isLast}
            style={{
              padding: '14px 8px',
              background: isLast ? 'var(--color-muted)' : '#FFFFFF',
              color: isLast ? 'var(--color-secondary)' : 'var(--color-foreground)',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              fontSize: '13px',
              fontWeight: 600,
              cursor: isLast ? 'not-allowed' : 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              boxShadow: isLast ? 'none' : 'var(--shadow-sm)',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
            <span style={{ fontSize: '10px' }}>下一项</span>
          </button>
        </div>

        {/* Vote Result Preview */}
        {voteResults ? (
          <div style={{
            background: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border)',
            padding: '16px',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{
              fontSize: '13px',
              fontWeight: 600,
              color: 'var(--color-foreground)',
              marginBottom: '14px',
              letterSpacing: '0.3px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
              </svg>
              表决结果预览
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '10px',
              marginBottom: '16px',
            }}>
              <div style={{ textAlign: 'center', padding: '12px 8px', background: '#F0FDF4', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-success)', fontFamily: 'var(--font-body)' }}>
                  {voteResults.agreeCount || 0}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px' }}>同意</div>
              </div>
              <div style={{ textAlign: 'center', padding: '12px 8px', background: '#FEF2F2', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-destructive)', fontFamily: 'var(--font-body)' }}>
                  {voteResults.disagreeCount || 0}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px' }}>不同意</div>
              </div>
              <div style={{ textAlign: 'center', padding: '12px 8px', background: '#F8FAFC', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '22px', fontWeight: 700, color: 'var(--color-secondary)', fontFamily: 'var(--font-body)' }}>
                  {voteResults.abstainCount || 0}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px' }}>弃权</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { label: '同意', count: voteResults.agreeCount || 0, color: 'var(--color-success)', bg: '#DCFCE7' },
                { label: '不同意', count: voteResults.disagreeCount || 0, color: 'var(--color-destructive)', bg: '#FEE2E2' },
                { label: '弃权', count: voteResults.abstainCount || 0, color: 'var(--color-secondary)', bg: 'var(--color-muted)' },
              ].map((item) => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '40px', fontSize: '11px', fontWeight: 600, color: 'var(--color-secondary)', textAlign: 'right', flexShrink: 0 }}>
                    {item.label}
                  </span>
                  <div style={{
                    flex: 1, height: '20px', background: item.bg, borderRadius: '4px', overflow: 'hidden', position: 'relative',
                  }}>
                    <div style={{
                      height: '100%', width: `${getVoteBarPercent(item.count)}%`,
                      background: item.color, borderRadius: '4px',
                      transition: 'width 600ms ease', minWidth: totalVotes > 0 ? '2px' : '0',
                    }}/>
                  </div>
                  <span style={{ width: '32px', fontSize: '12px', fontWeight: 700, color: item.color, textAlign: 'right', flexShrink: 0 }}>
                    {getVoteBarPercent(item.count)}%
                  </span>
                </div>
              ))}
            </div>

            <div style={{
              marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--color-border)',
              display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--color-secondary)',
            }}>
              <span>应到 {voteResults.shouldCount || 0} 人</span>
              <span>实到 {voteResults.actualCount || 0} 人</span>
              <span>参投率 {voteResults.shouldCount ? Math.round(((voteResults.actualCount || 0) / (voteResults.shouldCount || 1)) * 100) : 0}%</span>
            </div>
          </div>
        ) : (
          <div style={{
            background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border)', padding: '24px 16px',
            textAlign: 'center', color: 'var(--color-secondary)', fontSize: '13px',
          }}>
            当前议程无表决内容
          </div>
        )}

        {/* Sign-in Status Summary */}
        {signinStats && (
          <div style={{
            background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border)', padding: '16px',
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{
              fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)',
              marginBottom: '12px', letterSpacing: '0.3px',
              display: 'flex', alignItems: 'center', gap: '6px',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/>
              </svg>
              签到状态
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <div style={{ textAlign: 'center', padding: '14px 8px', background: 'var(--color-background)', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-accent)', fontFamily: 'var(--font-body)' }}>
                  {signinStats.should_count || 0}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px' }}>应到</div>
              </div>
              <div style={{ textAlign: 'center', padding: '14px 8px', background: '#F0FDF4', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-success)', fontFamily: 'var(--font-body)' }}>
                  {signinStats.actual_count || 0}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px' }}>实到</div>
              </div>
              <div style={{ textAlign: 'center', padding: '14px 8px', background: '#FEF2F2', borderRadius: 'var(--radius-md)' }}>
                <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-destructive)', fontFamily: 'var(--font-body)' }}>
                  {signinStats.absent_count || 0}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px' }}>未到</div>
              </div>
            </div>
          </div>
        )}

        {/* Projection Control */}
        <div style={{
          background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--color-border)', padding: '16px',
          boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{
            fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)',
            marginBottom: '12px', letterSpacing: '0.3px',
            display: 'flex', alignItems: 'center', gap: '6px',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="15" x2="12" y2="20"/><line x1="8" y1="20" x2="16" y2="20"/>
            </svg>
            投屏控制
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
            {[
              { key: 'welcome', label: '欢迎页', icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                </svg>
              )},
              { key: 'signin', label: '签到页', icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/>
                </svg>
              )},
              { key: 'agenda', label: '议程页', icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
                </svg>
              )},
              { key: 'vote', label: '表决页', icon: (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
                </svg>
              )},
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => handlePushProjector(item.key)}
                style={{
                  padding: '12px',
                  background: pushedToProjector === item.key ? '#DBEAFE' : 'var(--color-background)',
                  color: pushedToProjector === item.key ? 'var(--color-accent)' : 'var(--color-secondary)',
                  border: pushedToProjector === item.key ? '1px solid var(--color-accent)' : '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  gap: '6px', fontSize: '12px', fontWeight: 600,
                  transition: 'all var(--transition-fast)',
                }}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          {pushedToProjector && (
            <div style={{
              marginTop: '10px', padding: '8px 12px',
              background: '#EFF6FF', borderRadius: '6px',
              fontSize: '12px', color: 'var(--color-accent)',
              display: 'flex', alignItems: 'center', gap: '6px',
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              已推送 {pushedToProjector === 'welcome' ? '欢迎页' : pushedToProjector === 'signin' ? '签到页' : pushedToProjector === 'agenda' ? '议程页' : '表决页'} 至投影大屏
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const HostLayout: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<HostHome />} />
      <Route path="*" element={<Navigate to="/host" replace />} />
    </Routes>
  );
};

export default HostLayout;
