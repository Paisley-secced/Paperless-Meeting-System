import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { terminalsAPI, meetingsAPI, Meeting, TerminalDevice } from '../../services/api';

const TerminalControl: React.FC = () => {
  const [terminals, setTerminals] = useState<TerminalDevice[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [filterMeetingId, setFilterMeetingId] = useState<number>(0);
  const [filterStatus, setFilterStatus] = useState('全部');
  const [searchText, setSearchText] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [brightnessValue, setBrightnessValue] = useState(80);

  useEffect(() => {
    loadMeetings();
  }, []);

  useEffect(() => {
    loadTerminals();
  }, [filterMeetingId, filterStatus]);

  async function loadMeetings() {
    try {
      const data = await meetingsAPI.list();
      setMeetings(data);
    } catch (err: any) {
      setError('加载会议列表失败: ' + (err.message || ''));
    }
  }

  async function loadTerminals() {
    setLoading(true);
    setError('');
    try {
      const params: any = {};
      if (filterMeetingId) params.meeting_id = filterMeetingId;
      if (filterStatus !== '全部') params.online_status = filterStatus;
      const data = await terminalsAPI.list(params);
      setTerminals(data);
    } catch (err: any) {
      setError('加载终端列表失败: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  }

  function getFiltered() {
    let result = terminals;
    if (searchText && !searchText.trim()) return result;
    if (searchText) {
      const s = searchText.toLowerCase();
      result = result.filter((t) =>
        (t.name && t.name.toLowerCase().includes(s)) ||
        (t.account && t.account.toLowerCase().includes(s))
      );
    }
    return result;
  }

  function toggleSelect(id: number) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedIds(next);
  }

  function toggleSelectAll() {
    const allIds = filtered.map((t) => t.id);
    if (selectedIds.size === allIds.length && allIds.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allIds));
    }
  }

  async function handleBatchAction(action: string) {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) {
      alert('请先选择终端');
      return;
    }
    try {
      switch (action) {
        case 'clearCache':
          await terminalsAPI.batchClearCache(ids);
          break;
        case 'shutdown':
          await terminalsAPI.batchShutdown(ids);
          break;
        case 'brightness':
          await terminalsAPI.batchBrightness(ids, brightnessValue);
          break;
        case 'home':
          await terminalsAPI.batchHome(ids);
          break;
        case 'delete':
          if (!window.confirm(`确定要删除选中的 ${ids.length} 个终端吗？`)) return;
          await terminalsAPI.batchDelete(ids);
          break;
      }
      setSelectedIds(new Set());
      loadTerminals();
    } catch (err: any) {
      alert('操作失败: ' + (err.message || ''));
    }
  }

  async function handleDeleteOne(id: number) {
    if (!window.confirm('确定要删除该终端吗？')) return;
    try {
      await terminalsAPI.remove(id);
      loadTerminals();
    } catch (err: any) {
      alert('删除失败: ' + (err.message || ''));
    }
  }

  const filtered = getFiltered();

  const getBatteryColor = (v: number) => {
    if (v > 60) return 'var(--color-success)';
    if (v > 20) return 'var(--color-warning)';
    return 'var(--color-destructive)';
  };

  const getSignalBar = (s: number) => {
    const bars = [];
    for (let i = 0; i < 5; i++) {
      bars.push(
        <div key={i} style={{
          width: '3px', height: `${6 + i * 4}px`,
          borderRadius: '1px', background: i < s ? 'var(--color-accent)' : '#CBD5E1',
        }} />
      );
    }
    return <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px' }}>{bars}</div>;
  };

  const columns: Column<TerminalDevice>[] = [
    {
      key: 'select', title: (
        <input type="checkbox" checked={selectedIds.size > 0 && filtered.length > 0 && selectedIds.size === filtered.length}
          onChange={toggleSelectAll} />
      ), dataIndex: 'id' as any,
      render: (_: any, record: TerminalDevice) => (
        <input type="checkbox" checked={selectedIds.has(record.id)} onChange={() => toggleSelect(record.id)} />
      ),
    },
    { key: 'name', title: '姓名', dataIndex: 'name', render: (v: string) => <span style={{ fontWeight: 500 }}>{v}</span> },
    { key: 'account', title: '账号', dataIndex: 'account' },
    {
      key: 'status', title: '状态', dataIndex: 'online_status',
      render: (v: string) => {
        const isOnline = v === '在线' || v === 'online';
        const color = isOnline ? 'var(--color-success)' : '#94A3B8';
        return <span style={{ color, fontWeight: 500, fontSize: '12px' }}>
          <span style={{ display: 'inline-block', width: '7px', height: '7px', borderRadius: '50%', background: color, marginRight: '6px' }} />
          {isOnline ? '在线' : '离线'}
        </span>;
      },
    },
    {
      key: 'battery', title: '电量', dataIndex: 'battery',
      render: (v: number) => {
        const color = getBatteryColor(v);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{
              width: '28px', height: '14px', borderRadius: '3px',
              border: `1.5px solid ${color}`, padding: '2px', position: 'relative',
            }}>
              <div style={{ width: `${v}%`, height: '100%', borderRadius: '1px', background: color }} />
            </div>
            <span style={{ fontSize: '12px', fontWeight: 500, color }}>{v}%</span>
          </div>
        );
      },
    },
    { key: 'wifi_name', title: 'WiFi', dataIndex: 'wifi_name', render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v || '-'}</span> },
    { key: 'signal_strength', title: '信号', dataIndex: 'signal_strength', render: (v: number) => getSignalBar(v || 0) },
    { key: 'app_version', title: 'APP版本', dataIndex: 'app_version', render: (v: string) => <span style={{ fontSize: '12px' }}>{v || '-'}</span> },
    {
      key: 'last_active', title: '最后活跃', dataIndex: 'last_active',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v || '-'}</span>,
    },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: TerminalDevice) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => handleBatchActionForOne('clearCache', record.id)}>清理缓存</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleBatchActionForOne('shutdown', record.id)}>关机</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleBatchActionForOne('brightness', record.id)}>亮度</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleBatchActionForOne('home', record.id)}>主页</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleDeleteOne(record.id)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
        </div>
      ),
    },
  ];

  async function handleBatchActionForOne(action: string, id: number) {
    try {
      switch (action) {
        case 'clearCache':
          await terminalsAPI.batchClearCache([id]);
          break;
        case 'shutdown':
          await terminalsAPI.batchShutdown([id]);
          break;
        case 'brightness':
          await terminalsAPI.batchBrightness([id], brightnessValue);
          break;
        case 'home':
          await terminalsAPI.batchHome([id]);
          break;
      }
      loadTerminals();
    } catch (err: any) {
      alert('操作失败: ' + (err.message || ''));
    }
  }

  const cardStyle: React.CSSProperties = {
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
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>终端管控</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <ActionButton variant="danger" size="md" onClick={() => handleBatchAction('delete')}>批量删除</ActionButton>
        </div>
      </div>

      {error && (
        <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.08)', color: 'var(--color-destructive)', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', border: '1px solid rgba(220,38,38,0.2)' }}>
          {error}
        </div>
      )}

      {/* QR Code Section */}
      <div style={{ ...cardStyle, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '24px' }}>
        <div style={{
          width: '80px', height: '80px', borderRadius: 'var(--radius-md)',
          background: 'var(--color-background)', border: '1px solid var(--color-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          position: 'relative',
        }}>
          <div style={{
            width: '60px', height: '60px',
            background: 'repeating-linear-gradient(0deg, #0F172A 0px, #0F172A 4px, transparent 4px, transparent 8px), repeating-linear-gradient(90deg, #0F172A 0px, #0F172A 4px, transparent 4px, transparent 8px)',
          }} />
        </div>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>终端APP下载</div>
          <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginBottom: '10px' }}>扫描二维码下载会议终端APP，或点击下方按钮下载安装包</div>
          <ActionButton variant="primary" size="sm" onClick={() => alert('下载Android APK')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Android APK
          </ActionButton>
        </div>
      </div>

      {/* Batch Actions Bar */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <ActionButton variant="secondary" size="sm" onClick={() => handleBatchAction('clearCache')}>清理缓存</ActionButton>
        <ActionButton variant="secondary" size="sm" onClick={() => handleBatchAction('shutdown')}>批量关机</ActionButton>
        <ActionButton variant="secondary" size="sm" onClick={() => handleBatchAction('home')}>返回主页</ActionButton>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>亮度</span>
          <input type="range" min="0" max="100" value={brightnessValue}
            onChange={(e) => setBrightnessValue(Number(e.target.value))}
            style={{ width: '80px' }} />
          <span style={{ fontSize: '12px', fontWeight: 500 }}>{brightnessValue}%</span>
          <ActionButton variant="secondary" size="sm" onClick={() => handleBatchAction('brightness')}>应用</ActionButton>
        </div>
        {selectedIds.size > 0 && (
          <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>已选 {selectedIds.size} 个终端</span>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <input
          placeholder="搜索姓名/账号..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{ ...inputStyle, flex: 1, maxWidth: '240px' }}
          onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
        />
        <select value={filterMeetingId} onChange={(e) => setFilterMeetingId(Number(e.target.value))} style={inputStyle}>
          <option value={0}>全部会议</option>
          {meetings.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={inputStyle}>
          <option value="全部">全部状态</option>
          <option value="在线">在线</option>
          <option value="离线">离线</option>
        </select>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      )}

      {!loading && (
        <DataTable columns={columns} data={filtered} rowKey="id" />
      )}
    </div>
  );
};

export default TerminalControl;
