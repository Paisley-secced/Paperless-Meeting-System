import React, { useState, useEffect } from 'react';
import ActionButton from '../../components/ActionButton';
import { processAPI, communicationAPI, Meeting, AgendaItem, CommLog } from '../../services/api';

const ProcessControl: React.FC = () => {
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(0);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [agendaItems, setAgendaItems] = useState<AgendaItem[]>([]);
  const [logs, setLogs] = useState<CommLog[]>([]);
  const [seats, setSeats] = useState<any[]>([]);
  const [signinStats, setSigninStats] = useState<any>({ should_count: 0, actual_count: 0, leave_count: 0, not_arrived_count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  // ========== 投票结果弹窗 ==========
  const [showVoteResultModal, setShowVoteResultModal] = useState<boolean>(false);
  const [voteResultData, setVoteResultData] = useState<any>(null);
  const [loadingResult, setLoadingResult] = useState<boolean>(false);

  useEffect(() => {
    loadMeetings();
    loadCommunicationLogs();
  }, []);

  useEffect(() => {
    if (selectedMeetingId) {
      loadMeetingData(selectedMeetingId);
    }
  }, [selectedMeetingId]);

  async function loadMeetings() {
    try {
      const data = await processAPI.getMeetings();
      setMeetings(data);
      if (data.length > 0) {
        const inProgress = data.find((m) => m.status === '进行中');
        setSelectedMeetingId(inProgress ? inProgress.id : data[1]?.id || data[0]?.id || 0);
      }
    } catch (err: any) {
      setError('加载会议列表失败: ' + (err.message || ''));
    }
  }

  async function loadMeetingData(meetingId: number) {
    setLoading(true);
    setError('');
    try {
      const [seatData, signinData, agendaData] = await Promise.all([
        processAPI.getSeatStatus(meetingId),
        processAPI.getSigninStats(meetingId),
        processAPI.getAgendas(meetingId),
      ]);
      setSeats(seatData);
      setSigninStats(signinData);
      setAgendaItems(agendaData);
    } catch (err: any) {
      setError('加载会议数据失败: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  }

  async function loadCommunicationLogs() {
    try {
      const data = await communicationAPI.getLogs({ page_size: 50 });
      setLogs(data.items || []);
    } catch (err: any) {
      console.error('加载通信日志失败:', err);
    }
  }

  // ========== 获取投票结果 ==========
  const fetchVoteResult = async (agendaId: number) => {
    setLoadingResult(true);
    try {
      const response = await fetch(
        `http://192.168.0.60:18080/app/agendas/${agendaId}/vote-result`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      const result = await response.json();
      if (result.code === 0) {
        setVoteResultData(result.data);
        setShowVoteResultModal(true);
      } else {
        setError(result.message || '获取投票结果失败');
      }
    } catch (e: any) {
      setError('获取投票结果失败: ' + e.message);
    } finally {
      setLoadingResult(false);
    }
  };

  function getSeatDisplayData() {
    if (seats && seats.length > 0) {
      return seats;
    }
    return Array.from({ length: 25 }, (_, i) => ({
      id: `seat-${i + 1}`,
      name: `空位${i + 1}`,
      status: 'offline',
    }));
  }

  function handleAgendaAction(agendaId: number, action: string) {
    setError('');
    (async () => {
      try {
        switch (action) {
          case '开始': {
          await processAPI.startAgenda(agendaId);
          // ========== 新增：设置投影模式为 agenda，并传递议程 ID ==========
          await fetch(
            `http://192.168.0.60:18080/app/process/projection-mode?meeting_id=${selectedMeetingId}&mode=agenda`,
            {
              method: 'PUT',
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json',
              },
            }
          );
          // 额外存储当前议程 ID（用于工作人员端显示）
          await fetch(
            `http://192.168.0.60:18080/app/config`,
            {
              method: 'PUT',
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                configs: {
                  [`current_agenda_id_${selectedMeetingId}`]: String(agendaId)
                }
              }),
            }
          );
          setMessage(`议程已开始，投影模式已切换`);
          break;
        }
          case '显示结果': {
            // 判断当前议程是否为投票类型
            const currentItem = agendaItems.find(item => item.id === agendaId);
            const voteTypes = ['逐项表决', '批量表决', '部门分组测评', '评审评分', '差额评选'];
            
            if (currentItem && voteTypes.includes(currentItem.type)) {
              // 投票类型 → 获取投票结果并弹窗
              await fetchVoteResult(agendaId);
              // 同时更新议程状态为"已展示结果"
              await processAPI.showResult(agendaId);
            } else {
              // 非投票类型 → 原有逻辑
              await processAPI.showResult(agendaId);
            }
            break;
          }
          case '结束': await processAPI.endAgenda(agendaId); break;
          case '退出': {
          await processAPI.exitAgenda(agendaId);
          // 退出时恢复默认模式
          await fetch(
            `http://192.168.0.60:18080/app/process/projection-mode?meeting_id=${selectedMeetingId}&mode=default`,
            {
              method: 'PUT',
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json',
              },
            }
          );
          break;
        }
        }
        if (selectedMeetingId) {
          loadMeetingData(selectedMeetingId);
        }
      } catch (err: any) {
        setError('操作失败: ' + (err.message || ''));
      }
    })();
  }

  // 签到控制函数
  async function handleSigninControl(action: 'start' | 'end' | 'show-result' | 'exit') {
    if (!selectedMeetingId) {
      setError('请先选择会议');
      return;
    }
    setError('');
    try {
      const response = await fetch(`http://192.168.0.60:18080/app/process/signin/${selectedMeetingId}/${action}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json',
        },
      });
      const result = await response.json();
      if (result.code === 0) {
        const actionMap: Record<string, string> = {
          'start': '签到已开始',
          'end': '签到已结束',
          'show-result': '已显示签到结果',
          'exit': '已退出签到',
        };
        setMessage(actionMap[action] || '操作成功');
        loadMeetingData(selectedMeetingId);
        setTimeout(() => setMessage(null), 3000);
      } else {
        setError(result.message || '操作失败');
      }
    } catch (e: any) {
      setError('操作失败: ' + e.message);
    }
  }

  // 设置投影模式
  async function handleSetProjectionMode(mode: string, label: string) {
    if (!selectedMeetingId) {
      setError('请先选择会议');
      return;
    }
    setError('');
    try {
      const response = await fetch(
        `http://192.168.0.60:18080/app/process/projection-mode?meeting_id=${selectedMeetingId}&mode=${mode}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json',
          },
        }
      );
      const result = await response.json();
      if (result.code === 0) {
        setMessage(`已切换到: ${label}`);
        window.open('/#/projector', '_blank');
        setTimeout(() => setMessage(null), 3000);
      } else {
        setError(result.message || '切换失败');
      }
    } catch (e: any) {
      setError('切换失败: ' + e.message);
    }
  }

  const typeBadgeColors: Record<string, string> = {
    '签到': '#16A34A', '议程议题': '#0369A1', '汇报发言': '#D97706', '语音播报': '#7C3AED',
    '逐项表决': '#DC2626', '批量表决': '#EA580C', '部门分组测评': '#0891B2', '差额评选': '#2563EB',
    '评审评分': '#4F46E5', '人事专题': '#DB2777', '宣誓标语': '#9333EA',
  };

  const statusColors: Record<string, string> = { '未开始': '#64748B', '进行中': '#16A34A', '已结束': '#0369A1' };

  const cardStyle: React.CSSProperties = {
    background: '#FFFFFF', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-lg)', padding: '20px',
  };

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
  };

  const seatDisplay = getSeatDisplayData();
  // 使用 status 字段判断在线/离线（后端已返回 status）
  const onlineSeats = seatDisplay.filter((s: any) => s.status === 'online').length;
  const emptySeats = seatDisplay.filter((s: any) => s.status === 'offline' || s.status === 'empty').length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>进程控制</h2>
        <select value={selectedMeetingId} onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
          style={{ ...inputStyle, minWidth: '280px' }}>
          {meetings.map((m) => (
            <option key={m.id} value={m.id}>{m.name} ({m.status})</option>
          ))}
        </select>
      </div>

      {message && (
        <div style={{
          padding: '10px 16px',
          marginBottom: '16px',
          borderRadius: 'var(--radius-sm)',
          fontSize: '13px',
          background: 'rgba(22,163,74,0.08)',
          border: '1px solid rgba(22,163,74,0.3)',
          color: 'var(--color-success)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>{message}</span>
          <button onClick={() => setMessage(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: 'inherit' }}>×</button>
        </div>
      )}

      {error && (
        <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.08)', color: 'var(--color-destructive)', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', border: '1px solid rgba(220,38,38,0.2)' }}>
          {error}
          <button onClick={() => setError('')} style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: 'inherit' }}>×</button>
        </div>
      )}

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      )}

      {!loading && (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '20px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Top cards: Seat Monitoring + Sign-in + Projection */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
            {/* Seat Monitoring */}
            <div style={cardStyle}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '14px' }}>坐席监测</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '6px' }}>
                {seatDisplay.map((seat: any) => (
                  <div key={seat.id} style={{
                    padding: '8px 4px', borderRadius: 'var(--radius-sm)',
                    background: seat.status === 'online' ? 'rgba(22,163,74,0.1)' : 'var(--color-muted)',
                    border: `1px solid ${seat.status === 'online' ? 'rgba(22,163,74,0.3)' : 'var(--color-border)'}`,
                    textAlign: 'center', fontSize: '10px', transition: 'all var(--transition-fast)',
                  }}>
                    <div style={{
                      width: '8px', height: '8px', borderRadius: '50%', margin: '0 auto 3px',
                      background: seat.status === 'online' ? 'var(--color-success)' : '#CBD5E1',
                    }} />
                    <span style={{ color: seat.status === 'online' ? 'var(--color-foreground)' : '#94A3B8' }}>
                      {seat.name}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: '16px', marginTop: '12px', fontSize: '11px', color: 'var(--color-secondary)' }}>
                <span><span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-success)', marginRight: '4px' }} />已入座 {onlineSeats}</span>
                <span><span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#CBD5E1', marginRight: '4px' }} />空闲 {emptySeats}</span>
              </div>
            </div>

            {/* Sign-in Statistics */}
            <div style={cardStyle}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '14px' }}>签到大屏</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {[
                  { label: '应到', value: String(signinStats?.should_count || 0), color: 'var(--color-foreground)' },
                  { label: '实到', value: String(signinStats?.actual_count || 0), color: 'var(--color-success)' },
                  { label: '请假', value: String(signinStats?.leave_count || 0), color: '#D97706' },
                  { label: '未按', value: String(signinStats?.not_arrived_count || 0), color: '#DC2626' },
                ].map((stat) => (
                  <div key={stat.label} style={{
                    textAlign: 'center', padding: '14px 10px',
                    background: 'var(--color-background)', borderRadius: 'var(--radius-md)',
                  }}>
                    <div style={{ fontSize: '22px', fontWeight: 700, color: stat.color, fontFamily: 'var(--font-display)' }}>{stat.value}</div>
                    <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '4px' }}>{stat.label}</div>
                  </div>
                ))}
              </div>
              
              {/* 签到控制按钮 */}
              <div style={{ marginTop: '14px', borderTop: '1px solid var(--color-border)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => handleSigninControl('start')}
                    style={{
                      padding: '6px 16px',
                      background: '#16A34A',
                      color: '#FFF',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 500,
                    }}
                  >
                    开始签到
                  </button>
                  <button
                    onClick={() => handleSigninControl('end')}
                    style={{
                      padding: '6px 16px',
                      background: '#DC2626',
                      color: '#FFF',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 500,
                    }}
                  >
                    结束签到
                  </button>
                  <button
                    onClick={() => handleSigninControl('show-result')}
                    style={{
                      padding: '6px 16px',
                      background: '#0369A1',
                      color: '#FFF',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 500,
                    }}
                  >
                    显示结果
                  </button>
                  <button
                    onClick={() => handleSigninControl('exit')}
                    style={{
                      padding: '6px 16px',
                      background: '#6B7280',
                      color: '#FFF',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '13px',
                      fontWeight: 500,
                    }}
                  >
                    退出签到
                  </button>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '6px' }}>
                  控制参会人员端的签到功能
                </div>
              </div>

              <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                <ActionButton variant="primary" size="sm" onClick={() => window.open('/#/projector', '_blank')} style={{ flex: 1 }}>签到大屏</ActionButton>
                <ActionButton variant="secondary" size="sm" onClick={() => selectedMeetingId && loadMeetingData(selectedMeetingId)} style={{ flex: 1 }}>刷新</ActionButton>
              </div>
            </div>

            {/* Projection Control */}
            <div style={cardStyle}>
              <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '14px' }}>大屏投影</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[
                  { key: 'signin', label: '签到界面' },
                  { key: 'agenda', label: '议程进度' },
                  { key: 'vote', label: '表决结果' },
                  { key: 'info', label: '会议信息' },
                ].map((item) => (
                  <button 
                    key={item.key}
                    onClick={() => handleSetProjectionMode(item.key, item.label)}
                    style={{
                      padding: '10px 14px', fontSize: '12px', fontWeight: 500,
                      border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
                      background: '#FFF', cursor: 'pointer', textAlign: 'left',
                      color: 'var(--color-secondary)', transition: 'all var(--transition-fast)',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.color = 'var(--color-accent)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.color = 'var(--color-secondary)'; }}
                  >
                    {item.label}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Agenda Process List */}
          <div style={cardStyle}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '16px' }}>议程进程</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {agendaItems.length === 0 && (
                <div style={{ textAlign: 'center', padding: '30px', color: 'var(--color-secondary)', fontSize: '13px' }}>暂无议程数据</div>
              )}
              {agendaItems.sort((a, b) => (a.order || 0) - (b.order || 0)).map((item, idx) => (
                <div key={item.id} style={{
                  display: 'flex', alignItems: 'center', gap: '14px',
                  padding: '12px 16px', borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--color-border)', transition: 'all var(--transition-fast)',
                }}>
                  <span style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    background: statusColors[item.status] || '#64748B', color: '#FFF',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '11px', fontWeight: 600, flexShrink: 0,
                  }}>{idx + 1}</span>
                  <span style={{
                    padding: '2px 10px', borderRadius: '12px', fontSize: '11px',
                    fontWeight: 600, color: '#FFF', background: typeBadgeColors[item.type] || '#64748B',
                    whiteSpace: 'nowrap',
                  }}>{item.type}</span>
                  <span style={{ flex: 1, fontSize: '13px', fontWeight: 500, minWidth: 0 }}>{item.title}</span>
                  <span style={{
                    padding: '2px 10px', borderRadius: '12px', fontSize: '11px',
                    color: statusColors[item.status] || '#64748B', background: `${statusColors[item.status] || '#64748B'}14`,
                    fontWeight: 500, whiteSpace: 'nowrap',
                  }}>{item.status}</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {['开始', '显示结果', '结束', '退出'].map((label) => (
                      <button key={label} onClick={() => handleAgendaAction(item.id, label)}
                        style={{
                          padding: '3px 10px', fontSize: '11px', border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)', background: '#FFF', cursor: 'pointer',
                          color: 'var(--color-secondary)', transition: 'all var(--transition-fast)',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--color-accent)'; e.currentTarget.style.color = 'var(--color-accent)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.color = 'var(--color-secondary)'; }}
                      >{label}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar: Communication Log */}
        <div style={cardStyle}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '14px' }}>终端通信日志</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '600px', overflow: 'auto' }}>
            {logs.length === 0 && (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--color-secondary)', fontSize: '12px' }}>暂无通信日志</div>
            )}
            {logs.map((log, idx) => (
              <div key={log.id || idx} style={{
                padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                background: 'var(--color-background)', fontSize: '12px',
                borderLeft: '3px solid var(--color-accent)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{
                    padding: '1px 6px', borderRadius: '4px', fontSize: '10px',
                    background: log.category === '系统' ? 'rgba(3,105,161,0.1)' : 'rgba(124,58,237,0.1)',
                    color: log.category === '系统' ? '#0369A1' : '#7C3AED',
                    fontWeight: 600,
                  }}>{log.category}</span>
                  <span style={{ color: '#94A3B8', fontSize: '10px' }}>{log.time ? log.time.split(' ')[1] || log.time : ''}</span>
                </div>
                <div style={{ color: 'var(--color-secondary)', lineHeight: 1.5 }}>{log.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* ========== 投票结果弹窗 ========== */}
      {showVoteResultModal && voteResultData && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }} onClick={() => setShowVoteResultModal(false)}>
          <div style={{
            background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
            padding: '28px', width: '90%', maxWidth: '500px',
            maxHeight: '80vh', overflow: 'auto',
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600 }}>投票结果</h3>
              <button onClick={() => setShowVoteResultModal(false)} style={{
                background: 'none', border: 'none', fontSize: '22px',
                cursor: 'pointer', color: 'var(--color-secondary)',
              }}>×</button>
            </div>

            <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>
              {voteResultData.agenda_title}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--color-secondary)', marginBottom: '16px' }}>
              总参与人数: {voteResultData.total_participants || 0}
            </div>

            {loadingResult ? (
              <div style={{ textAlign: 'center', padding: '20px', color: 'var(--color-secondary)' }}>加载中...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {voteResultData.results?.map((item: any, idx: number) => {
                  const total = voteResultData.total_participants || 1;
                  const percent = total > 0 ? Math.round((item.count / total) * 100) : 0;
                  return (
                    <div key={idx}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                        <span>{item.option}</span>
                        <span style={{ color: 'var(--color-secondary)' }}>{item.count} 票 ({percent}%)</span>
                      </div>
                      <div style={{
                        width: '100%', height: '8px',
                        background: 'var(--color-muted)', borderRadius: '4px',
                        overflow: 'hidden', marginTop: '2px',
                      }}>
                        <div style={{
                          width: `${percent}%`, height: '100%',
                          background: 'linear-gradient(90deg, #3B82F6, #22C55E)',
                          borderRadius: '4px', transition: 'width 0.5s ease',
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <ActionButton variant="secondary" onClick={() => setShowVoteResultModal(false)}>关闭</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProcessControl;