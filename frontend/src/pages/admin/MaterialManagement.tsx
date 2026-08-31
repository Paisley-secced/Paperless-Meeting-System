import React, { useState, useEffect, useCallback, useRef } from 'react';
import ActionButton from '../../components/ActionButton';
import { meetingsAPI, materialsAPI, Meeting, AgendaItem, FileItem } from '../../services/api';

interface DisplayAgenda extends AgendaItem {
  files?: FileItem[];
}

const MaterialManagement: React.FC = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);
  const [agendaItems, setAgendaItems] = useState<DisplayAgenda[]>([]);
  const [selectedAgenda, setSelectedAgenda] = useState<DisplayAgenda | null>(null);
  const [agendaFiles, setAgendaFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [showAddAgendaModal, setShowAddAgendaModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state for add agenda
  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState('议程议题');
  // ========== 新增：部门分组测评自定义配置 ==========
interface VoteTableConfig {
  rows: string[];
  columns: string[];
  max_excellent: number;
}

const [voteConfig, setVoteConfig] = useState<VoteTableConfig>({
  rows: ['部门A', '部门B', '部门C'],
  columns: ['优秀', '一般', '差'],
  max_excellent: 1
});
const [showPreviewModal, setShowPreviewModal] = useState(false);
const [previewData, setPreviewData] = useState<any>(null);

const addRow = () => {
  const name = window.prompt('请输入评价对象名称（例如：营销部）：');
  if (name !== null && name.trim() !== '') {
    setVoteConfig(prev => ({
      ...prev,
      rows: [...prev.rows, name.trim()]
    }));
  }
};

const removeRow = (index: number) => {
  if (voteConfig.rows.length <= 2) {
    alert('至少保留2个评价对象');
    return;
  }
  setVoteConfig(prev => ({
    ...prev,
    rows: prev.rows.filter((_, i) => i !== index)
  }));
};

const updateRow = (index: number, value: string) => {
  setVoteConfig(prev => ({
    ...prev,
    rows: prev.rows.map((row, i) => i === index ? value : row)
  }));
};

const addColumn = () => {
  const name = window.prompt('请输入评分项名称（例如：优秀、良好、合格）：');
  if (name !== null && name.trim() !== '') {
    setVoteConfig(prev => ({
      ...prev,
      columns: [...prev.columns, name.trim()]
    }));
  }
};

const removeColumn = (index: number) => {
  if (voteConfig.columns.length <= 2) {
    alert('至少保留2个评分项');
    return;
  }
  setVoteConfig(prev => ({
    ...prev,
    columns: prev.columns.filter((_, i) => i !== index)
  }));
};

const updateColumn = (index: number, value: string) => {
  setVoteConfig(prev => ({
    ...prev,
    columns: prev.columns.map((col, i) => i === index ? value : col)
  }));
};

const handlePreview = () => {
  setPreviewData({
    rows: voteConfig.rows,
    columns: voteConfig.columns,
    max_excellent: voteConfig.max_excellent,
  });
  setShowPreviewModal(true);
};

  // Load meetings
  useEffect(() => {
    meetingsAPI.list().then((data) => {
      setMeetings(data);
      const savedMeetingId = sessionStorage.getItem('admin_selected_meeting_id');
      if (savedMeetingId) {
        const id = parseInt(savedMeetingId, 10);
        if (!isNaN(id) && data.some((m) => m.id === id)) {
          setSelectedMeetingId(id);
          return;
        }
      }
      if (data.length > 0) {
        setSelectedMeetingId(data[0].id);
      }
    }).catch((err) => {
      setMessage('加载会议列表失败: ' + (err.message || '未知错误'));
    });
  }, []);

  // Load agendas for selected meeting
  const loadAgendas = useCallback(async (meetingId: number) => {
    setLoading(true);
    try {
      const data = await materialsAPI.listAgendas(meetingId);
      setAgendaItems(data);
      if (data.length > 0) {
        setSelectedAgenda(data[0]);
      } else {
        setSelectedAgenda(null);
        setAgendaFiles([]);
      }
    } catch (err: any) {
      setMessage('加载议程列表失败: ' + (err.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedMeetingId) {
      loadAgendas(selectedMeetingId);
    }
  }, [selectedMeetingId, loadAgendas]);

  // Load files for selected agenda
  const loadAgendaFiles = useCallback(async (agendaId: number) => {
    try {
      const data = await materialsAPI.listAgendaFiles(agendaId);
      setAgendaFiles(data);
    } catch (err: any) {
      setMessage('加载文件列表失败: ' + (err.message || '未知错误'));
    }
  }, []);

  useEffect(() => {
    if (selectedAgenda) {
      loadAgendaFiles(selectedAgenda.id);
    } else {
      setAgendaFiles([]);
    }
  }, [selectedAgenda, loadAgendaFiles]);

  const handleMeetingChange = (meetingId: number) => {
    setSelectedMeetingId(meetingId);
    sessionStorage.setItem('admin_selected_meeting_id', String(meetingId));
    setSelectedAgenda(null);
    setAgendaFiles([]);
  };

  const handleAddAgenda = async () => {
    if (!selectedMeetingId || !formTitle.trim()) {
      setMessage('议程标题为必填项');
      return;
    }
    try {
      // 获取当前议程列表，计算下一个 order 值
      const currentAgendas = await materialsAPI.listAgendas(selectedMeetingId);
      const nextOrder = currentAgendas.length + 1;

      // 构建 config
let config = {};
if (formType === '部门分组测评') {
  config = {
    rows: voteConfig.rows,
    columns: voteConfig.columns,
    max_excellent: voteConfig.max_excellent,
  };
}
// 如果还有其他类型需要配置（如差额评选），可在此扩展

      await materialsAPI.createAgenda(selectedMeetingId, {
       title: formTitle.trim(),
       type: formType,
       order: nextOrder,
       config: config,  // 将 config 传入
      });

      setShowAddAgendaModal(false);
      setFormTitle('');
      setFormType('议程议题');
      setMessage('议程添加成功');
      loadAgendas(selectedMeetingId);
    } catch (err: any) {
      setMessage('添加议程失败: ' + (err.message || '未知错误'));
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedAgenda) return;
    try {
      await materialsAPI.uploadAgendaFile(selectedAgenda.id, file);
      setMessage('文件上传成功');
      loadAgendaFiles(selectedAgenda.id);
    } catch (err: any) {
      setMessage('文件上传失败: ' + (err.message || '未知错误'));
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDeleteFile = async (file: FileItem) => {
    if (!selectedAgenda) return;
    if (!window.confirm(`确定要删除文件 "${file.original_name || file.name}" 吗？`)) return;
    try {
      await materialsAPI.removeAgendaFile(selectedAgenda.id, file.id);
      setMessage('文件已删除');
      loadAgendaFiles(selectedAgenda.id);
    } catch (err: any) {
      setMessage('删除文件失败: ' + (err.message || '未知错误'));
    }
  };

  const handleDeleteAgenda = async (agenda: DisplayAgenda) => {
    if (!window.confirm(`确定要删除议程 "${agenda.title}" 吗？`)) return;
    try {
      await materialsAPI.deleteAgenda(agenda.id);
      setMessage('议程已删除');
      if (selectedMeetingId) loadAgendas(selectedMeetingId);
    } catch (err: any) {
      setMessage('删除议程失败: ' + (err.message || '未知错误'));
    }
  };

  const handleBatchDistribute = async () => {
    if (!selectedMeetingId) return;
    try {
      const fileIds = agendaFiles.map((f) => f.id);
      if (fileIds.length === 0) {
        setMessage('当前议程下没有可下发的文件');
        return;
      }
      await materialsAPI.batchDistribute(selectedMeetingId, fileIds, []);
      setMessage('批量下发成功');
    } catch (err: any) {
      setMessage('批量下发失败: ' + (err.message || '未知错误'));
    }
  };

  const handleDestroy = async () => {
    if (!selectedMeetingId) return;
    if (!window.confirm('确定要一键销毁所有材料吗？此操作不可恢复。')) return;
    try {
      await materialsAPI.destroyFiles(selectedMeetingId, 'all');
      setMessage('材料已销毁');
      loadAgendas(selectedMeetingId);
    } catch (err: any) {
      setMessage('销毁材料失败: ' + (err.message || '未知错误'));
    }
  };

  const typeBadgeColors: Record<string, string> = {
    '签到': '#16A34A', '议程议题': '#0369A1', '汇报发言': '#D97706', '语音播报': '#7C3AED',
    '逐项表决': '#DC2626', '批量表决': '#EA580C', '部门分组测评': '#0891B2', '差额评选': '#2563EB',
    '评审评分': '#4F46E5', '人事专题': '#DB2777', '宣誓标语': '#9333EA',
  };

  const containerStyle: React.CSSProperties = {
    background: '#FFFFFF', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-lg)', padding: '20px',
  };

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none',
  };

  const formatSize = (size: number): string => {
    if (size >= 1024 * 1024) return (size / (1024 * 1024)).toFixed(1) + 'MB';
    if (size >= 1024) return (size / 1024).toFixed(1) + 'KB';
    return size + 'B';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>材料与议程管理</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <ActionButton variant="secondary" size="md" onClick={handleBatchDistribute} disabled={!selectedMeetingId || agendaFiles.length === 0}>批量下发</ActionButton>
          <ActionButton variant="danger" size="md" onClick={handleDestroy} disabled={!selectedMeetingId}>一键销毁</ActionButton>
        </div>
      </div>

      {message && (
        <div style={{
          padding: '10px 16px', marginBottom: '16px', borderRadius: 'var(--radius-sm)',
          fontSize: '13px', background: 'var(--color-background)', border: '1px solid var(--color-border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span>{message}</span>
          <button onClick={() => setMessage(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '14px', color: 'var(--color-secondary)' }}>x</button>
        </div>
      )}

      {/* Meeting selector */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', alignItems: 'center' }}>
        <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-secondary)', whiteSpace: 'nowrap' }}>选择会议：</label>
        <select
          value={selectedMeetingId || ''}
          onChange={(e) => handleMeetingChange(Number(e.target.value))}
          style={{ ...inputStyle, background: '#FFF', minWidth: '280px' }}
        >
          {meetings.length === 0 && <option value="">暂无会议</option>}
          {meetings.map((m) => (
            <option key={m.id} value={m.id}>{m.name} ({m.date})</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '420px 1fr', gap: '20px' }}>
          {/* Left: Agenda items */}
          <div style={containerStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600 }}>议程列表</h3>
              <ActionButton variant="primary" size="sm" onClick={() => setShowAddAgendaModal(true)} disabled={!selectedMeetingId}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                添加议程
              </ActionButton>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {agendaItems.sort((a, b) => a.order - b.order).map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedAgenda(item)}
                  style={{
                    padding: '14px 16px', borderRadius: 'var(--radius-md)',
                    border: `1px solid ${selectedAgenda?.id === item.id ? 'var(--color-accent)' : 'var(--color-border)'}`,
                    background: selectedAgenda?.id === item.id ? 'rgba(3,105,161,0.04)' : '#FFF',
                    cursor: 'pointer', transition: 'all var(--transition-fast)',
                    display: 'flex', gap: '12px', alignItems: 'flex-start',
                  }}
                >
                  <span style={{
                    display: 'inline-block', padding: '2px 10px', borderRadius: '12px',
                    fontSize: '11px', fontWeight: 600, color: '#FFF',
                    background: typeBadgeColors[item.type] || '#64748B',
                    whiteSpace: 'nowrap', marginTop: '1px',
                  }}>
                    {item.type}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '6px' }}>{item.title}</div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={(e) => { e.stopPropagation(); handleDeleteAgenda(item); }}
                        style={{
                          padding: '2px 10px', fontSize: '11px', border: '1px solid var(--color-border)',
                          borderRadius: 'var(--radius-sm)', background: '#FFF', cursor: 'pointer',
                          color: 'var(--color-destructive)', transition: 'all var(--transition-fast)',
                        }}
                        onMouseEnter={(e2) => { e2.currentTarget.style.borderColor = 'var(--color-destructive)'; }}
                        onMouseLeave={(e2) => { e2.currentTarget.style.borderColor = 'var(--color-border)'; }}
                      >删除议程</button>
                    </div>
                  </div>
                </div>
              ))}
              {agendaItems.length === 0 && (
                <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--color-secondary)', fontSize: '13px' }}>
                  暂无议程，请添加
                </div>
              )}
            </div>
          </div>

          {/* Right: Files for selected agenda */}
          <div style={containerStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600 }}>
                {selectedAgenda ? `材料 - ${selectedAgenda.title}` : '文件列表'}
              </h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  style={{ display: 'none' }}
                  onChange={handleUploadFile}
                />
                <ActionButton variant="primary" size="sm" onClick={() => fileInputRef.current?.click()} disabled={!selectedAgenda}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  上传文件
                </ActionButton>
              </div>
            </div>

            <div style={{ overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: 'var(--color-background)', borderBottom: '1px solid var(--color-border)' }}>
                    {['文件名', '类型', '大小', '上传日期', '上传者', '操作'].map((h) => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--color-secondary)', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {agendaFiles.map((f) => (
                    <tr key={f.id} style={{ borderBottom: '1px solid var(--color-border)' }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-background)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                          <span style={{ fontWeight: 500 }}>{f.original_name || f.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ padding: '1px 8px', background: 'var(--color-muted)', borderRadius: '10px', fontSize: '11px' }}>{(f.file_type || f.type || 'file').toUpperCase()}</span>
                      </td>
                      <td style={{ padding: '12px 14px', color: 'var(--color-secondary)' }}>{formatSize(f.size)}</td>
                      <td style={{ padding: '12px 14px', color: 'var(--color-secondary)' }}>{f.upload_date || '-'}</td>
                      <td style={{ padding: '12px 14px' }}>{f.uploader || '-'}</td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <ActionButton variant="ghost" size="sm" onClick={() => handleDeleteFile(f)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {agendaFiles.length === 0 && (
                    <tr><td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>暂无文件</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add Agenda Modal */}
      {/* 预览弹窗 */}
{showPreviewModal && previewData && (
  <div style={{
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000,
  }} onClick={() => setShowPreviewModal(false)}>
    <div style={{
      background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px',
      width: '90%', maxWidth: '700px', maxHeight: '80vh', overflow: 'auto',
    }} onClick={(e) => e.stopPropagation()}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600 }}>投票界面预览</h3>
        <button onClick={() => setShowPreviewModal(false)} style={{ border: 'none', background: 'transparent', fontSize: '24px', cursor: 'pointer', color: 'var(--color-secondary)' }}>×</button>
      </div>
      <div style={{ fontSize: '13px', color: 'var(--color-secondary)', marginBottom: '12px' }}>
        优秀最多可选 <strong style={{ color: '#8B5CF6' }}>{previewData.max_excellent}</strong> 人
      </div>
      <div style={{ overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', border: '1px solid var(--color-border)' }}>
          <thead>
            <tr style={{ background: '#F8F5FF' }}>
              <th style={{ padding: '10px 14px', border: '1px solid var(--color-border)', textAlign: 'left', fontWeight: 600 }}>评价对象</th>
              {previewData.columns.map((col: string, idx: number) => (
                <th key={idx} style={{ padding: '10px 14px', border: '1px solid var(--color-border)', textAlign: 'center', fontWeight: 600 }}>
                  {col}
                  {col === '优秀' && <span style={{ fontSize: '11px', color: '#8B5CF6', display: 'block' }}>(最多{previewData.max_excellent}人)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {previewData.rows.map((row: string, idx: number) => (
              <tr key={idx}>
                <td style={{ padding: '10px 14px', border: '1px solid var(--color-border)', fontWeight: 500 }}>{row}</td>
                {previewData.columns.map((col: string, colIdx: number) => (
                  <td key={colIdx} style={{ padding: '10px 14px', border: '1px solid var(--color-border)', textAlign: 'center' }}>
                    <span style={{ display: 'inline-block', width: '20px', height: '20px', borderRadius: '50%', border: '2px solid var(--color-border)', cursor: 'pointer' }}></span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '12px', color: 'var(--color-secondary)' }}>
        <span style={{ display: 'inline-block', width: '20px', height: '20px', borderRadius: '50%', border: '2px solid #8B5CF6', background: '#8B5CF6', marginRight: '6px', verticalAlign: 'middle' }}></span>
        已选 · 点击单元格切换选择（每行仅选一项）
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
        <ActionButton variant="primary" onClick={() => setShowPreviewModal(false)}>关闭预览</ActionButton>
      </div>
    </div>
  </div>
)}
      {showAddAgendaModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowAddAgendaModal(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '480px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>添加议程</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>议程标题</label>
                <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="请输入议程标题" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>议程类型</label>
                <select style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formType} onChange={(e) => setFormType(e.target.value)}>
                  <option>签到</option><option>议程议题</option><option>汇报发言</option><option>语音播报</option>
                  <option>逐项表决</option><option>批量表决</option><option>部门分组测评</option><option>差额评选</option>
                  <option>评审评分</option><option>人事专题</option><option>宣誓标语</option>
                </select>
                {/* 部门分组测评自定义配置面板 */}
{formType === '部门分组测评' && (
  <div style={{
    border: '2px solid #8B5CF6',
    borderRadius: 'var(--radius-md)',
    padding: '16px',
    background: '#F8F5FF',
    marginTop: '8px',
  }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
      <span style={{ fontSize: '14px', fontWeight: 600, color: '#7C3AED' }}>📊 自定义投票配置</span>
      <ActionButton variant="primary" size="sm" onClick={handlePreview}>预览投票界面</ActionButton>
    </div>

    {/* 行配置 */}
    <div style={{ marginBottom: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-secondary)' }}>评价对象（行）</span>
        <ActionButton variant="secondary" size="sm" onClick={addRow}>+ 添加行</ActionButton>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {voteConfig.rows.map((row, index) => (
          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#FFF', padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
            <input
              value={row}
              onChange={(e) => updateRow(index, e.target.value)}
              style={{ width: '100px', padding: '4px 6px', fontSize: '12px', border: 'none', outline: 'none', background: 'transparent' }}
            />
            <button onClick={() => removeRow(index)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#DC2626', fontSize: '14px' }}>×</button>
          </div>
        ))}
      </div>
    </div>

    {/* 列配置 */}
    <div style={{ marginBottom: '12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-secondary)' }}>评分项（列）</span>
        <ActionButton variant="secondary" size="sm" onClick={addColumn}>+ 添加列</ActionButton>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
        {voteConfig.columns.map((col, index) => (
          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#FFF', padding: '4px 8px', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
            <input
              value={col}
              onChange={(e) => updateColumn(index, e.target.value)}
              style={{ width: '80px', padding: '4px 6px', fontSize: '12px', border: 'none', outline: 'none', background: 'transparent' }}
            />
            <button onClick={() => removeColumn(index)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#DC2626', fontSize: '14px' }}>×</button>
          </div>
        ))}
      </div>
    </div>

    {/* 优秀人数上限 */}
    <div>
      <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-secondary)', display: 'block', marginBottom: '4px' }}>
        优秀最多可选人数
      </label>
      <input
        type="number"
        min="1"
        max={voteConfig.rows.length}
        value={voteConfig.max_excellent}
        onChange={(e) => setVoteConfig(prev => ({ ...prev, max_excellent: Math.max(1, parseInt(e.target.value) || 1) }))}
        style={{ width: '80px', padding: '4px 8px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: '4px', outline: 'none' }}
      />
      <span style={{ fontSize: '12px', color: 'var(--color-secondary)', marginLeft: '8px' }}>
        （共 {voteConfig.rows.length} 个评价对象）
      </span>
    </div>
  </div>
)}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowAddAgendaModal(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleAddAgenda}>确认添加</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MaterialManagement;