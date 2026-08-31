import React, { useState, useEffect, useRef } from 'react';
import { appAPI } from '../../services/api';
import { useNavigate, useLocation } from 'react-router-dom'; // 确保有 useLocation

// ========== 会议卡片组件（支持议程显示） ==========
const MeetingCard: React.FC<{
  meeting: any;
  agendas: any[];
  expandedAgendaId: number | null;
  onToggleAgenda: (agendaId: number) => void;
  onEnter: () => void;
  onOpenFile: (fileId: number) => void;
}> = ({ meeting, agendas, expandedAgendaId, onToggleAgenda, onEnter, onOpenFile }) => {
  const isOngoing = meeting.status === '进行中';

  return (
    <div style={{
      background: '#FFFFFF',
      borderRadius: '16px',
      boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
      overflow: 'hidden',
      marginBottom: '20px',
      transition: 'transform 0.2s',
    }}>
      <div style={{ padding: '18px 20px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <div style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A' }}>
            {meeting.name}
          </div>
          <div style={{
            fontSize: '12px',
            padding: '2px 12px',
            borderRadius: '12px',
            background: isOngoing ? '#22C55E' : '#94A3B8',
            color: '#FFF',
            fontWeight: 500,
          }}>
            {meeting.status || '未知'}
          </div>
        </div>
        <div style={{ fontSize: '14px', color: '#64748B', marginBottom: '12px' }}>
          {meeting.date} {meeting.time} · {meeting.location || '待定'}
        </div>
        <button
          onClick={isOngoing ? onEnter : undefined}
          disabled={!isOngoing}
          style={{
            width: '100%',
            padding: '10px 0',
            background: isOngoing ? 'var(--color-primary, #2563EB)' : '#CBD5E1',
            color: isOngoing ? '#FFFFFF' : '#94A3B8',
            border: 'none',
            borderRadius: '10px',
            fontSize: '15px',
            fontWeight: 600,
            cursor: isOngoing ? 'pointer' : 'not-allowed',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => {
            if (isOngoing) e.currentTarget.style.background = '#1D4ED8';
          }}
          onMouseLeave={(e) => {
            if (isOngoing) e.currentTarget.style.background = 'var(--color-primary, #2563EB)';
          }}
        >
          {isOngoing ? '进入会议' : '不可进入'}
        </button>
      </div>

      {/* 议程区域 */}
      {agendas && agendas.length > 0 && (
        <div style={{
          borderTop: '1px solid #E2E8F0',
          padding: '12px 20px 16px',
          background: '#F8FAFC',
        }}>
          <div style={{
            fontSize: '14px',
            fontWeight: 600,
            color: '#0F172A',
            marginBottom: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/>
              <line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
            议程安排
          </div>
          {agendas.map((agenda: any) => {
            const isExpanded = expandedAgendaId === agenda.id;
            const agendaFiles = agenda.files || [];
            return (
              <div key={agenda.id} style={{
                borderBottom: '1px solid #E2E8F0',
                padding: '6px 0',
              }}>
                <div
                  onClick={() => onToggleAgenda(agenda.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    padding: '4px 0',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                    <span style={{
                      fontSize: '12px',
                      color: '#64748B',
                      fontWeight: 500,
                      minWidth: '40px',
                    }}>
                      {agenda.time || ''}
                    </span>
                    <span style={{
                      fontSize: '12px',
                      color: 'var(--color-accent)',
                      background: 'rgba(3, 105, 161, 0.08)',
                      padding: '1px 8px',
                      borderRadius: '4px',
                    }}>
                      {agenda.type || '议程'}
                    </span>
                    <span style={{ fontSize: '13px', color: '#0F172A', flex: 1 }}>
                      {agenda.title}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {agendaFiles.length > 0 && (
                      <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                        {agendaFiles.length} 个文件
                      </span>
                    )}
                    <svg
                      width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="1.5"
                      style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>
                </div>
                {isExpanded && (
                  <div style={{ padding: '8px 0 4px 40px' }}>
                    {agendaFiles.length === 0 ? (
                      <div style={{ fontSize: '12px', color: '#94A3B8' }}>暂无关联文件</div>
                    ) : (
                      agendaFiles.map((file: any) => (
                        <button
                          key={file.id}
                          onClick={() => onOpenFile(file.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            width: '100%',
                            padding: '6px 12px',
                            background: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: '6px',
                            marginBottom: '4px',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.2s',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = 'var(--color-accent)';
                            e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = '#E2E8F0';
                            e.currentTarget.style.boxShadow = 'none';
                          }}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                            <polyline points="14 2 14 8 20 8"/>
                            <line x1="16" y1="13" x2="8" y2="13"/>
                            <line x1="16" y1="17" x2="8" y2="17"/>
                          </svg>
                          <span style={{ fontSize: '13px', fontWeight: 500, color: '#0F172A' }}>
                            {file.name || file.original_name}
                          </span>
                          {file.size && (
                            <span style={{ fontSize: '11px', color: '#94A3B8', marginLeft: 'auto' }}>
                              {file.size > 1024 * 1024 ? (file.size / (1024 * 1024)).toFixed(1) + 'MB' : (file.size / 1024).toFixed(1) + 'KB'}
                            </span>
                          )}
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="1.5">
                            <polyline points="9 18 15 12 9 6"/>
                          </svg>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const AppHome: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [homeData, setHomeData] = useState<any>(null);
  const [signStatus, setSignStatus] = useState<'未签到' | '已签到'>('未签到');
  const [signTime, setSignTime] = useState<string>('');
  const [signInLoading, setSignInLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [projectionMode, setProjectionMode] = useState<string>('default');
  const [showServicePage, setShowServicePage] = useState<boolean>(false);
  const [showCallServicePage, setShowCallServicePage] = useState<boolean>(false);
  const [showFileDownloadPage, setShowFileDownloadPage] = useState<boolean>(false);

  const [userName, setUserName] = useState<string>('');
  const [hasActiveAgenda, setHasActiveAgenda] = useState<boolean>(false);
  const prevAgendaStatusRef = useRef<boolean>(false);
  const [expandedAgendaMap, setExpandedAgendaMap] = useState<Record<number, number | null>>({});

  // ========== 会议详情视图状态 ==========
  const [showMeetingDetail, setShowMeetingDetail] = useState<boolean>(false);
  const [showNoticeModal, setShowNoticeModal] = useState<boolean>(false);

  // ========== 会议详情页的议程展开ID（提升到组件顶层） ==========
  const [detailExpandedId, setDetailExpandedId] = useState<number | null>(null);

  const location = useLocation();

// 当从文件阅读器返回时，自动显示会议详情
useEffect(() => {
  if (location.state && (location.state as any).returnToMeeting) {
    // 清除状态，避免刷新后再次触发
    navigate('/app/home', { replace: true, state: {} });
    // 进入会议详情视图
    setShowMeetingDetail(true);
    // 默认展开第一个议程
    if (homeData?.agendas?.length > 0) {
      setDetailExpandedId(homeData.agendas[0].id);
    } else {
      setDetailExpandedId(null);
    }
  }
}, [location.state, homeData, navigate]);

  // ========== 实时时钟 ==========
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // ========== 投票相关状态 ==========
  const [voteData, setVoteData] = useState<any>(null);
  const [voteResult, setVoteResult] = useState<any>(null);
  const [selectedChoices, setSelectedChoices] = useState<string[]>([]);
  const [voteSubmitted, setVoteSubmitted] = useState<boolean>(false);
  const [voting, setVoting] = useState<boolean>(false);
  const [loadingVote, setLoadingVote] = useState<boolean>(false);
  const currentAgendaRef = useRef<any>(null);

  const [selections, setSelections] = useState<Record<string, string>>({});
  const [excellentCount, setExcellentCount] = useState(0);

  // ========== 投票相关函数 ==========
  const loadVoteConfig = async (agendaId: number) => {
    setLoadingVote(true);
    try {
      const response = await fetch(
        `http://192.168.0.60:18080/app/agendas/${agendaId}/vote-config`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      const result = await response.json();
      if (result.code === 0) {
        setVoteData(result.data);
        if (result.data.has_voted) {
          loadVoteResult(agendaId);
        }
      }
    } catch (e) {
      console.error('加载投票配置失败:', e);
    } finally {
      setLoadingVote(false);
    }
  };

  const loadVoteResult = async (agendaId: number) => {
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
        setVoteResult(result.data);
        if (result.data.has_voted) {
          setVoteSubmitted(true);
        }
      }
    } catch (e) {
      console.error('加载投票结果失败:', e);
    }
  };

  const handleChoiceToggle = (option: string) => {
    const maxChoices = voteData?.vote_config?.max_choices || 1;
    if (selectedChoices.includes(option)) {
      setSelectedChoices(selectedChoices.filter(c => c !== option));
    } else {
      if (selectedChoices.length >= maxChoices) {
        alert(`最多只能选择 ${maxChoices} 项`);
        return;
      }
      setSelectedChoices([...selectedChoices, option]);
    }
  };

  const handleVoteSubmit = async () => {
    if (selectedChoices.length === 0) {
      alert('请至少选择一个选项');
      return;
    }
    setVoting(true);
    try {
      const response = await fetch(
        `http://192.168.0.60:18080/app/vote/submit`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            agenda_id: currentAgendaRef.current?.id,
            choices: selectedChoices,
          }),
        }
      );
      const result = await response.json();
      if (result.code === 0) {
        setVoteSubmitted(true);
        await loadVoteResult(currentAgendaRef.current?.id);
        loadHomeData();
      } else {
        alert(result.message || '投票失败');
      }
    } catch (e) {
      console.error('投票提交失败:', e);
      alert('投票失败，请重试');
    } finally {
      setVoting(false);
    }
  };

  useEffect(() => {
    const currentAgenda = homeData?.agendas?.find((item: any) => item.status === '进行中');
    if (currentAgenda) {
      const voteTypes = ['逐项表决', '批量表决', '部门分组测评', '评审评分', '差额评选'];
      if (voteTypes.includes(currentAgenda.type)) {
        if (currentAgendaRef.current?.id !== currentAgenda.id) {
          currentAgendaRef.current = currentAgenda;
          setVoteData(null);
          setVoteResult(null);
          setSelectedChoices([]);
          setVoteSubmitted(false);
          setSelections({});
          setExcellentCount(0);
          loadVoteConfig(currentAgenda.id);
        }
      } else {
        currentAgendaRef.current = null;
        setVoteData(null);
        setVoteResult(null);
        setSelectedChoices([]);
        setVoteSubmitted(false);
        setSelections({});
        setExcellentCount(0);
      }
    } else {
      currentAgendaRef.current = null;
      setVoteData(null);
      setVoteResult(null);
      setSelectedChoices([]);
      setVoteSubmitted(false);
      setSelections({});
      setExcellentCount(0);
    }
  }, [homeData?.agendas]);

  // 读取用户姓名
  useEffect(() => {
    try {
      const userInfoStr = localStorage.getItem('userInfo');
      if (userInfoStr) {
        const userInfo = JSON.parse(userInfoStr);
        setUserName(userInfo.name || '参会人员');
      }
    } catch (e) {
      console.error('读取用户信息失败:', e);
      setUserName('参会人员');
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, []);

  const loadHomeData = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const data = await appAPI.getHome();
      setHomeData(data);
      if (data.signin_status === '已签到') {
        setSignStatus('已签到');
        setSignTime(data.signin_time || '');
      }
    } catch (err: any) {
      console.error('加载首页数据失败:', err);
      setErrorMessage('加载数据失败，请刷新重试');
    } finally {
      setLoading(false);
    }
  };

  // 轮询投影模式和议程状态
  useEffect(() => {
    const meetingId = homeData?.current_meeting?.id;
    if (!meetingId) return;

    const fetchProjectionMode = async () => {
      try {
        const response = await fetch(
          `http://192.168.0.60:18080/app/process/projection-mode?meeting_id=${meetingId}`,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
            },
          }
        );
        const result = await response.json();
        if (result.code === 0 && result.data?.mode) {
          setProjectionMode(result.data.mode);
        } else {
          setProjectionMode('default');
        }
      } catch (e) {
        console.error('获取投影模式失败:', e);
        setProjectionMode('default');
      }
    };

    const fetchAgendaStatus = async () => {
      try {
        const response = await fetch(
          `http://192.168.0.60:18080/app/process/agenda-mode?meeting_id=${meetingId}`,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
            },
          }
        );
        const result = await response.json();
        const newStatus = result.code === 0 && result.data?.mode === 'agenda';
        
        if (newStatus !== prevAgendaStatusRef.current) {
          prevAgendaStatusRef.current = newStatus;
          setHasActiveAgenda(newStatus);
          if (newStatus) {
            const hasCurrentAgenda = homeData?.agendas?.some((item: any) => item.status === '进行中');
            if (!hasCurrentAgenda) {
              loadHomeData();
            }
          }
        }
      } catch (e) {
        console.error('获取议程状态失败:', e);
      }
    };

    fetchProjectionMode();
    fetchAgendaStatus();
    const interval = setInterval(() => {
      fetchProjectionMode();
      fetchAgendaStatus();
    }, 1000);
    return () => clearInterval(interval);
  }, [homeData?.current_meeting?.id]);

  const handleSignIn = async () => {
    if (signInLoading) return;
    
    const meetingId = homeData?.current_meeting?.id;
    if (!meetingId) {
      setErrorMessage('当前没有可签到的会议');
      return;
    }

    setSignInLoading(true);
    setErrorMessage(null);
    
    try {
      await appAPI.signIn(meetingId);
      setSignStatus('已签到');
      const now = new Date();
      const timeStr = now.getHours().toString().padStart(2, '0') + ':' + 
                      now.getMinutes().toString().padStart(2, '0') + ':' + 
                      now.getSeconds().toString().padStart(2, '0');
      setSignTime(timeStr);
      await loadHomeData();
    } catch (err: any) {
      console.error('签到失败:', err);
      setErrorMessage(err.message || '签到失败，请稍后重试');
    } finally {
      setSignInLoading(false);
    }
  };

  // ========== 进入会议处理 ==========
  const handleEnterMeeting = () => {
    setShowNoticeModal(true);
  };

  const confirmEnterMeeting = () => {
    setShowNoticeModal(false);
    setShowMeetingDetail(true);
    // 默认展开第一个议程
    if (homeData?.agendas?.length > 0) {
      setDetailExpandedId(homeData.agendas[0].id);
    } else {
      setDetailExpandedId(null);
    }
  };

  // ========== 获取会议背景图 ==========
  const getMeetingBackground = () => {
    const bg = homeData?.current_meeting?.background_image;
    if (bg) {
      return `/uploads/${bg}`;
    }
    return '';
  };

  const shouldShowProjection = 
    (projectionMode !== 'default' && projectionMode !== '' && !(projectionMode === 'signin' && signStatus === '已签到')) ||
    hasActiveAgenda;

  // ============================================================
  // ========== 通用头部导航栏 ==========
  // ============================================================
  const renderHeader = (active: 'home' | 'agenda' | 'service' | 'settings') => {
    const meeting = homeData?.current_meeting || {};
    return (
      <div style={{
        background: '#FFFFFF',
        borderBottom: '1px solid #E2E8F0',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap' }}>
          <div style={{ fontSize: 'clamp(18px, 2vw, 24px)', fontWeight: 700, color: '#0F172A' }}>
            {meeting.name || '会议'}
          </div>
          <div style={{ display: 'flex', gap: '20px', fontSize: '15px', fontWeight: 500, marginLeft: '300px' }}>
            <span
              style={{ cursor: 'pointer', color: active === 'home' ? '#2563EB' : '#64748B', fontWeight: active === 'home' ? 600 : 500 }}
              onClick={() => {
                setShowMeetingDetail(false);
                setShowServicePage(false);
                setShowCallServicePage(false);
                setShowFileDownloadPage(false); // 新增
              }}
            >
              首页
            </span>
            <span
              style={{ cursor: 'pointer', color: active === 'agenda' ? '#2563EB' : '#64748B', fontWeight: active === 'agenda' ? 600 : 500 }}
              onClick={() => {
                setShowMeetingDetail(true);
                setShowServicePage(false);
                setShowCallServicePage(false);
                setShowFileDownloadPage(false); // 新增
                if (homeData?.agendas?.length > 0) {
                  setDetailExpandedId(homeData.agendas[0].id);
                } else {
                  setDetailExpandedId(null);
                }
              }}
            >
              会议议程
            </span>
            <span
              style={{ cursor: 'pointer', color: active === 'service' ? '#2563EB' : '#64748B', fontWeight: active === 'service' ? 600 : 500 }}
              onClick={() => {
                setShowServicePage(true);
                setShowMeetingDetail(false);
                setShowCallServicePage(false);
                setShowFileDownloadPage(false); // 新增
              }}
            >
              会议服务
            </span>
            <span style={{ cursor: 'pointer', color: '#64748B' }}>
              系统设置
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '15px', color: '#0F172A' }}>{userName}</span>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: '#E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            border: '2px solid transparent',
            transition: 'border-color 0.2s',
          }}
          onMouseEnter={(e) => e.currentTarget.style.borderColor = '#2563EB'}
          onMouseLeave={(e) => e.currentTarget.style.borderColor = 'transparent'}
          onClick={() => alert('个人信息页面待开发')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // 会议详情界面（用户点击“进入会议”后显示）
  // ============================================================
  const renderMeetingDetail = () => {
    const meeting = homeData?.current_meeting || {};
    const agendas = homeData?.agendas || [];

    const toggleAgenda = (id: number) => {
      setDetailExpandedId(prev => (prev === id ? null : id));
    };

    const openFile = (fileId: number) => {
      navigate('/app/reader/' + fileId);
    };

    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        background: '#F8FAFC',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
      }}>
        {renderHeader('agenda')}
        <div style={{
          display: 'flex',
          flex: 1,
          padding: '24px',
          gap: '24px',
          overflow: 'hidden',
          flexWrap: 'wrap',
        }}>
          {/* 左侧：会议基本信息 */}
          <div style={{
            width: '280px',
            minWidth: '240px',
            background: '#FFFFFF',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            overflowY: 'auto',
            flexShrink: 0,
          }}>
            <div style={{ fontSize: '18px', fontWeight: 600, color: '#0F172A', marginBottom: '16px' }}>
              会议基本信息
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div><span style={{ color: '#64748B' }}>会议名称</span><br/><span style={{ fontWeight: 500 }}>{meeting.name || '-'}</span></div>
              <div><span style={{ color: '#64748B' }}>日期</span><br/><span style={{ fontWeight: 500 }}>{meeting.date || '-'}</span></div>
              <div><span style={{ color: '#64748B' }}>时间</span><br/><span style={{ fontWeight: 500 }}>{meeting.time || '-'}</span></div>
              <div><span style={{ color: '#64748B' }}>地点</span><br/><span style={{ fontWeight: 500 }}>{meeting.location || '-'}</span></div>
              <div><span style={{ color: '#64748B' }}>状态</span><br/>
                <span style={{
                  fontWeight: 500,
                  color: meeting.status === '进行中' ? '#22C55E' : meeting.status === '未开始' ? '#D97706' : '#64748B'
                }}>
                  {meeting.status || '-'}
                </span>
              </div>
            </div>
          </div>

          {/* 右侧：议程列表 */}
          <div style={{
            flex: 1,
            background: '#FFFFFF',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            overflowY: 'auto',
            minWidth: '280px',
          }}>
            <div style={{ fontSize: '18px', fontWeight: 600, color: '#0F172A', marginBottom: '16px' }}>
              会议议程
            </div>
            {agendas.length === 0 ? (
              <div style={{ color: '#94A3B8', textAlign: 'center', padding: '30px 0' }}>暂无议程</div>
            ) : (
              agendas.map((agenda: any) => {
                const isExpanded = detailExpandedId === agenda.id;
                const agendaFiles = agenda.files || [];
                return (
                  <div key={agenda.id} style={{
                    borderBottom: '1px solid #E2E8F0',
                    padding: '8px 0',
                  }}>
                    <div
                      onClick={() => toggleAgenda(agenda.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        padding: '4px 0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                        <span style={{
                          fontSize: '13px',
                          color: '#64748B',
                          fontWeight: 500,
                          minWidth: '40px',
                        }}>
                          {agenda.time || ''}
                        </span>
                        <span style={{
                          fontSize: '12px',
                          color: '#2563EB',
                          background: 'rgba(37, 99, 235, 0.08)',
                          padding: '1px 8px',
                          borderRadius: '4px',
                        }}>
                          {agenda.type || '议程'}
                        </span>
                        <span style={{ fontSize: '15px', fontWeight: 500, color: '#0F172A', flex: 1 }}>
                          {agenda.title}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {agendaFiles.length > 0 && (
                          <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                            {agendaFiles.length} 个文件
                          </span>
                        )}
                        <svg
                          width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="1.5"
                          style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </div>
                    </div>
                    {isExpanded && (
                      <div style={{ padding: '8px 0 4px 40px' }}>
                        {agendaFiles.length === 0 ? (
                          <div style={{ fontSize: '13px', color: '#94A3B8' }}>暂无关联文件</div>
                        ) : (
                          agendaFiles.map((file: any) => (
                            <button
                              key={file.id}
                              onClick={() => openFile(file.id)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                width: '100%',
                                padding: '8px 12px',
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: '6px',
                                marginBottom: '6px',
                                cursor: 'pointer',
                                textAlign: 'left',
                                transition: 'all 0.2s',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.borderColor = '#2563EB';
                                e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.05)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.borderColor = '#E2E8F0';
                                e.currentTarget.style.boxShadow = 'none';
                              }}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5">
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                <polyline points="14 2 14 8 20 8"/>
                                <line x1="16" y1="13" x2="8" y2="13"/>
                                <line x1="16" y1="17" x2="8" y2="17"/>
                              </svg>
                              <span style={{ fontSize: '14px', fontWeight: 500, color: '#0F172A' }}>
                                {file.name || file.original_name}
                              </span>
                              {file.size && (
                                <span style={{ fontSize: '12px', color: '#94A3B8', marginLeft: 'auto' }}>
                                  {file.size > 1024 * 1024 ? (file.size / (1024 * 1024)).toFixed(1) + 'MB' : (file.size / 1024).toFixed(1) + 'KB'}
                                </span>
                              )}
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="1.5">
                                <polyline points="9 18 15 12 9 6"/>
                              </svg>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // 会议服务页面
  // ============================================================
  const renderServicePage = () => {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        background: '#F8FAFC',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
      }}>
        {renderHeader('service')}
        <div style={{
          display: 'flex',
          flex: 1,
          padding: '40px',
          gap: '40px',
          justifyContent: 'center',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}>
          {/* 文件下载卡片 */}
          <div
            onClick={() => {
             setShowFileDownloadPage(true);
             setShowServicePage(false);
            }}
            style={{
              width: '280px',
              height: '200px',
              background: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)';
            }}
          >
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="12" y1="18" x2="12" y2="12"/>
              <line x1="9" y1="15" x2="12" y2="18" x3="15" y3="15"/>
            </svg>
            <div style={{ marginTop: '16px', fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>
              文件下载
            </div>
            <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>
              下载会议相关文件
            </div>
          </div>

          {/* 呼叫服务卡片 */}
          <div
            onClick={() => {
              setShowCallServicePage(true);
              setShowServicePage(false);
            }}
            style={{
              width: '280px',
              height: '200px',
              background: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)';
            }}
          >
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
            <div style={{ marginTop: '16px', fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>
              呼叫服务
            </div>
            <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>
              呼叫工作人员协助
            </div>
          </div>
        </div>
      </div>
    );
  };


  // ============================================================
// 文件下载页面
// ============================================================
const renderFileDownloadPage = () => {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: '#F8FAFC',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
    }}>
      {renderHeader('service')}
      <div style={{
        display: 'flex',
        flex: 1,
        padding: '40px',
        gap: '40px',
        justifyContent: 'center',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
      }}>
        {/* 原文件下载卡片 */}
        <div
          onClick={() => alert('原文件下载功能待开发')}
          style={{
            width: '280px',
            height: '200px',
            background: '#FFFFFF',
            borderRadius: '16px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'transform 0.2s, box-shadow 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.02)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.12)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)';
          }}
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="12" y2="18" x3="15" y3="15"/>
          </svg>
          <div style={{ marginTop: '16px', fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>
            原文件下载
          </div>
          <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>
            下载会议原始文件
          </div>
        </div>

        {/* 批注文件下载卡片 */}
        <div
          onClick={() => alert('批注文件下载功能待开发')}
          style={{
            width: '280px',
            height: '200px',
            background: '#FFFFFF',
            borderRadius: '16px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'transform 0.2s, box-shadow 0.2s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.02)';
            e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.12)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)';
          }}
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="12" y1="18" x2="12" y2="12"/>
            <line x1="9" y1="15" x2="12" y2="18" x3="15" y3="15"/>
            <circle cx="12" cy="12" r="3" stroke="#2563EB" fill="none"/>
          </svg>
          <div style={{ marginTop: '16px', fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>
            批注文件下载
          </div>
          <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>
            下载包含批注的文件
          </div>
        </div>
      </div>
    </div>
  );
};

  // ============================================================
  // 呼叫服务页面
  // ============================================================
  const renderCallServicePage = () => {
    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        background: '#F8FAFC',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
      }}>
        {renderHeader('service')}
        <div style={{
          display: 'flex',
          flex: 1,
          padding: '40px',
          gap: '40px',
          justifyContent: 'center',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
        }}>
          {/* 茶水卡片 */}
          <div
            onClick={() => alert('茶水服务请求已发送')}
            style={{
              width: '280px',
              height: '200px',
              background: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)';
            }}
          >
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L12 7"/>
              <path d="M7 7L17 7"/>
              <rect x="5" y="7" width="14" height="13" rx="2"/>
              <path d="M9 13L9 15"/>
              <path d="M15 13L15 15"/>
              <path d="M9 17L9 18"/>
              <path d="M15 17L15 18"/>
            </svg>
            <div style={{ marginTop: '16px', fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>
              茶水
            </div>
            <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>
              呼叫茶水服务
            </div>
          </div>

          {/* 终端故障卡片 */}
          <div
            onClick={() => alert('终端故障报修已提交')}
            style={{
              width: '280px',
              height: '200px',
              background: '#FFFFFF',
              borderRadius: '16px',
              boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'transform 0.2s, box-shadow 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.02)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)';
            }}
          >
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
              <line x1="8" y1="21" x2="16" y2="21"/>
              <line x1="12" y1="17" x2="12" y2="21"/>
              <path d="M9 7L9 9"/>
              <path d="M15 7L15 9"/>
              <circle cx="12" cy="11" r="1"/>
            </svg>
            <div style={{ marginTop: '16px', fontSize: '18px', fontWeight: 600, color: '#0F172A' }}>
              终端故障
            </div>
            <div style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>
              报修终端故障
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================================================
  // ========== 以下为原有的强制投影模式渲染函数 ==========
  // ============================================================
  const renderAgendaContent = () => {
    if (hasActiveAgenda) {
      const currentAgenda = homeData?.agendas?.find((item: any) => item.status === '进行中');
      const voteTypes = ['逐项表决', '批量表决', '部门分组测评', '评审评分', '差额评选'];
      const isVoteType = currentAgenda && voteTypes.includes(currentAgenda.type);

      if (isVoteType && currentAgenda) {
        if (currentAgenda.type === '部门分组测评') {
          return renderTableVote(currentAgenda, voteData, voteResult, voteSubmitted);
        }
        // 其他投票类型
        const getVoteTypeLabel = (type: string) => {
          const map: Record<string, string> = {
            '逐项表决': '表决',
            '批量表决': '批量表决',
            '部门分组测评': '测评',
            '评审评分': '评分',
            '差额评选': '差额评选'
          };
          return map[type] || '投票';
        };

        const getOptionColor = (index: number) => {
          const colors = ['#3B82F6', '#22C55E', '#D97706', '#DC2626', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];
          return colors[index % colors.length];
        };

        return (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            zIndex: 9999,
            padding: '40px',
            overflow: 'auto',
          }}>
            <div style={{
              fontSize: 'clamp(14px, 1.5vw, 20px)',
              color: 'rgba(255,255,255,0.4)',
              marginBottom: '10px',
              letterSpacing: '3px',
              fontWeight: 500,
            }}>
              {getVoteTypeLabel(currentAgenda.type)}
            </div>
            <div style={{
              fontSize: 'clamp(28px, 4vw, 52px)',
              fontWeight: 700,
              marginBottom: '8px',
              letterSpacing: '2px',
              textAlign: 'center',
              background: 'linear-gradient(135deg, #60A5FA, #3B82F6)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              maxWidth: '90%',
              wordBreak: 'break-word',
            }}>
              {currentAgenda.title}
            </div>
            <div style={{
              padding: '4px 20px',
              borderRadius: '20px',
              fontSize: 'clamp(12px, 1.2vw, 16px)',
              fontWeight: 500,
              background: 'rgba(59, 130, 246, 0.15)',
              color: 'rgba(255,255,255,0.6)',
              letterSpacing: '1px',
              marginBottom: '30px',
            }}>
              {currentAgenda.type}
            </div>
            {loadingVote ? (
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 'clamp(16px, 1.5vw, 20px)' }}>
                加载投票配置...
              </div>
            ) : voteData ? (
              <>
                {voteSubmitted && voteResult ? (
                  <div style={{ width: '100%', maxWidth: '500px' }}>
                    <div style={{
                      fontSize: 'clamp(14px, 1.5vw, 20px)',
                      textAlign: 'center',
                      color: '#22C55E',
                      marginBottom: '20px',
                    }}>
                      ✅ 已投票
                    </div>
                    {voteResult.results?.map((item: any, idx: number) => {
                      const total = voteResult.total_participants || 1;
                      const percent = total > 0 ? Math.round((item.count / total) * 100) : 0;
                      return (
                        <div key={idx} style={{ marginBottom: '12px' }}>
                          <div style={{
                            display: 'flex', justifyContent: 'space-between',
                            fontSize: 'clamp(14px, 1.3vw, 18px)',
                            marginBottom: '4px',
                          }}>
                            <span>{item.option}</span>
                            <span style={{ color: 'rgba(255,255,255,0.6)' }}>
                              {item.count} 票 ({percent}%)
                            </span>
                          </div>
                          <div style={{
                            width: '100%', height: '8px',
                            background: 'rgba(255,255,255,0.1)',
                            borderRadius: '4px',
                            overflow: 'hidden',
                          }}>
                            <div style={{
                              width: `${percent}%`, height: '100%',
                              background: 'linear-gradient(90deg, #3B82F6, #22C55E)',
                              borderRadius: '4px',
                              transition: 'width 0.6s ease',
                            }} />
                          </div>
                        </div>
                      );
                    })}
                    <div style={{
                      textAlign: 'center',
                      fontSize: 'clamp(12px, 1vw, 14px)',
                      color: 'rgba(255,255,255,0.3)',
                      marginTop: '16px',
                    }}>
                      共 {voteResult.total_participants || 0} 人参与投票
                    </div>
                  </div>
                ) : (
                  <>
                    {voteData.vote_config?.options?.length > 0 ? (
                      <div style={{
                        width: '100%',
                        maxWidth: '500px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}>
                        {voteData.vote_config.options.map((option: string, idx: number) => {
                          const isSelected = selectedChoices.includes(option);
                          const color = getOptionColor(idx);
                          return (
                            <button
                              key={idx}
                              onClick={() => handleChoiceToggle(option)}
                              style={{
                                padding: '14px 20px',
                                borderRadius: '12px',
                                border: isSelected ? `2px solid ${color}` : '1px solid rgba(255,255,255,0.15)',
                                background: isSelected ? `${color}25` : 'rgba(255,255,255,0.05)',
                                color: '#FFFFFF',
                                fontSize: 'clamp(16px, 1.5vw, 20px)',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                width: '100%',
                              }}
                              onMouseEnter={(e) => {
                                if (!isSelected) {
                                  e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!isSelected) {
                                  e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                                }
                              }}
                            >
                              <span>{option}</span>
                              {isSelected && (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12"/>
                                </svg>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 'clamp(16px, 1.5vw, 20px)' }}>
                        暂无投票选项
                      </div>
                    )}
                    <div style={{ marginTop: '24px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <button
                        onClick={handleVoteSubmit}
                        disabled={voting || selectedChoices.length === 0}
                        style={{
                          padding: '12px 40px',
                          borderRadius: '12px',
                          background: selectedChoices.length > 0 && !voting ? 'linear-gradient(135deg, #3B82F6, #2563EB)' : 'rgba(255,255,255,0.1)',
                          color: selectedChoices.length > 0 && !voting ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
                          border: 'none',
                          fontSize: 'clamp(16px, 1.5vw, 20px)',
                          fontWeight: 600,
                          cursor: selectedChoices.length > 0 && !voting ? 'pointer' : 'default',
                          transition: 'all 0.2s',
                        }}
                      >
                        {voting ? '提交中...' : '提交投票'}
                      </button>
                      {voteData.vote_config?.max_choices > 1 && (
                        <span style={{
                          fontSize: 'clamp(12px, 1vw, 14px)',
                          color: 'rgba(255,255,255,0.3)',
                        }}>
                          最多选 {voteData.vote_config.max_choices} 项
                        </span>
                      )}
                    </div>
                  </>
                )}
              </>
            ) : (
              <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 'clamp(16px, 1.5vw, 20px)' }}>
                暂无投票配置
              </div>
            )}
            <div style={{
              marginTop: '30px',
              fontSize: 'clamp(12px, 1.2vw, 16px)',
              color: 'rgba(255,255,255,0.2)',
              letterSpacing: '1px',
            }}>
              {currentAgenda.status === '进行中' ? '议程进行中' : '请等待议程开始'}
            </div>
            <div style={{
              position: 'fixed',
              bottom: '20px',
              right: '30px',
              fontSize: '12px',
              color: 'rgba(255,255,255,0.12)',
              letterSpacing: '0.5px',
            }}>
              📡 投票界面
            </div>
          </div>
        );
      }

      // 非投票议程（全屏样式，用于强制投影模式）
      const agendaFiles = currentAgenda?.files || [];
      return (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          width: '100vw',
          height: '100vh',
          background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#FFFFFF',
          zIndex: 9999,
          padding: '40px',
          overflow: 'auto',
        }}>
          <div style={{
            fontSize: 'clamp(16px, 2vw, 28px)',
            color: 'rgba(255,255,255,0.4)',
            marginBottom: '20px',
            letterSpacing: '4px',
            fontWeight: 500,
          }}>当前议程</div>
          {currentAgenda && (
            <div style={{
              fontSize: 'clamp(48px, 8vw, 100px)',
              fontWeight: 700,
              color: 'rgba(255,255,255,0.08)',
              marginBottom: '10px',
              fontFamily: 'var(--font-display)',
            }}>
              {homeData?.agendas?.findIndex((item: any) => item.id === currentAgenda.id) + 1 || ''}
            </div>
          )}
          <div style={{
            fontSize: 'clamp(36px, 6vw, 72px)',
            fontWeight: 700,
            marginBottom: '16px',
            letterSpacing: '4px',
            textAlign: 'center',
            background: 'linear-gradient(135deg, #60A5FA, #3B82F6)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            maxWidth: '90%',
            wordBreak: 'break-word',
          }}>
            {currentAgenda ? currentAgenda.title : '暂无议程进行中'}
          </div>
          {currentAgenda && (
            <div style={{
              padding: '6px 24px',
              borderRadius: '20px',
              fontSize: 'clamp(14px, 1.5vw, 20px)',
              fontWeight: 500,
              background: 'rgba(59, 130, 246, 0.15)',
              color: 'rgba(255,255,255,0.6)',
              letterSpacing: '2px',
              marginBottom: '24px',
            }}>
              {currentAgenda.type || '议程议题'}
            </div>
          )}
          {agendaFiles.length > 0 ? (
            <div style={{
              width: '100%',
              maxWidth: '700px',
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              padding: '0 10px',
            }}>
              {agendaFiles.map((file: any) => (
                <button
                  key={file.id}
                  onClick={() => navigate('/app/reader/' + file.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '12px 20px',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#FFFFFF',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    textAlign: 'left',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.12)';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(255,255,255,0.06)';
                    e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                  }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#60A5FA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                  </svg>
                  <span style={{ fontSize: 'clamp(14px, 1.5vw, 18px)', fontWeight: 500 }}>
                    {file.name || file.original_name}
                  </span>
                  <span style={{ marginLeft: 'auto', fontSize: 'clamp(11px, 1vw, 14px)', color: 'rgba(255,255,255,0.4)' }}>
                    {file.size ? (file.size + 'B') : ''}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div style={{
              fontSize: 'clamp(14px, 1.5vw, 20px)',
              color: 'rgba(255,255,255,0.3)',
              letterSpacing: '1px',
            }}>
              暂无关联文件
            </div>
          )}
          <div style={{
            marginTop: '30px',
            fontSize: 'clamp(12px, 1.2vw, 16px)',
            color: 'rgba(255,255,255,0.2)',
            letterSpacing: '1px',
          }}>
            {currentAgenda ? '议程进行中' : '请等待议程开始'}
          </div>
          <div style={{
            position: 'fixed',
            bottom: '20px',
            right: '30px',
            fontSize: '12px',
            color: 'rgba(255,255,255,0.12)',
            letterSpacing: '0.5px',
          }}>
            📡 议程界面
          </div>
        </div>
      );
    }
    return null;
  };

  // ============================================================
  // 投影内容渲染（优先判断议程）
  // ============================================================
  const renderProjectionContent = () => {
    const meeting = homeData?.current_meeting || {};
    const bgImage = getMeetingBackground();

    // ---- 优先处理进行中的议程（强制投影模式） ----
    if (hasActiveAgenda) {
      return renderAgendaContent();
    }

    // ---- 没有议程时，根据 projectionMode 渲染其他内容 ----
    switch (projectionMode) {
      case 'signin':
        return (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            zIndex: 9999,
            padding: '20px',
          }}>
            <div style={{ 
              fontSize: 'clamp(18px, 3vw, 36px)', 
              color: 'rgba(255,255,255,0.6)', 
              marginBottom: '20px',
              letterSpacing: '2px',
            }}>
              {meeting.name || '会议'}
            </div>
            <div style={{ 
              fontSize: 'clamp(32px, 6vw, 72px)', 
              fontWeight: 700, 
              marginBottom: '40px',
              letterSpacing: '4px',
              background: 'linear-gradient(135deg, #60A5FA, #3B82F6)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              会议签到
            </div>
            <div style={{
              fontSize: 'clamp(20px, 3vw, 40px)',
              fontWeight: 500,
              color: 'rgba(255,255,255,0.8)',
              marginBottom: '30px',
              letterSpacing: '2px',
              borderBottom: '2px solid rgba(255,255,255,0.1)',
              paddingBottom: '10px',
            }}>
              {userName}
            </div>
            {signStatus === '未签到' ? (
              <button
                onClick={handleSignIn}
                disabled={signInLoading}
                style={{
                  width: 'clamp(160px, 20vw, 280px)',
                  height: 'clamp(56px, 8vh, 80px)',
                  background: signInLoading ? 'rgba(255,255,255,0.3)' : 'linear-gradient(135deg, #3B82F6, #2563EB)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '16px',
                  fontSize: 'clamp(20px, 2.5vw, 32px)',
                  fontWeight: 700,
                  cursor: signInLoading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  boxShadow: '0 8px 40px rgba(59, 130, 246, 0.4)',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={(e) => {
                  if (!signInLoading) {
                    e.currentTarget.style.transform = 'scale(1.05)';
                    e.currentTarget.style.boxShadow = '0 12px 60px rgba(59, 130, 246, 0.6)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = '0 8px 40px rgba(59, 130, 246, 0.4)';
                }}
              >
                {signInLoading ? (
                  <span>签到中...</span>
                ) : (
                  <>
                    <svg width="clamp(24px, 3vw, 36px)" height="clamp(24px, 3vw, 36px)" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                      <polyline points="10 17 15 12 10 7"/>
                      <line x1="15" y1="12" x2="3" y2="12"/>
                    </svg>
                    签到
                  </>
                )}
              </button>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
              }}>
                <div style={{
                  width: 'clamp(80px, 10vw, 120px)',
                  height: 'clamp(80px, 10vw, 120px)',
                  borderRadius: '50%',
                  background: 'rgba(34, 197, 94, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <svg width="clamp(40px, 5vw, 60px)" height="clamp(40px, 5vw, 60px)" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <div style={{ fontSize: 'clamp(24px, 3vw, 40px)', fontWeight: 600, color: '#22C55E' }}>
                  已签到
                </div>
                <div style={{ fontSize: 'clamp(14px, 1.5vw, 20px)', color: 'rgba(255,255,255,0.5)' }}>
                  {signTime}
                </div>
              </div>
            )}
            <div style={{
              marginTop: '30px',
              fontSize: 'clamp(12px, 1.2vw, 16px)',
              color: 'rgba(255,255,255,0.25)',
              letterSpacing: '1px',
            }}>
              {signStatus === '未签到' ? '点击上方按钮完成签到' : '签到已完成'}
            </div>
            <div style={{
              position: 'fixed',
              bottom: '20px',
              right: '30px',
              fontSize: '12px',
              color: 'rgba(255,255,255,0.15)',
              letterSpacing: '0.5px',
            }}>
              📡 签到界面
            </div>
          </div>
        );
      case 'vote':
        return (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            backgroundImage: bgImage ? `url(${bgImage})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            zIndex: 9999,
            padding: '20px',
            backgroundColor: '#0F172A',
          }}>
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0,0,0,0.5)',
              zIndex: 0,
            }} />
            <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: 'clamp(60px, 8vw, 100px)', marginBottom: '20px' }}>📊</div>
              <div style={{ fontSize: 'clamp(28px, 3.5vw, 48px)', fontWeight: 600 }}>表决结果</div>
              <div style={{ fontSize: 'clamp(16px, 2vw, 24px)', color: 'rgba(255,255,255,0.4)', marginTop: '12px' }}>等待表决结果展示</div>
            </div>
            <div style={{
              position: 'fixed',
              bottom: '20px',
              right: '30px',
              fontSize: '12px',
              color: 'rgba(255,255,255,0.15)',
              letterSpacing: '0.5px',
              zIndex: 1,
            }}>
              📡 表决结果
            </div>
          </div>
        );
      case 'info':
        return (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            display: 'flex',
            flexDirection: 'column',
            padding: '40px',
            color: '#FFFFFF',
            zIndex: 9999,
            overflow: 'auto',
          }}>
            <div style={{ fontSize: 'clamp(24px, 3vw, 40px)', fontWeight: 600, marginBottom: '30px', color: 'rgba(255,255,255,0.6)' }}>
              ℹ️ 会议信息
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', maxWidth: '800px' }}>
              <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                <div style={{ fontSize: 'clamp(12px, 1.2vw, 16px)', color: 'rgba(255,255,255,0.4)' }}>会议名称</div>
                <div style={{ fontSize: 'clamp(18px, 2vw, 28px)', fontWeight: 600 }}>{meeting.name || '-'}</div>
              </div>
              <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                <div style={{ fontSize: 'clamp(12px, 1.2vw, 16px)', color: 'rgba(255,255,255,0.4)' }}>日期</div>
                <div style={{ fontSize: 'clamp(18px, 2vw, 28px)', fontWeight: 600 }}>{meeting.date || '-'}</div>
              </div>
              <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                <div style={{ fontSize: 'clamp(12px, 1.2vw, 16px)', color: 'rgba(255,255,255,0.4)' }}>时间</div>
                <div style={{ fontSize: 'clamp(18px, 2vw, 28px)', fontWeight: 600 }}>{meeting.time || '-'}</div>
              </div>
              <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                <div style={{ fontSize: 'clamp(12px, 1.2vw, 16px)', color: 'rgba(255,255,255,0.4)' }}>状态</div>
                <div style={{ fontSize: 'clamp(18px, 2vw, 28px)', fontWeight: 600, color: meeting.status === '进行中' ? '#22C55E' : 'rgba(255,255,255,0.6)' }}>
                  {meeting.status || '未开始'}
                </div>
              </div>
            </div>
            <div style={{
              position: 'fixed',
              bottom: '20px',
              right: '30px',
              fontSize: '12px',
              color: 'rgba(255,255,255,0.15)',
              letterSpacing: '0.5px',
            }}>
              📡 会议信息
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  // ============================================================
  // 表格投票渲染（部门分组测评）
  // ============================================================
  const renderTableVote = (currentAgenda: any, voteData: any, voteResult: any, voteSubmitted: boolean) => {
    const rows = voteData?.vote_config?.rows || [];
    const columns = voteData?.vote_config?.columns || ['优秀', '一般', '差'];
    const maxExcellent = voteData?.vote_config?.max_excellent || 1;

    const handleCellClick = (row: string, col: string) => {
      if (voteSubmitted) return;

      if (selections[row] === col) {
        const newSelections = { ...selections };
        delete newSelections[row];
        setSelections(newSelections);
        if (col === '优秀') {
          setExcellentCount(excellentCount - 1);
        }
        return;
      }

      if (col === '优秀') {
        const oldChoice = selections[row];
        const oldIsExcellent = oldChoice === '优秀';
        const newCount = excellentCount + 1 - (oldIsExcellent ? 1 : 0);
        if (newCount > maxExcellent) {
          alert(`优秀人数不能超过 ${maxExcellent} 人！`);
          return;
        }
        setExcellentCount(newCount);
      } else {
        if (selections[row] === '优秀') {
          setExcellentCount(excellentCount - 1);
        }
      }

      setSelections({ ...selections, [row]: col });
    };

    const handleSubmitVote = async () => {
      const allSelected = rows.every(row => selections[row] !== undefined);
      if (!allSelected) {
        alert('请为所有评价对象选择一项！');
        return;
      }

      const excellentSelected = rows.filter(row => selections[row] === '优秀').length;
      if (excellentSelected > maxExcellent) {
        alert(`优秀人数不能超过 ${maxExcellent} 人，当前已选 ${excellentSelected} 人！`);
        return;
      }

      const votes = rows.map(row => ({
        target: row,
        choice: selections[row]
      }));

      setVoting(true);
      try {
        const response = await fetch(
          `http://192.168.0.60:18080/app/vote/submit`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              agenda_id: currentAgenda.id,
              votes: votes,
            }),
          }
        );
        const result = await response.json();
        if (result.code === 0) {
          setVoteSubmitted(true);
          await loadVoteResult(currentAgenda.id);
          loadHomeData();
        } else {
          alert(result.message || '投票失败');
        }
      } catch (e) {
        console.error('投票提交失败:', e);
        alert('投票失败，请重试');
      } finally {
        setVoting(false);
      }
    };

    const getResultForRow = (row: string, col: string) => {
      if (!voteResult?.results) return 0;
      const rowResult = voteResult.results.find((r: any) => r.target === row);
      return rowResult ? (rowResult[col] || 0) : 0;
    };

    const getTotalForRow = (row: string) => {
      if (!voteResult?.results) return 0;
      const rowResult = voteResult.results.find((r: any) => r.target === row);
      return rowResult ? Object.values(rowResult).filter(v => typeof v === 'number').reduce((a, b) => a + b, 0) : 0;
    };

    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        color: '#FFFFFF',
        zIndex: 9999,
        padding: '20px',
        overflow: 'auto',
      }}>
        <div style={{
          fontSize: 'clamp(14px, 1.5vw, 20px)',
          color: 'rgba(255,255,255,0.4)',
          marginBottom: '8px',
          letterSpacing: '3px',
          fontWeight: 500,
          marginTop: '10px',
        }}>
          部门分组测评
        </div>

        <div style={{
          fontSize: 'clamp(24px, 3.5vw, 44px)',
          fontWeight: 700,
          marginBottom: '6px',
          letterSpacing: '2px',
          textAlign: 'center',
          background: 'linear-gradient(135deg, #60A5FA, #3B82F6)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          maxWidth: '90%',
          wordBreak: 'break-word',
        }}>
          {currentAgenda.title}
        </div>

        <div style={{
          padding: '4px 20px',
          borderRadius: '20px',
          fontSize: 'clamp(12px, 1.2vw, 16px)',
          fontWeight: 500,
          background: 'rgba(59, 130, 246, 0.15)',
          color: 'rgba(255,255,255,0.6)',
          letterSpacing: '1px',
          marginBottom: '16px',
        }}>
          {currentAgenda.type}
        </div>

        {voteSubmitted && voteResult ? (
          <div style={{ width: '100%', maxWidth: '800px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '16px', overflow: 'auto' }}>
            <div style={{ textAlign: 'center', color: '#22C55E', fontSize: '14px', marginBottom: '12px' }}>
              ✅ 已投票 · 共 {voteResult.total_participants || 0} 人参与
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', color: '#FFF' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: '8px 12px', textAlign: 'left' }}>评价对象</th>
                  {columns.map((col: string, idx: number) => (
                    <th key={idx} style={{ padding: '8px 12px', textAlign: 'center' }}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row: string, idx: number) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '8px 12px', fontWeight: 500 }}>{row}</td>
                    {columns.map((col: string, colIdx: number) => {
                      const count = getResultForRow(row, col);
                      const total = getTotalForRow(row);
                      const percent = total > 0 ? Math.round((count / total) * 100) : 0;
                      return (
                        <td key={colIdx} style={{ padding: '8px 12px', textAlign: 'center' }}>
                          <div>{count}</div>
                          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', marginTop: '2px' }}>
                            <div style={{ width: `${percent}%`, height: '100%', background: col === '优秀' ? '#22C55E' : '#3B82F6', borderRadius: '2px' }} />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : loadingVote ? (
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '16px', marginTop: '40px' }}>加载投票配置...</div>
        ) : rows.length === 0 ? (
          <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '16px', marginTop: '40px' }}>暂无配置数据</div>
        ) : (
          <>
            <div style={{ width: '100%', maxWidth: '800px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}>
                优秀已选: <span style={{ color: excellentCount > maxExcellent ? '#DC2626' : '#22C55E', fontWeight: 600 }}>{excellentCount}</span> / {maxExcellent}
              </span>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)' }}>
                已选: {Object.keys(selections).length} / {rows.length}
              </span>
            </div>

            <div style={{ width: '100%', maxWidth: '800px', overflow: 'auto', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '12px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', color: '#FFF' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid rgba(255,255,255,0.1)' }}>
                    <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600 }}>评价对象</th>
                    {columns.map((col: string, idx: number) => (
                      <th key={idx} style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 600 }}>
                        {col}
                        {col === '优秀' && <span style={{ fontSize: '11px', color: '#8B5CF6', display: 'block' }}>(最多{maxExcellent}人)</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row: string, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 500 }}>{row}</td>
                      {columns.map((col: string, colIdx: number) => {
                        const isSelected = selections[row] === col;
                        return (
                          <td key={colIdx} style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <button
                              onClick={() => handleCellClick(row, col)}
                              disabled={voteSubmitted || voting}
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                border: isSelected ? '2px solid #8B5CF6' : '2px solid rgba(255,255,255,0.2)',
                                background: isSelected ? '#8B5CF6' : 'transparent',
                                cursor: voteSubmitted || voting ? 'default' : 'pointer',
                                transition: 'all 0.2s',
                                color: isSelected ? '#FFF' : 'rgba(255,255,255,0.3)',
                                fontSize: '14px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                              onMouseEnter={(e) => {
                                if (!voteSubmitted && !voting && !isSelected) {
                                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.5)';
                                }
                              }}
                              onMouseLeave={(e) => {
                                if (!isSelected) {
                                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.2)';
                                }
                              }}
                            >
                              {isSelected && '✓'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={handleSubmitVote}
                disabled={voting || Object.keys(selections).length < rows.length}
                style={{
                  padding: '10px 40px',
                  borderRadius: '12px',
                  background: Object.keys(selections).length >= rows.length && !voting ? 'linear-gradient(135deg, #3B82F6, #2563EB)' : 'rgba(255,255,255,0.1)',
                  color: Object.keys(selections).length >= rows.length && !voting ? '#FFFFFF' : 'rgba(255,255,255,0.3)',
                  border: 'none',
                  fontSize: 'clamp(16px, 1.5vw, 20px)',
                  fontWeight: 600,
                  cursor: Object.keys(selections).length >= rows.length && !voting ? 'pointer' : 'default',
                  transition: 'all 0.2s',
                }}
              >
                {voting ? '提交中...' : '提交投票'}
              </button>
              {Object.keys(selections).length < rows.length && (
                <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.3)' }}>
                  还需选择 {rows.length - Object.keys(selections).length} 项
                </span>
              )}
            </div>
          </>
        )}

        <div style={{
          marginTop: '16px',
          fontSize: 'clamp(12px, 1.2vw, 16px)',
          color: 'rgba(255,255,255,0.2)',
          letterSpacing: '1px',
        }}>
          {currentAgenda.status === '进行中' ? '议程进行中' : '请等待议程开始'}
        </div>

        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '30px',
          fontSize: '12px',
          color: 'rgba(255,255,255,0.12)',
          letterSpacing: '0.5px',
        }}>
          📡 投票界面
        </div>
      </div>
    );
  };

  // ============================================================
  // 首页渲染（原始登录后的页面）
  // ============================================================
  const renderHomePage = () => {
    const now = currentTime;
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    const weekday = weekdays[now.getDay()];
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const dateStr = `${year}年${month}月${day}日 星期${weekday} ${hours}:${minutes}`;

    return (
      <div style={{
        position: 'fixed',
        inset: 0,
        background: '#F8FAFC',
        overflowY: 'auto',
        zIndex: 1000,
        padding: '20px 16px 30px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}>
        <div style={{
          width: '100%',
          maxWidth: '700px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '30px',
          flexWrap: 'wrap',
        }}>
          <div style={{
            fontSize: 'clamp(20px, 4.5vw, 28px)',
            fontWeight: 700,
            color: '#0F172A',
            letterSpacing: '0.5px',
            marginRight: '40px',
          }}>
            张家口数字集团无纸化会议系统
          </div>
          <div style={{
            fontSize: 'clamp(14px, 2.5vw, 18px)',
            color: '#64748B',
            fontWeight: 500,
            textAlign: 'right',
          }}>
            {dateStr}
          </div>
        </div>

        <div style={{
          fontSize: 'clamp(24px, 5vw, 38px)',
          fontWeight: 600,
          color: '#0F172A',
          marginBottom: '28px',
          letterSpacing: '2px',
        }}>
          {userName}
        </div>

        {errorMessage && (
          <div style={{
            width: '100%',
            maxWidth: '700px',
            padding: '10px 14px',
            marginBottom: '16px',
            background: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.2)',
            borderRadius: '8px',
            color: '#DC2626',
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <span>{errorMessage}</span>
            <button 
              onClick={() => setErrorMessage(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: 'inherit' }}
            >×</button>
          </div>
        )}

        <div style={{ width: '100%', maxWidth: '700px' }}>
          {allMeetings.length > 0 ? (
            allMeetings.map((meeting: any) => {
              let meetingAgendas = meeting.agendas || [];
              if (homeData?.current_meeting?.id === meeting.id && homeData?.agendas) {
                meetingAgendas = homeData.agendas;
              }
              if (!Array.isArray(meetingAgendas)) meetingAgendas = [];

              const expandedId = expandedAgendaMap[meeting.id] || null;

              return (
                <MeetingCard
                  key={meeting.id}
                  meeting={meeting}
                  agendas={meetingAgendas}
                  expandedAgendaId={expandedId}
                  onToggleAgenda={(agendaId) => handleToggleAgenda(meeting.id, agendaId)}
                  onEnter={handleEnterMeeting}
                  onOpenFile={(fileId) => navigate('/app/reader/' + fileId)}
                />
              );
            })
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', color: '#94A3B8', fontSize: '16px' }}>
              暂无会议
            </div>
          )}
        </div>

        <div style={{
          marginTop: '20px',
          fontSize: '12px',
          color: '#94A3B8',
          textAlign: 'center',
        }}>
          • 点击“进入会议”仅对进行中的会议有效
        </div>
      </div>
    );
  };

  // ========== 主渲染 ==========
  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>;
  }

  // 获取所有会议列表（全部显示）
  const allMeetings = (homeData?.meetings && homeData.meetings.length > 0) ? homeData.meetings : (homeData?.current_meeting ? [homeData.current_meeting] : []);

  // 处理议程展开切换（每个会议独立）
  const handleToggleAgenda = (meetingId: number, agendaId: number) => {
    setExpandedAgendaMap(prev => ({
      ...prev,
      [meetingId]: prev[meetingId] === agendaId ? null : agendaId,
    }));
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      background: '#F8FAFC',
    }}>
      {/* 会议须知弹窗 */}
      {showNoticeModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
        }} onClick={() => setShowNoticeModal(false)}>
          <div style={{
            background: '#FFF',
            borderRadius: 'var(--radius-lg)',
            padding: '32px',
            maxWidth: '480px',
            width: '90%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{
              fontSize: '20px',
              fontWeight: 700,
              marginBottom: '16px',
              color: 'var(--color-foreground)',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}>
              <span style={{ fontSize: '24px' }}>📢</span> 会议须知
            </h3>
            <div style={{
              fontSize: '14px',
              lineHeight: '1.8',
              color: 'var(--color-secondary)',
              marginBottom: '24px',
              padding: '16px',
              background: 'var(--color-background)',
              borderRadius: 'var(--radius-sm)',
            }}>
              <p style={{ margin: '4px 0' }}>1. 会议内容属于内部机密，请勿外泄。</p>
              <p style={{ margin: '4px 0' }}>2. 会议文件仅限参会人员查阅，严禁转发。</p>
              <p style={{ margin: '4px 0' }}>3. 请确保会议资料在会议结束后妥善保管或销毁。</p>
              <p style={{ margin: '4px 0' }}>4. 未经授权，不得复制、传播会议材料。</p>
              <p style={{ margin: '4px 0' }}>5. 如有违反保密规定，将承担相应责任。</p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                onClick={() => setShowNoticeModal(false)}
                style={{
                  padding: '8px 20px',
                  background: 'var(--color-muted)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '14px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  color: 'var(--color-foreground)',
                }}
              >
                取消
              </button>
              <button
                onClick={confirmEnterMeeting}
                style={{
                  padding: '8px 24px',
                  background: 'var(--color-primary)',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: '#FFF',
                }}
              >
                同意并进入
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 投影内容（强制投影模式）或 用户主动进入的页面 */}
      {shouldShowProjection ? renderProjectionContent() : (
        showCallServicePage ? renderCallServicePage() :
        showFileDownloadPage ? renderFileDownloadPage() :
        showServicePage ? renderServicePage() :
        showMeetingDetail ? renderMeetingDetail() : renderHomePage()
      )}
    </div>
  );
};

export default AppHome;