import React, { useState, useEffect, useRef } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { libraryAPI, Folder as ApiFolder, FileItem as ApiFileItem, meetingsAPI, Meeting } from '../../services/api';

interface LocalFolder {
  id: number;
  name: string;
  parent_id?: number;
  year?: string;
  file_count?: number;
}

interface LocalFile {
  id: number;
  name: string;
  original_name?: string;
  size: number;
  type: string;
  folder_id?: number;
  category?: string;
  uploader: string;
  upload_date: string;
  file_type?: string;
  annotations_count?: number;
}

const LibraryManagement: React.FC = () => {
  const [folders, setFolders] = useState<LocalFolder[]>([]);
  const [files, setFiles] = useState<LocalFile[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<LocalFolder | null>(null);
  const [searchText, setSearchText] = useState('');
  const [filterYear, setFilterYear] = useState('全部');
  const [showAddFolder, setShowAddFolder] = useState(false);
  const [editFolderId, setEditFolderId] = useState<number | null>(null);
  const [editFolderName, setEditFolderName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showDistribute, setShowDistribute] = useState(false);
  const [distributeFileId, setDistributeFileId] = useState<number | null>(null);
  const [personIds, setPersonIds] = useState('');
  const [meetingId, setMeetingId] = useState('');
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [showAnnotations, setShowAnnotations] = useState(false);
  const [annotationsData, setAnnotationsData] = useState<any[]>([]);
  const [annotationFileId, setAnnotationFileId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFolders = async () => {
    try {
      setError(null);
      const data = await libraryAPI.listFolders();
      setFolders(data);
      if (data.length > 0 && !selectedFolder) {
        setSelectedFolder(data[0]);
      }
    } catch (e: any) {
      setError('加载文件夹失败: ' + (e.message || '未知错误'));
    }
  };

  const loadFiles = async (folderId?: number) => {
    try {
      setLoading(true);
      setError(null);
      const params: any = {};
      if (folderId) params.folder_id = folderId;
      if (filterYear !== '全部') params.year = filterYear;
      const data = await libraryAPI.listFiles(params);
      setFiles(data);
    } catch (e: any) {
      setError('加载文件失败: ' + (e.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  const loadMeetings = async () => {
    try {
      const data = await meetingsAPI.list();
      setMeetings(data);
    } catch {}
  };

  useEffect(() => {
    loadFolders();
    loadMeetings();
  }, []);

  useEffect(() => {
    if (selectedFolder) {
      loadFiles(selectedFolder.id);
    } else {
      loadFiles();
    }
  }, [selectedFolder, filterYear]);

  const handleCreateFolder = async () => {
  const input = document.getElementById('newFolderName') as HTMLInputElement;
  if (!input?.value.trim()) return;
  try {
    setError(null);
    await libraryAPI.createFolder({ 
      name: input.value.trim(), 
      year: filterYear !== '全部' ? parseInt(filterYear) : undefined 
    });
    setShowAddFolder(false);
    await loadFolders();
  } catch (e: any) {
    // 详细打印错误到控制台
    console.error('创建文件夹错误详情:', e);
    
    // 尝试提取具体错误信息
    let errorMsg = '未知错误';
    
    // 如果错误对象有 response（axios 返回的错误）
    if (e.response?.data) {
      const data = e.response.data;
      if (typeof data === 'string') {
        errorMsg = data;
      } else if (data.detail) {
        errorMsg = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      } else if (data.message) {
        errorMsg = data.message;
      } else {
        errorMsg = JSON.stringify(data);
      }
    } else if (e.message) {
      errorMsg = e.message;
    }
    
    setError('创建文件夹失败: ' + errorMsg);
  }
};

  const handleUpdateFolder = async (id: number) => {
    if (!editFolderName.trim()) return;
    try {
      setError(null);
      await libraryAPI.updateFolder(id, { name: editFolderName.trim() });
      setEditFolderId(null);
      await loadFolders();
    } catch (e: any) {
      setError('更新文件夹失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDeleteFolder = async (id: number) => {
    if (!confirm('确定要删除该文件夹吗？')) return;
    try {
      setError(null);
      await libraryAPI.deleteFolder(id);
      if (selectedFolder?.id === id) {
        setSelectedFolder(null);
      }
      await loadFolders();
      await loadFiles();
    } catch (e: any) {
      setError('删除文件夹失败: ' + (e.message || '未知错误'));
    }
  };

  const handleUploadFile = async () => {
    if (!selectedFile || !selectedFolder) {
      alert('请选择文件和文件夹');
      return;
    }
    try {
      setError(null);
      await libraryAPI.uploadFile(selectedFolder.id, selectedFile);
      setShowUpload(false);
      setSelectedFile(null);
      await loadFiles(selectedFolder.id);
    } catch (e: any) {
      setError('上传文件失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDeleteFile = async (fileId: number) => {
    if (!confirm('确定要删除该文件吗？')) return;
    try {
      setError(null);
      await libraryAPI.deleteFile(fileId);
      await loadFiles(selectedFolder?.id);
    } catch (e: any) {
      setError('删除文件失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDistribute = async () => {
    if (!distributeFileId || !personIds.trim() || !meetingId) {
      alert('请填写完整信息');
      return;
    }
    try {
      setError(null);
      const ids = personIds.split(',').map((s) => parseInt(s.trim())).filter((n) => !isNaN(n));
      await libraryAPI.distributeFile(distributeFileId, ids, parseInt(meetingId));
      setShowDistribute(false);
      setDistributeFileId(null);
      setPersonIds('');
      setMeetingId('');
    } catch (e: any) {
      setError('下发文件失败: ' + (e.message || '未知错误'));
    }
  };

  const handleViewAnnotations = async (fileId: number) => {
    try {
      setError(null);
      const data = await libraryAPI.getFileAnnotations(fileId);
      setAnnotationFileId(fileId);
      setAnnotationsData(data);
      setShowAnnotations(true);
    } catch (e: any) {
      setError('获取批注失败: ' + (e.message || '未知错误'));
    }
  };

  const handleExportAnnotations = async (fileId: number) => {
    try {
      setError(null);
      await libraryAPI.exportFileAnnotations(fileId);
      alert('批注已导出');
    } catch (e: any) {
      setError('导出批注失败: ' + (e.message || '未知错误'));
    }
  };

  const filteredFiles = files.filter((f) => {
    if (searchText && !(f.original_name || f.name)?.includes(searchText) && !f.name?.includes(searchText)) return false;
    return true;
  });

  const cardStyle: React.CSSProperties = {
    background: '#FFFFFF', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-lg)', padding: '20px',
  };

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
  };

  const getFileTypeIcon = (type: string) => {
    if (!type) return '#0369A1';
    const t = type.toLowerCase();
    if (t.includes('pdf')) return '#DC2626';
    if (t.includes('doc') || t.includes('docx') || t.includes('word')) return '#2563EB';
    if (t.includes('xls') || t.includes('xlsx') || t.includes('excel')) return '#16A34A';
    if (t.includes('ppt') || t.includes('pptx')) return '#D97706';
    if (t.includes('png') || t.includes('jpg') || t.includes('jpeg') || t.includes('gif') || t.includes('image')) return '#7C3AED';
    return '#0369A1';
  };

  const columns: Column<LocalFile>[] = [
    {
      key: 'name', title: '文件名', dataIndex: 'name',
      render: (_v: string, record: LocalFile) => {
        const displayName = record.original_name || record.name;
        const fileType = record.file_type || record.type || '';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={getFileTypeIcon(fileType)} strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span style={{ fontWeight: 500 }}>{displayName}</span>
          </div>
        );
      },
    },
    {
      key: 'category', title: '文件夹', dataIndex: 'category',
      render: (v: string) => <span style={{ padding: '2px 10px', background: 'var(--color-muted)', borderRadius: '10px', fontSize: '11px' }}>{v || '-'}</span>,
    },
    {
      key: 'size', title: '大小', dataIndex: 'size',
      render: (v: number) => {
        if (!v) return <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>-</span>;
        const kb = v / 1024;
        const mb = kb / 1024;
        const display = mb >= 1 ? `${mb.toFixed(1)} MB` : `${kb.toFixed(0)} KB`;
        return <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{display}</span>;
      },
    },
    { key: 'uploader', title: '上传者', dataIndex: 'uploader', render: (v: string) => <span>{v || '-'}</span> },
    {
      key: 'uploadDate', title: '上传时间', dataIndex: 'upload_date',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v || '-'}</span>,
    },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: LocalFile) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => handleViewAnnotations(record.id)}>查看批注</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => {
            setDistributeFileId(record.id);
            setShowDistribute(true);
          }}>下发</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleExportAnnotations(record.id)}>导出批注</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleDeleteFile(record.id)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>文库管理</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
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
            上传文件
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

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '20px' }}>
        {/* Left Sidebar: Folder Tree */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 600 }}>文件夹</h3>
            <ActionButton variant="primary" size="sm" onClick={() => setShowAddFolder(true)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </ActionButton>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div
              onClick={() => setSelectedFolder(null)}
              style={{
                display: 'flex', alignItems: 'center', padding: '10px 14px', borderRadius: 'var(--radius-md)',
                background: selectedFolder === null ? 'rgba(3,105,161,0.06)' : 'transparent',
                border: `1px solid ${selectedFolder === null ? 'var(--color-accent)' : 'transparent'}`,
                cursor: 'pointer', transition: 'all var(--transition-fast)',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="1.5"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
              <span style={{ fontSize: '13px', fontWeight: 500, marginLeft: '10px' }}>全部文件</span>
            </div>
            {folders.map((folder) => (
              <div key={folder.id}
                onClick={() => setSelectedFolder(folder)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '10px 14px', borderRadius: 'var(--radius-md)',
                  background: selectedFolder?.id === folder.id ? 'rgba(3,105,161,0.06)' : 'transparent',
                  border: `1px solid ${selectedFolder?.id === folder.id ? 'var(--color-accent)' : 'transparent'}`,
                  cursor: 'pointer', transition: 'all var(--transition-fast)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="1.5"><path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"/></svg>
                  {editFolderId === folder.id ? (
                    <input
                      autoFocus
                      value={editFolderName}
                      onChange={(e) => setEditFolderName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') handleUpdateFolder(folder.id); if (e.key === 'Escape') setEditFolderId(null); }}
                      onClick={(e) => e.stopPropagation()}
                      style={{ padding: '2px 6px', fontSize: '12px', border: '1px solid var(--color-border)', borderRadius: '4px', outline: 'none', width: '100px' }}
                    />
                  ) : (
                    <span style={{ fontSize: '13px', fontWeight: 500 }}>{folder.name}</span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>{folder.file_count || 0}</span>
                  {editFolderId === folder.id ? (
                    <button onClick={(e) => { e.stopPropagation(); handleUpdateFolder(folder.id); }} style={{ padding: '2px 6px', fontSize: '10px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-accent)' }}>保存</button>
                  ) : (
                    <button onClick={(e) => { e.stopPropagation(); setEditFolderId(folder.id); setEditFolderName(folder.name); }} style={{ padding: '2px 6px', fontSize: '10px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-secondary)' }}>编辑</button>
                  )}
                  <button onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder.id); }} style={{ padding: '2px 6px', fontSize: '10px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-destructive)' }}>删除</button>
                </div>
              </div>
            ))}
          </div>

          {showAddFolder && (
            <div style={{ marginTop: '12px', display: 'flex', gap: '6px' }}>
              <input placeholder="新文件夹名" id="newFolderName"
                style={{ flex: 1, padding: '6px 10px', fontSize: '12px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleCreateFolder(); }}
                onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
                onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'} />
              <ActionButton variant="primary" size="sm" onClick={handleCreateFolder}>确认</ActionButton>
              <ActionButton variant="secondary" size="sm" onClick={() => setShowAddFolder(false)}>取消</ActionButton>
            </div>
          )}
        </div>

        {/* Right: File List */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600 }}>
              {selectedFolder ? `${selectedFolder.name} (${selectedFolder.file_count || 0})` : `全部文件 (${files.length})`}
            </h3>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <input
                placeholder="搜索文件名..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                style={{ ...inputStyle, width: '180px' }}
                onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
                onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
              />
              <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} style={inputStyle}>
                <option value="全部">全部年份</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
            </div>
          </div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
          ) : (
            <DataTable columns={columns} data={filteredFiles} rowKey="id" />
          )}
        </div>
      </div>

      {/* Upload Confirm Modal */}
      {showUpload && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowUpload(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>上传文件</h3>
            <p style={{ fontSize: '13px', color: 'var(--color-secondary)', marginBottom: '16px' }}>
              文件: {selectedFile?.name}<br />
              目标文件夹: {selectedFolder?.name}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <ActionButton variant="secondary" onClick={() => setShowUpload(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleUploadFile}>确认上传</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Distribute Modal */}
      {showDistribute && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowDistribute(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>下发文件</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>人员ID（逗号分隔）</label>
                <input value={personIds} onChange={(e) => setPersonIds(e.target.value)} style={{ ...inputStyle, width: '100%' }} placeholder="例: 1,2,3" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议ID</label>
                <select value={meetingId} onChange={(e) => setMeetingId(e.target.value)} style={{ ...inputStyle, width: '100%' }}>
                  <option value="">请选择会议</option>
                  {meetings.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowDistribute(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleDistribute}>确认下发</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Annotations Modal */}
      {showAnnotations && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowAnnotations(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '700px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 600 }}>文件批注</h3>
              <ActionButton variant="secondary" size="sm" onClick={() => annotationFileId && handleExportAnnotations(annotationFileId)}>导出</ActionButton>
            </div>
            {annotationsData.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--color-secondary)', textAlign: 'center', padding: '20px' }}>暂无批注</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {annotationsData.map((ann: any, idx: number) => (
                  <div key={idx} style={{ padding: '10px 14px', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 500 }}>{ann.user_name || '用户' + (ann.user_id || '')}</span>
                      <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>{ann.created_at || ''}</span>
                    </div>
                    <div>{ann.content || ann.type || JSON.stringify(ann)}</div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <ActionButton variant="secondary" onClick={() => setShowAnnotations(false)}>关闭</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LibraryManagement;
