import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { communicationAPI, meetingsAPI, Meeting, CommLog } from '../../services/api';

const CommunicationMonitor: React.FC = () => {
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(0);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [logs, setLogs] = useState<CommLog[]>([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [filterCategory, setFilterCategory] = useState('全部');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [terminalStats, setTerminalStats] = useState({ total: 0, online: 0, offline: 0 });

  useEffect(() => {
    loadMeetings();
    loadTerminalStats();
  }, []);

  useEffect(() => {
    loadLogs();
  }, [filterCategory, page, selectedMeetingId]);

  async function loadMeetings() {
    try {
      const data = await meetingsAPI.list();
      setMeetings(data);
      if (data.length > 0) {
        // Prefer a meeting in progress
        const inProgress = data.find((m) => m.status === '进行中');
        setSelectedMeetingId(inProgress ? inProgress.id : data[1]?.id || data[0]?.id || 0);
      }
    } catch (err: any) {
      setError('加载会议列表失败: ' + (err.message || ''));
    }
  }

  async function loadLogs() {
    setLoading(true);
    setError('');
    try {
      const params: any = { page, page_size: pageSize };
      if (filterCategory !== '全部') {
        params.category = filterCategory;
      }
      const data = await communicationAPI.getLogs(params);
      setLogs(data.items || []);
      setTotalLogs(data.total || 0);
    } catch (err: any) {
      setError('加载通信日志失败: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  }

  async function loadTerminalStats() {
    try {
      const data = await communicationAPI.getTerminalStats();
      setTerminalStats(data);
    } catch (err: any) {
      console.error('加载终端统计失败:', err);
    }
  }

  async function handleExport() {
    try {
      await communicationAPI.exportLogs();
      alert('导出成功');
    } catch (err: any) {
      alert('导出失败: ' + (err.message || ''));
    }
  }

  async function handleClear() {
    if (!window.confirm('确定要清空所有通信日志吗？此操作不可恢复。')) return;
    try {
      await communicationAPI.clearLogs();
      setLogs([]);
      setTotalLogs(0);
    } catch (err: any) {
      alert('清空失败: ' + (err.message || ''));
    }
  }

  const categories = Array.from(new Set(logs.map((l) => l.category)));
  const totalPages = Math.ceil(totalLogs / pageSize);

  const columns: Column<CommLog>[] = [
    {
      key: 'time', title: '时间', dataIndex: 'time',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v}</span>,
    },
    {
      key: 'category', title: '类别', dataIndex: 'category',
      render: (v: string) => {
        const colors: Record<string, string> = { '系统': '#0369A1', '通信': '#7C3AED' };
        return <span style={{ padding: '2px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 500, background: `${colors[v] || '#64748B'}14`, color: colors[v] || '#64748B' }}>{v}</span>;
      },
    },
    { key: 'description', title: '描述', dataIndex: 'description', render: (v: string) => <span style={{ fontSize: '13px' }}>{v}</span> },
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
  };

  const cardStyle: React.CSSProperties = {
    background: '#FFFFFF', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-lg)', padding: '20px',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>通信监控</h2>
        <select value={selectedMeetingId} onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
          style={{ ...inputStyle, minWidth: '260px' }}>
          {meetings.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
      </div>

      {error && (
        <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.08)', color: 'var(--color-destructive)', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', border: '1px solid rgba(220,38,38,0.2)' }}>
          {error}
        </div>
      )}

      {/* Terminal Status Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
        {[
          { label: '终端总数', value: terminalStats.total, color: 'var(--color-foreground)' },
          { label: '在线', value: terminalStats.online, color: 'var(--color-success)' },
          { label: '离线', value: terminalStats.offline, color: 'var(--color-destructive)' },
        ].map((stat) => (
          <div key={stat.label} style={{
            ...cardStyle, display: 'flex', alignItems: 'center', gap: '16px',
          }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: 'var(--radius-md)',
              background: `${stat.color}10`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{
                width: '12px', height: '12px', borderRadius: '50%', background: stat.color,
              }} />
            </div>
            <div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: stat.color, fontFamily: 'var(--font-display)' }}>{stat.value}</div>
              <div style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'center' }}>
        <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }}
          style={{ ...inputStyle }}>
          <option>全部</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        <ActionButton variant="secondary" size="md" onClick={handleExport}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          导出日志
        </ActionButton>
        <ActionButton variant="danger" size="md" onClick={handleClear}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
          清空日志
        </ActionButton>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      )}

      {!loading && (
        <DataTable columns={columns} data={logs} rowKey="id" />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '16px' }}>
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            style={{
              padding: '6px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
              background: page <= 1 ? 'var(--color-muted)' : '#FFF', cursor: page <= 1 ? 'not-allowed' : 'pointer',
              fontSize: '13px', color: 'var(--color-secondary)',
            }}
          >上一页</button>
          <span style={{ fontSize: '13px', color: 'var(--color-secondary)' }}>第 {page} / {totalPages} 页 (共 {totalLogs} 条)</span>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            style={{
              padding: '6px 12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
              background: page >= totalPages ? 'var(--color-muted)' : '#FFF', cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              fontSize: '13px', color: 'var(--color-secondary)',
            }}
          >下一页</button>
        </div>
      )}
    </div>
  );
};

export default CommunicationMonitor;
