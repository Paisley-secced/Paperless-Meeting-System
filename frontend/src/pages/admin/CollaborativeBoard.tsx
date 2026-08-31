import React, { useState, useEffect, useRef } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { toolsAPI, Whiteboard } from '../../services/api';

const CollaborativeBoard: React.FC = () => {
  const [boards, setBoards] = useState<Whiteboard[]>([]);
  const [searchText, setSearchText] = useState('');
  const [filterYear, setFilterYear] = useState('全部');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadYear, setUploadYear] = useState('2026');
  const [uploadIcon, setUploadIcon] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [inviteBoardId, setInviteBoardId] = useState<number | null>(null);
  const [invitePersonIds, setInvitePersonIds] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadBoards = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: any = { title: searchText || undefined };
      if (filterYear !== '全部') params.year = filterYear;
      const data = await toolsAPI.listWhiteboards(params);
      setBoards(data);
    } catch (e: any) {
      setError('加载白板列表失败: ' + (e.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoards();
  }, [filterYear]);

  const handleSearch = () => {
    loadBoards();
  };

  const handleUpload = async () => {
    if (!selectedFile || !uploadTitle.trim()) {
      alert('请选择文件并输入标题');
      return;
    }
    try {
      setError(null);
      await toolsAPI.uploadWhiteboard(uploadTitle.trim(), selectedFile, uploadIcon || undefined, uploadYear !== '全部' ? uploadYear : undefined);
      setShowUpload(false);
      setSelectedFile(null);
      setUploadTitle('');
      await loadBoards();
    } catch (e: any) {
      setError('上传白板失败: ' + (e.message || '未知错误'));
    }
  };

  const handleInvite = async () => {
    if (!inviteBoardId || !invitePersonIds.trim()) return;
    try {
      setError(null);
      const ids = invitePersonIds.split(',').map((s) => parseInt(s.trim())).filter((n) => !isNaN(n));
      await toolsAPI.inviteWhiteboard(inviteBoardId, ids);
      setShowInvite(false);
      setInviteBoardId(null);
      setInvitePersonIds('');
    } catch (e: any) {
      setError('邀请协作失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该白板吗？')) return;
    try {
      setError(null);
      await toolsAPI.deleteWhiteboard(id);
      await loadBoards();
    } catch (e: any) {
      setError('删除白板失败: ' + (e.message || '未知错误'));
    }
  };

  const statusColors: Record<string, string> = {
    '协作中': '#16A34A', '已结束': '#64748B', '未开始': '#D97706',
  };

  const columns: Column<Whiteboard>[] = [
    {
      key: 'title', title: '白板标题', dataIndex: 'title',
      render: (v: string) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="1.5"><rect x="2" y="2" width="20" height="20" rx="3"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>
          <span style={{ fontWeight: 500 }}>{v}</span>
        </div>
      ),
    },
    {
      key: 'original_name', title: '附件', dataIndex: 'original_name',
      render: (v: string) => <span style={{ fontSize: '12px', color: v ? 'var(--color-foreground)' : '#94A3B8' }}>{v || '-'}</span>,
    },
    {
      key: 'created_at', title: '创建时间', dataIndex: 'created_at',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v ? v.slice(0, 10) : '-'}</span>,
    },
    {
      key: 'year', title: '年份', dataIndex: 'year',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v || '-'}</span>,
    },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: Whiteboard) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => {
            setInviteBoardId(record.id);
            setShowInvite(true);
          }}>邀请协作</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleDelete(record.id)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
        </div>
      ),
    },
  ];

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
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>协作白板</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{
            border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
            display: 'flex', overflow: 'hidden',
          }}>
            <button onClick={() => setViewMode('grid')} style={{
              padding: '6px 12px', border: 'none', borderRight: '1px solid var(--color-border)',
              background: viewMode === 'grid' ? 'var(--color-primary)' : '#FFF',
              color: viewMode === 'grid' ? '#FFF' : 'var(--color-secondary)',
              cursor: 'pointer', fontSize: '12px',
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
            </button>
            <button onClick={() => setViewMode('list')} style={{
              padding: '6px 12px', border: 'none',
              background: viewMode === 'list' ? 'var(--color-primary)' : '#FFF',
              color: viewMode === 'list' ? '#FFF' : 'var(--color-secondary)',
              cursor: 'pointer', fontSize: '12px',
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            style={{ display: 'none' }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                setSelectedFile(file);
                setShowUpload(true);
              }
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
          />
          <ActionButton variant="primary" size="md" onClick={() => fileInputRef.current?.click()}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            上传白板
          </ActionButton>
        </div>
      </div>

      {error && (
        <div style={{
          padding: '10px 16px', marginBottom: '16px', background: 'rgba(220,38,38,0.08)',
          border: '1px solid rgba(220,38,38,0.3)', borderRadius: 'var(--radius-sm)', color: 'var(--color-destructive)', fontSize: '13px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span>{error}</span>
          <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: '16px' }}>&times;</button>
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <input
          placeholder="搜索白板标题/附件..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
          style={{ ...inputStyle, flex: 1, maxWidth: '300px' }}
          onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
        />
        <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} style={inputStyle}>
          <option value="全部">全部年份</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
          <option value="2024">2024</option>
        </select>
        <ActionButton variant="primary" size="md" onClick={handleSearch}>搜索</ActionButton>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      ) : viewMode === 'grid' ? (
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px',
        }}>
          {boards.map((board) => (
            <div key={board.id} style={{
              ...cardStyle, cursor: 'pointer', transition: 'all var(--transition-fast)',
            }}
              onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; e.currentTarget.style.borderColor = 'var(--color-accent)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'var(--color-border)'; }}
            >
              <div style={{ display: 'flex', gap: '12px', marginBottom: '14px' }}>
                <div style={{
                  width: '44px', height: '44px', borderRadius: 'var(--radius-md)',
                  background: board.icon ? `${board.icon}18` : 'rgba(3,105,161,0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={board.icon || 'var(--color-accent)'} strokeWidth="1.5"><rect x="2" y="2" width="20" height="20" rx="3"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{board.title}</div>
                  <div style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>{board.created_at ? board.created_at.slice(0, 10) : '-'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{
                  padding: '2px 10px', borderRadius: '12px', fontSize: '11px',
                  color: 'var(--color-accent)', background: 'rgba(3,105,161,0.08)',
                  fontWeight: 500,
                }}>{board.year || '-'}</span>
                <span style={{ fontSize: '11px', color: board.original_name ? 'var(--color-accent)' : '#94A3B8' }}>
                  {board.original_name && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ verticalAlign: 'middle', marginRight: '2px' }}><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>
                  )}
                  {board.original_name || '-'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <ActionButton variant="ghost" size="sm" onClick={() => { setInviteBoardId(board.id); setShowInvite(true); }}>邀请协作</ActionButton>
                <ActionButton variant="ghost" size="sm" onClick={() => { handleDelete(board.id); }} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable columns={columns} data={boards} rowKey="id" />
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowUpload(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>上传白板</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>文件</label>
                <div style={{ padding: '8px 12px', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>{selectedFile?.name || '-'}</div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>标题 <span style={{ color: 'var(--color-destructive)' }}>*</span></label>
                <input value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)} style={{ ...inputStyle, width: '100%' }} placeholder="请输入白板标题" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>图标颜色</label>
                  <input value={uploadIcon} onChange={(e) => setUploadIcon(e.target.value)} style={{ ...inputStyle, width: '100%' }} placeholder="例: #0369A1" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>年份</label>
                  <select value={uploadYear} onChange={(e) => setUploadYear(e.target.value)} style={{ ...inputStyle, width: '100%' }}>
                    <option value="全部">不限</option>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                  </select>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowUpload(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleUpload}>确认上传</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {showInvite && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowInvite(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>邀请协作</h3>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>人员ID（逗号分隔）</label>
              <input value={invitePersonIds} onChange={(e) => setInvitePersonIds(e.target.value)} style={{ ...inputStyle, width: '100%' }} placeholder="例: 1,2,3" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
              <ActionButton variant="secondary" onClick={() => setShowInvite(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleInvite}>确认邀请</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollaborativeBoard;
