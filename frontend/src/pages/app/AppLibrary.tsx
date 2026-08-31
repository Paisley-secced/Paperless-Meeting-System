import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { appAPI, type Folder, type FileItem } from '../../services/api';

const fileTypeIcons: Record<string, { color: string; bg: string; svg: React.ReactNode }> = {
  pdf: {
    color: '#DC2626', bg: 'rgba(220, 38, 38, 0.1)',
    svg: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
  },
  xlsx: {
    color: '#16A34A', bg: 'rgba(22, 163, 74, 0.1)',
    svg: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="11" y1="13" x2="17" y2="13"/><line x1="7" y1="13" x2="9" y2="13"/><line x1="7" y1="17" x2="13" y2="17"/><line x1="15" y1="17" x2="17" y2="17"/></svg>
  },
  docx: {
    color: '#0369A1', bg: 'rgba(3, 105, 161, 0.1)',
    svg: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0369A1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>
  },
  default: {
    color: 'var(--color-secondary)', bg: 'rgba(51, 65, 85, 0.08)',
    svg: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
  },
};

const AppLibrary: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [folders, setFolders] = useState<Folder[]>([]);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [readFiles, setReadFiles] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadFolders();
  }, []);

  useEffect(() => {
    if (selectedFolderId) {
      loadFiles(selectedFolderId);
    }
  }, [selectedFolderId]);

  const loadFolders = async () => {
    try {
      setLoading(true);
      const data = await appAPI.getLibraryFolders();
      setFolders(data || []);
    } catch (err) {
      console.error('加载文件夹失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadFiles = async (folderId: number) => {
    try {
      const data = await appAPI.getLibraryFiles(folderId);
      setFiles(data || []);
    } catch (err) {
      console.error('加载文件失败:', err);
      setFiles([]);
    }
  };

  const selectedFolder = useMemo(() => {
    return folders.find(f => f.id === selectedFolderId) || null;
  }, [selectedFolderId, folders]);

  const filteredFolders = useMemo(() => {
    if (!search) return folders;
    return folders.filter(f => f.name.includes(search));
  }, [search, folders]);

  const filteredFiles = useMemo(() => {
    if (!selectedFolderId) return [];
    let result = files;
    if (search) result = result.filter(f => (f.name || f.original_name || '').includes(search));
    return result.sort((a, b) => (b.upload_date || '').localeCompare(a.upload_date || ''));
  }, [selectedFolderId, search, files]);

  const handleTapFile = (file: FileItem) => {
    const newRead = new Set(readFiles);
    newRead.add(file.id);
    setReadFiles(newRead);
    navigate('/app/reader/' + file.id);
  };

  const getFileType = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    return ext;
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>;
  }

  return (
    <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
      {/* Header with back if in folder */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
        {selectedFolderId && (
          <button
            onClick={() => { setSelectedFolderId(null); setSearch(''); }}
            style={{
              width: '36px', height: '36px', border: 'none', background: 'transparent',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-foreground)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
        )}
        <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', fontFamily: 'var(--font-display)' }}>
          {selectedFolder ? selectedFolder.name : '会议文库'}
        </div>
      </div>

      {/* Search Bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        background: '#FFFFFF', borderRadius: 'var(--radius-md)',
        border: '1px solid var(--color-border)', padding: '0 12px',
        marginBottom: '14px', height: '44px',
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={selectedFolder ? '搜索文件...' : '搜索文件夹或文件...'}
          style={{
            flex: 1, border: 'none', outline: 'none', fontSize: '14px',
            color: 'var(--color-foreground)', background: 'transparent',
          }}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        )}
      </div>

      {/* Folder List */}
      {!selectedFolderId && (
        <div>
          {filteredFolders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)', fontSize: '14px' }}>
              没有找到匹配的文件夹
            </div>
          ) : (
            filteredFolders.map((folder) => (
              <button
                key={folder.id}
                onClick={() => setSelectedFolderId(folder.id)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '14px 16px', background: '#FFFFFF',
                  border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
                  marginBottom: '10px', cursor: 'pointer', textAlign: 'left',
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div style={{
                  width: '42px', height: '42px', borderRadius: 'var(--radius-md)',
                  background: 'var(--color-muted)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                  </svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-foreground)' }}>
                    {folder.name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px' }}>
                    {folder.file_count || 0} 个文件
                  </div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    minWidth: '22px', height: '22px', borderRadius: '11px',
                    background: 'var(--color-primary)', color: '#FFFFFF',
                    fontSize: '11px', fontWeight: 700, padding: '0 6px',
                  }}>
                    {folder.file_count || 0}
                  </div>
                  {folder.year && (
                    <div style={{ fontSize: '10px', color: 'var(--color-secondary)', marginTop: '4px' }}>
                      {folder.year}
                    </div>
                  )}
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </button>
            ))
          )}
        </div>
      )}

      {/* File List inside folder */}
      {selectedFolderId && (
        <div>
          {filteredFiles.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)', fontSize: '14px' }}>
              该文件夹暂无文件
            </div>
          ) : (
            filteredFiles.map((file) => {
              const fileName = file.name || file.original_name || '';
              const ext = getFileType(fileName);
              const fi = fileTypeIcons[ext] || fileTypeIcons['default'];
              const isRead = readFiles.has(file.id);
              return (
                <button
                  key={file.id}
                  onClick={() => handleTapFile(file)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '12px 14px', background: '#FFFFFF',
                    border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
                    marginBottom: '8px', cursor: 'pointer', textAlign: 'left',
                    boxShadow: 'var(--shadow-sm)',
                    opacity: isRead ? 0.6 : 1,
                  }}
                >
                  <div style={{
                    width: '38px', height: '38px', borderRadius: 'var(--radius-sm)',
                    background: fi.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {fi.svg}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                      display: 'flex', alignItems: 'center', gap: '6px',
                    }}>
                      {fileName}
                      {isRead && (
                        <span style={{
                          fontSize: '10px', background: 'rgba(22, 163, 74, 0.1)',
                          color: 'var(--color-success)', padding: '1px 6px',
                          borderRadius: '4px', fontWeight: 600,
                        }}>
                          已读
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '2px', display: 'flex', gap: '10px' }}>
                      <span>{file.size ? (file.size + 'B') : ''}</span>
                      <span>{file.upload_date || ''}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <span style={{
                      width: '8px', height: '8px', borderRadius: '50%',
                      background: isRead ? 'var(--color-success)' : 'var(--color-warning)',
                    }} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default AppLibrary;
