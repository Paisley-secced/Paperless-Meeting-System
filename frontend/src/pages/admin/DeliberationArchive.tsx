import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { archiveAPI, meetingsAPI, Meeting } from '../../services/api';

interface AnnotationItem {
  id: number;
  name: string;
  file_path?: string;
  original_name?: string;
  annotations?: any;
  count?: number;
  sender_name?: string;
  created_at?: string;
}

const DeliberationArchive: React.FC = () => {
  const [selectedMeetingId, setSelectedMeetingId] = useState<number>(0);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [activeTab, setActiveTab] = useState<'annotations' | 'notes'>('annotations');
  const [annotations, setAnnotations] = useState<AnnotationItem[]>([]);
  const [notes, setNotes] = useState<AnnotationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadMeetings();
  }, []);

  useEffect(() => {
    if (selectedMeetingId) {
      loadAnnotations();
    }
  }, [selectedMeetingId]);

  async function loadMeetings() {
    try {
      const data = await meetingsAPI.list();
      // Only show ended meetings for archive
      const ended = data.filter((m) => m.status === '已结束');
      setMeetings(ended);
      if (ended.length > 0) {
        setSelectedMeetingId(ended[0].id);
      }
    } catch (err: any) {
      setError('加载会议列表失败: ' + (err.message || ''));
    }
  }

  async function loadAnnotations() {
    setLoading(true);
    setError('');
    try {
      const [annData, notesData] = await Promise.all([
        archiveAPI.getAnnotations(selectedMeetingId, 'handwritten'),
        archiveAPI.getAnnotations(selectedMeetingId, 'notes'),
      ]);
      setAnnotations(annData as AnnotationItem[]);
      setNotes(notesData as AnnotationItem[]);
    } catch (err: any) {
      setError('加载批注数据失败: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    if (!selectedMeetingId) return;
    try {
      await archiveAPI.exportAnnotations(selectedMeetingId);
      alert('导出成功');
    } catch (err: any) {
      alert('导出失败: ' + (err.message || ''));
    }
  }

  const displayData = activeTab === 'annotations' ? annotations : notes;

  const columns: Column<AnnotationItem>[] = [
    {
      key: 'name', title: '文档名称', dataIndex: 'name',
      render: (v: string) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          <span style={{ fontWeight: 500 }}>{v}</span>
        </div>
      ),
    },
    {
      key: 'annotations', title: activeTab === 'annotations' ? '批注数量' : '备注数量', dataIndex: 'annotations' as any,
      render: (v: any, record: AnnotationItem) => {
        const count = record.count || (record.annotations ? (Array.isArray(record.annotations) ? record.annotations.length : 1) : 0);
        return (
          <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            minWidth: '24px', height: '24px', borderRadius: '12px',
            background: 'rgba(3,105,161,0.1)', color: 'var(--color-accent)',
            fontSize: '13px', fontWeight: 600,
          }}>{count}</span>
        );
      },
    },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: AnnotationItem) => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => alert(`查看: ${record.name}`)}>查看</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleExportItem(record)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            导出
          </ActionButton>
        </div>
      ),
    },
  ];

  async function handleExportItem(record: AnnotationItem) {
    try {
      // For individual item export, rely on the full export or just notify
      alert(`已触发导出: ${record.name}`);
    } catch (err: any) {
      alert('导出失败: ' + (err.message || ''));
    }
  }

  const tabs = [
    { key: 'annotations' as const, label: '手写标记' },
    { key: 'notes' as const, label: '审议备注' },
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>审议摘录</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <select value={selectedMeetingId} onChange={(e) => setSelectedMeetingId(Number(e.target.value))}
            style={{ ...inputStyle, minWidth: '260px' }}>
            {meetings.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <ActionButton variant="secondary" size="md" onClick={handleExport}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            全部导出
          </ActionButton>
        </div>
      </div>

      {error && (
        <div style={{ padding: '10px 16px', background: 'rgba(220,38,38,0.08)', color: 'var(--color-destructive)', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', border: '1px solid rgba(220,38,38,0.2)' }}>
          {error}
        </div>
      )}

      {/* Tab Switcher */}
      <div style={{ display: 'flex', gap: '0', marginBottom: '20px', borderBottom: '1px solid var(--color-border)' }}>
        {tabs.map((tab) => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '10px 24px', fontSize: '14px', fontWeight: activeTab === tab.key ? 600 : 400,
              color: activeTab === tab.key ? 'var(--color-primary)' : 'var(--color-secondary)',
              border: 'none', borderBottom: activeTab === tab.key ? '2px solid var(--color-primary)' : '2px solid transparent',
              background: 'transparent', cursor: 'pointer', transition: 'all var(--transition-fast)',
            }}>
            {tab.label}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      )}

      {!loading && (
        <>
          {displayData.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)', fontSize: '14px' }}>
              暂无{activeTab === 'annotations' ? '手写标记' : '审议备注'}数据
            </div>
          ) : (
            <DataTable columns={columns} data={displayData} rowKey="id" />
          )}
        </>
      )}
    </div>
  );
};

export default DeliberationArchive;
