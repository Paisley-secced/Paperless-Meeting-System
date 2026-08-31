import React, { useState, useEffect, useRef } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { approvalAPI, ApprovalDoc, ApprovalForward } from '../../services/api';

const ApprovalSent: React.FC = () => {
  const [docs, setDocs] = useState<ApprovalDoc[]>([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailDoc, setDetailDoc] = useState<ApprovalDoc | null>(null);
  const [showForward, setShowForward] = useState(false);
  const [forwardPersonIds, setForwardPersonIds] = useState('');
  const [forwardId, setForwardId] = useState<number | null>(null);
  const [showForwards, setShowForwards] = useState(false);
  const [forwardsData, setForwardsData] = useState<ApprovalForward[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [receiverIds, setReceiverIds] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDocs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await approvalAPI.listSent({ name: searchText || undefined });
      setDocs(data);
    } catch (e: any) {
      setError('加载签批发件列表失败: ' + (e.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleSearch = () => {
    loadDocs();
  };

  const handleUpload = async () => {
    if (!selectedFile || !receiverIds.trim()) {
      alert('请选择文件并填写接收人员ID');
      return;
    }
    try {
      setError(null);
      const ids = receiverIds.split(',').map((s) => parseInt(s.trim())).filter((n) => !isNaN(n));
      await approvalAPI.upload(selectedFile, ids);
      setShowUpload(false);
      setSelectedFile(null);
      setReceiverIds('');
      await loadDocs();
    } catch (e: any) {
      setError('上传签批文件失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该签批文件吗？')) return;
    try {
      setError(null);
      await approvalAPI.remove(id);
      await loadDocs();
    } catch (e: any) {
      setError('删除失败: ' + (e.message || '未知错误'));
    }
  };

  const handleViewDetail = async (id: number) => {
    try {
      setError(null);
      const data = await approvalAPI.getDetail(id);
      setDetailDoc(data);
      setShowDetail(true);
    } catch (e: any) {
      setError('获取详情失败: ' + (e.message || '未知错误'));
    }
  };

  const handleForward = async () => {
    if (!forwardId || !forwardPersonIds.trim()) return;
    try {
      setError(null);
      const ids = forwardPersonIds.split(',').map((s) => parseInt(s.trim())).filter((n) => !isNaN(n));
      await approvalAPI.forward(forwardId, ids);
      setShowForward(false);
      setForwardId(null);
      setForwardPersonIds('');
      await loadDocs();
    } catch (e: any) {
      setError('转发失败: ' + (e.message || '未知错误'));
    }
  };

  const handleViewForwards = async (id: number) => {
    try {
      setError(null);
      const data = await approvalAPI.getForwards(id);
      setForwardsData(data);
      setShowForwards(true);
    } catch (e: any) {
      setError('获取转发记录失败: ' + (e.message || '未知错误'));
    }
  };

  const handleExport = async (id: number) => {
    try {
      setError(null);
      await approvalAPI.exportApproval(id);
      alert('签批已导出');
    } catch (e: any) {
      setError('导出失败: ' + (e.message || '未知错误'));
    }
  };

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
    transition: 'border-color var(--transition-fast)',
  };

  const columns: Column<ApprovalDoc>[] = [
    {
      key: 'name', title: '文件名', dataIndex: 'name',
      render: (v: string, record: ApprovalDoc) => {
        const displayName = record.original_name || v;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            <span style={{ fontWeight: 500 }}>{displayName}</span>
          </div>
        );
      },
    },
    {
      key: 'receiver_ids', title: '接收者', dataIndex: 'receiver_ids',
      render: (v: string) => <span style={{ fontSize: '12px' }}>{v || '-'}</span>,
    },
    {
      key: 'created_at', title: '日期', dataIndex: 'created_at',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v ? v.slice(0, 10) : '-'}</span>,
    },
    {
      key: 'status', title: '状态', dataIndex: 'status',
      render: (v: string) => {
        const color = v === '已签批' || v === 'signed' ? 'var(--color-success)' : 'var(--color-warning)';
        const label = v === 'signed' || v === '已签批' ? '已签批' : v || '待签批';
        return (
          <span style={{ color, fontWeight: 500, fontSize: '12px' }}>
            <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: color, marginRight: '6px' }} />
            {label}
          </span>
        );
      },
    },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: ApprovalDoc) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => handleViewDetail(record.id)}>查看</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => {
            setForwardId(record.id);
            setShowForward(true);
          }}>转发</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleViewForwards(record.id)}>转发记录</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleExport(record.id)}>导出</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleDelete(record.id)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>签批发件</h2>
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

      <div style={{ marginBottom: '16px', display: 'flex', gap: '10px' }}>
        <input
          placeholder="搜索文件名..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
          style={{ ...inputStyle, width: '260px' }}
          onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
        />
        <ActionButton variant="primary" size="md" onClick={handleSearch}>搜索</ActionButton>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      ) : (
        <DataTable columns={columns} data={docs} rowKey="id" />
      )}

      {/* Upload Modal */}
      {showUpload && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowUpload(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>上传签批文件</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>文件</label>
                <div style={{ padding: '8px 12px', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>{selectedFile?.name || '-'}</div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>接收人员ID（逗号分隔）</label>
                <input value={receiverIds} onChange={(e) => setReceiverIds(e.target.value)} style={{ ...inputStyle, width: '100%' }} placeholder="例: 1,2,3" />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowUpload(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleUpload}>确认上传</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && detailDoc && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowDetail(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '600px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>签批详情</h3>
            <div style={{ display: 'grid', gap: '10px', fontSize: '13px' }}>
              <div><strong>文件名:</strong> {detailDoc.original_name || detailDoc.name}</div>
              <div><strong>发送者:</strong> {detailDoc.sender_name || '-'}</div>
              <div><strong>状态:</strong> {detailDoc.status || '-'}</div>
              <div><strong>创建时间:</strong> {detailDoc.created_at || '-'}</div>
              <div><strong>备注:</strong> {detailDoc.notes || '-'}</div>
              {detailDoc.annotations && (
                <div>
                  <strong>批注:</strong>
                  <pre style={{ marginTop: '4px', padding: '8px', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)', fontSize: '12px', overflow: 'auto' }}>
                    {typeof detailDoc.annotations === 'string' ? detailDoc.annotations : JSON.stringify(detailDoc.annotations, null, 2)}
                  </pre>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
              <ActionButton variant="primary" onClick={() => { handleExport(detailDoc.id); }}>导出</ActionButton>
              <ActionButton variant="secondary" onClick={() => setShowDetail(false)}>关闭</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Forward Modal */}
      {showForward && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowForward(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>转发签批</h3>
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>接收人员ID（逗号分隔）</label>
              <input value={forwardPersonIds} onChange={(e) => setForwardPersonIds(e.target.value)} style={{ ...inputStyle, width: '100%' }} placeholder="例: 1,2,3" />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
              <ActionButton variant="secondary" onClick={() => setShowForward(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleForward}>确认转发</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Forwards Record Modal */}
      {showForwards && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowForwards(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '600px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>转发记录</h3>
            {forwardsData.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--color-secondary)', textAlign: 'center', padding: '20px' }}>暂无转发记录</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {forwardsData.map((fw: ApprovalForward) => (
                  <div key={fw.id} style={{ padding: '10px 14px', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                      <span style={{ fontWeight: 500 }}>从: {fw.from_name || '-'}</span>
                      <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>{fw.created_at ? fw.created_at.slice(0, 16) : ''}</span>
                    </div>
                    <div>转发到: {fw.to_names || '-'}</div>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <ActionButton variant="secondary" onClick={() => setShowForwards(false)}>关闭</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApprovalSent;
