import React, { useState, useEffect } from 'react';
import ActionButton from '../../components/ActionButton';
import { archiveAPI, meetingsAPI, Meeting } from '../../services/api';

interface SigninRecord {
  id: number;
  name: string;
  role: string;
  time: string;
  method: string;
}

interface VoteArchiveItem {
  id: number;
  title: string;
  shouldCount: number;
  actualCount: number;
  agreeCount: number;
  disagreeCount: number;
  abstainCount: number;
}

const DataArchive: React.FC = () => {
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(0);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Signin archive data
  const [signinData, setSigninData] = useState<any>(null);
  const [signinRecords, setSigninRecords] = useState<SigninRecord[]>([]);

  // Signin board data
  const [signinBoardData, setSigninBoardData] = useState<any>(null);

  // Vote archive data by type
  const [voteArchiveData, setVoteArchiveData] = useState<VoteArchiveItem[]>([]);

  const archiveTabs = [
    '签到归档',
    '签到板归档',
    '逐项表决归档',
    '批量表决归档',
    '部门分组测评归档',
    '评审评分归档',
    '差额评选归档',
  ];

  // Map tab index to vote archive type for API calls
  const voteArchiveTypes = [
    '',                // 签到归档 - not vote
    '',                // 签到板归档 - not vote
    '逐项表决',         // tab index 2
    '批量表决',         // tab index 3
    '部门分组测评',      // tab index 4
    '评审评分',         // tab index 5
    '差额评选',         // tab index 6
  ];

  useEffect(() => {
    loadMeetings();
  }, []);

  useEffect(() => {
    if (selectedMeetingId) {
      loadTabData();
    }
  }, [selectedMeetingId, activeTab]);

  async function loadMeetings() {
    try {
      const data = await meetingsAPI.list();
      const ended = data.filter((m) => m.status === '已结束');
      setMeetings(ended);
      if (ended.length > 0) {
        setSelectedMeetingId(ended[0].id);
      }
    } catch (err: any) {
      setError('加载会议列表失败: ' + (err.message || ''));
    }
  }

  async function loadTabData() {
    if (!selectedMeetingId) return;
    setLoading(true);
    setError('');
    try {
      switch (activeTab) {
        case 0: {
          // Signin archive
          const data = await archiveAPI.getSigninArchive(selectedMeetingId);
          setSigninData(data);
          // Convert records if present
          const records = data?.records || data?.items || [];
          setSigninRecords(Array.isArray(records) ? records : []);
          break;
        }
        case 1: {
          // Signin board
          const data = await archiveAPI.getSigninBoard(selectedMeetingId);
          setSigninBoardData(data);
          break;
        }
        default: {
          // Vote archive
          const voteType = voteArchiveTypes[activeTab];
          if (voteType) {
            const data = await archiveAPI.getVoteArchive(selectedMeetingId, voteType);
            setVoteArchiveData(Array.isArray(data) ? data : []);
          }
          break;
        }
      }
    } catch (err: any) {
      setError('加载归档数据失败: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    if (!selectedMeetingId) return;
    try {
      switch (activeTab) {
        case 0:
          await archiveAPI.getSigninArchive(selectedMeetingId);
          break;
        case 1:
          await archiveAPI.getSigninBoard(selectedMeetingId);
          break;
        default: {
          const voteType = voteArchiveTypes[activeTab];
          if (voteType) {
            await archiveAPI.exportVoteArchive(selectedMeetingId);
          }
          break;
        }
      }
      alert('导出成功');
    } catch (err: any) {
      alert('导出失败: ' + (err.message || ''));
    }
  }

  async function handlePackageDownload() {
    if (!selectedMeetingId) return;
    try {
      await archiveAPI.packageDownload(selectedMeetingId);
      alert('打包下载请求已发送');
    } catch (err: any) {
      alert('打包下载失败: ' + (err.message || ''));
    }
  }

  const containerStyle: React.CSSProperties = {
    background: '#FFFFFF', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-lg)', padding: '20px',
  };

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>数据归档</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <select value={selectedMeetingId} onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
            style={{ ...inputStyle, minWidth: '260px' }}>
            {meetings.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <ActionButton variant="primary" size="md" onClick={handlePackageDownload}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            打包下载
          </ActionButton>
        </div>
      </div>

      {error && (
        <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.08)', color: 'var(--color-destructive)', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', border: '1px solid rgba(220,38,38,0.2)' }}>
          {error}
        </div>
      )}

      {/* Tab Bar */}
      <div style={{ display: 'flex', gap: '0', marginBottom: '20px', borderBottom: '1px solid var(--color-border)', overflow: 'auto' }}>
        {archiveTabs.map((tab, idx) => (
          <button key={tab} onClick={() => setActiveTab(idx)}
            style={{
              padding: '10px 20px', fontSize: '13px', fontWeight: activeTab === idx ? 600 : 400,
              color: activeTab === idx ? 'var(--color-primary)' : 'var(--color-secondary)',
              border: 'none', borderBottom: activeTab === idx ? '2px solid var(--color-primary)' : '2px solid transparent',
              background: 'transparent', cursor: 'pointer', transition: 'all var(--transition-fast)',
              whiteSpace: 'nowrap',
            }}>
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={containerStyle}>
        {loading && (
          <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
        )}

        {!loading && (
          <>
            {activeTab === 0 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 600 }}>签到归档</h3>
                  <ActionButton variant="secondary" size="sm" onClick={handleExport}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    导出
                  </ActionButton>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '20px' }}>
                  {[
                    { label: '应到人数', value: String(signinData?.should_count || 0), color: 'var(--color-foreground)' },
                    { label: '实到人数', value: String(signinData?.actual_count || 0), color: 'var(--color-success)' },
                    { label: '出席人数', value: String(signinData?.attend_count || 0), color: '#0369A1' },
                    { label: '列席人数', value: String(signinData?.attend_observe_count || 0), color: '#D97706' },
                  ].map((item) => (
                    <div key={item.label} style={{
                      textAlign: 'center', padding: '20px 12px', borderRadius: 'var(--radius-md)',
                      background: 'var(--color-background)', border: '1px solid var(--color-border)',
                    }}>
                      <div style={{ fontSize: '28px', fontWeight: 700, color: item.color, fontFamily: 'var(--font-display)' }}>{item.value}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginTop: '6px' }}>{item.label}</div>
                    </div>
                  ))}
                </div>
                <div style={{ overflow: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ background: 'var(--color-background)', borderBottom: '1px solid var(--color-border)' }}>
                        {['序号', '姓名', '角色', '签到时间', '签到方式'].map((h) => (
                          <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--color-secondary)', fontSize: '11px' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {signinRecords.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ padding: '30px', textAlign: 'center', color: 'var(--color-secondary)' }}>暂无签到记录</td>
                        </tr>
                      ) : (
                        signinRecords.map((r, idx) => (
                          <tr key={r.id || idx} style={{ borderBottom: '1px solid var(--color-border)' }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-background)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
                            <td style={{ padding: '10px 14px' }}>{idx + 1}</td>
                            <td style={{ padding: '10px 14px', fontWeight: 500 }}>{r.name}</td>
                            <td style={{ padding: '10px 14px' }}>{r.role}</td>
                            <td style={{ padding: '10px 14px', color: 'var(--color-secondary)' }}>{r.time}</td>
                            <td style={{ padding: '10px 14px' }}>
                              <span style={{ padding: '2px 8px', background: 'var(--color-muted)', borderRadius: '10px', fontSize: '11px' }}>{r.method}</span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 1 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 600 }}>签到板归档</h3>
                  <ActionButton variant="secondary" size="sm" onClick={handleExport}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    导出
                  </ActionButton>
                </div>
                {signinBoardData ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px', marginBottom: '20px' }}>
                    {[
                      { label: '应到人数', value: String(signinBoardData.should_count || 0), color: 'var(--color-foreground)' },
                      { label: '实到人数', value: String(signinBoardData.actual_count || 0), color: 'var(--color-success)' },
                      { label: '出席人数', value: String(signinBoardData.attend_count || 0), color: '#0369A1' },
                      { label: '列席人数', value: String(signinBoardData.attend_observe_count || 0), color: '#D97706' },
                    ].map((item) => (
                      <div key={item.label} style={{
                        textAlign: 'center', padding: '20px 12px', borderRadius: 'var(--radius-md)',
                        background: 'var(--color-background)', border: '1px solid var(--color-border)',
                      }}>
                        <div style={{ fontSize: '28px', fontWeight: 700, color: item.color, fontFamily: 'var(--font-display)' }}>{item.value}</div>
                        <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginTop: '6px' }}>{item.label}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>暂无签到板归档数据</div>
                )}
              </div>
            )}

            {activeTab >= 2 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 600 }}>{archiveTabs[activeTab]}</h3>
                  <ActionButton variant="secondary" size="sm" onClick={handleExport}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    导出
                  </ActionButton>
                </div>
                {voteArchiveData.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="1"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    <div style={{ marginTop: '12px', fontSize: '14px' }}>{archiveTabs[activeTab]}数据 - 暂无归档数据</div>
                  </div>
                ) : (
                  voteArchiveData.map((vr) => (
                    <div key={vr.id} style={{
                      padding: '20px', borderRadius: 'var(--radius-md)',
                      background: 'var(--color-background)', border: '1px solid var(--color-border)',
                      marginBottom: '16px',
                    }}>
                      <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '14px' }}>{vr.title}</div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px' }}>
                        {[
                          { label: '应到', value: vr.shouldCount },
                          { label: '实到', value: vr.actualCount },
                          { label: '同意', value: vr.agreeCount, color: 'var(--color-success)' },
                          { label: '不同意', value: vr.disagreeCount, color: 'var(--color-destructive)' },
                          { label: '弃权', value: vr.abstainCount, color: 'var(--color-warning)' },
                        ].map((s) => (
                          <div key={s.label} style={{ textAlign: 'center', padding: '12px', borderRadius: 'var(--radius-sm)', background: '#FFF' }}>
                            <div style={{ fontSize: '20px', fontWeight: 700, color: s.color || 'var(--color-foreground)' }}>{s.value}</div>
                            <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '4px' }}>{s.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DataArchive;
