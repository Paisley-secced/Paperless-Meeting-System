import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { archiveAPI, meetingsAPI, Meeting, FileItem } from '../../services/api';

const HistoryMaterial: React.FC = () => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [searchText, setSearchText] = useState('');
  const [filterType, setFilterType] = useState('全部');
  const [filterMeetingId, setFilterMeetingId] = useState<number>(0);
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadMeetings();
    loadMaterials();
  }, []);

  async function loadMeetings() {
    try {
      const data = await meetingsAPI.list();
      setMeetings(data);
    } catch (err: any) {
      console.error('加载会议列表失败:', err);
    }
  }

  async function loadMaterials(params?: any) {
    setLoading(true);
    setError('');
    try {
      const queryParams: any = {
        name: searchText || undefined,
        date_from: dateStart || undefined,
        date_to: dateEnd || undefined,
        meeting_id: filterMeetingId || undefined,
        type: filterType !== '全部' ? filterType : undefined,
        ...params,
      };
      const data = await archiveAPI.getHistoryMaterials(queryParams);
      setFiles(data);
    } catch (err: any) {
      setError('加载历史材料失败: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  }

  function handleSearch() {
    loadMaterials();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      handleSearch();
    }
  }

  async function handleExport() {
    alert('导出功能 - 数据将从当前搜索结果中导出');
    // API doesn't have a dedicated export for history materials, could be implemented
  }

  const fileTypes = Array.from(new Set(files.map((f) => f.file_type || f.type || ''))).filter(Boolean);

  const columns: Column<FileItem>[] = [
    {
      key: 'name', title: '文件名', dataIndex: 'original_name',
      render: (v: string, record: FileItem) => {
        const fileName = v || record.name;
        const fileType = record.file_type || record.type || '';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={fileType === 'pdf' ? '#DC2626' : '#16A34A'} strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span style={{ fontWeight: 500 }}>{fileName}</span>
          </div>
        );
      },
    },
    {
      key: 'type', title: '类型', dataIndex: 'file_type',
      render: (v: string, record: FileItem) => {
        const t = (v || record.type || '').toUpperCase();
        return <span style={{ padding: '2px 10px', background: 'var(--color-muted)', borderRadius: '10px', fontSize: '11px', fontWeight: 500 }}>{t}</span>;
      },
    },
    {
      key: 'upload_date', title: '上传日期', dataIndex: 'upload_date',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v || '-'}</span>,
    },
    {
      key: 'category', title: '关联会议/分类', dataIndex: 'category',
      render: (v: string, record: any) => {
        const display = v || record.meeting_name || record.meeting_id || '-';
        return <span style={{ fontSize: '13px' }}>{display}</span>;
      },
    },
    {
      key: 'size', title: '大小', dataIndex: 'size',
      render: (v: number) => {
        const sizeStr = v ? (v > 1024 * 1024 ? `${(v / (1024 * 1024)).toFixed(1)} MB` : `${(v / 1024).toFixed(1)} KB`) : '-';
        return <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{sizeStr}</span>;
      },
    },
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>历史材料</h2>
        <ActionButton variant="secondary" size="md" onClick={handleExport}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          导出
        </ActionButton>
      </div>

      {error && (
        <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.08)', color: 'var(--color-destructive)', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', border: '1px solid rgba(220,38,38,0.2)' }}>
          {error}
        </div>
      )}

      {/* Filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          placeholder="搜索文件名..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{ ...inputStyle, flex: 1, maxWidth: '220px' }}
          onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
        />
        <select value={filterType} onChange={(e) => { setFilterType(e.target.value); }} style={inputStyle}>
          <option value="全部">全部类型</option>
          {fileTypes.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select value={filterMeetingId} onChange={(e) => setFilterMeetingId(Number(e.target.value))} style={inputStyle}>
          <option value={0}>全部会议</option>
          {meetings.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <input type="date" value={dateStart} onChange={(e) => setDateStart(e.target.value)}
          style={{ ...inputStyle, width: '140px' }} placeholder="开始日期" />
        <span style={{ color: 'var(--color-secondary)', fontSize: '13px' }}>-</span>
        <input type="date" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)}
          style={{ ...inputStyle, width: '140px' }} placeholder="结束日期" />
        <ActionButton variant="primary" size="md" onClick={handleSearch}>
          搜索
        </ActionButton>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      )}

      {!loading && (
        <>
          {files.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px', color: 'var(--color-secondary)', fontSize: '14px' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#CBD5E1" strokeWidth="1"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <div style={{ marginTop: '12px' }}>暂无历史材料数据</div>
            </div>
          ) : (
            <DataTable columns={columns} data={files} rowKey="id" />
          )}
        </>
      )}
    </div>
  );
};

export default HistoryMaterial;
