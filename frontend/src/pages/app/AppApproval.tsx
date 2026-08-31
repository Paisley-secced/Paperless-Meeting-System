import React, { useState, useEffect } from 'react';
import { approvalAPI, type ApprovalDoc } from '../../services/api';

type TabKey = 'received' | 'sent';

const statusConfig: Record<string, { bg: string; color: string; text: string; dot: string }> = {
  '待签批': { bg: 'rgba(217, 119, 6, 0.08)', color: '#D97706', text: '待签批', dot: '#D97706' },
  '已签批': { bg: 'rgba(22, 163, 74, 0.08)', color: '#16A34A', text: '已签批', dot: '#16A34A' },
};

const AppApproval: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('received');
  const [selectedDoc, setSelectedDoc] = useState<ApprovalDoc | null>(null);
  const [receivedDocs, setReceivedDocs] = useState<ApprovalDoc[]>([]);
  const [sentDocs, setSentDocs] = useState<ApprovalDoc[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [received, sent] = await Promise.all([
        approvalAPI.listReceived(),
        approvalAPI.listSent(),
      ]);
      setReceivedDocs(received || []);
      setSentDocs(sent || []);
    } catch (err) {
      console.error('加载签批数据失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTapDoc = (doc: ApprovalDoc) => {
    setSelectedDoc(selectedDoc?.id === doc.id ? null : doc);
  };

  const handleForward = async (doc: ApprovalDoc) => {
    try {
      await approvalAPI.forward(doc.id, []);
      alert('转发成功');
    } catch (err) {
      console.error('转发失败:', err);
    }
  };

  const handleAnnotate = async (doc: ApprovalDoc) => {
    try {
      await approvalAPI.annotate(doc.id, {}, '');
      alert('签批成功');
      loadData();
    } catch (err) {
      console.error('签批失败:', err);
    }
  };

  const currentDocs = activeTab === 'received' ? receivedDocs : sentDocs;

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>;
  }

  return (
    <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
      <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '14px', fontFamily: 'var(--font-display)' }}>
        文件签批
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', gap: '0',
        background: 'var(--color-muted)',
        borderRadius: 'var(--radius-md)',
        padding: '3px',
        marginBottom: '16px',
      }}>
        {(['received', 'sent'] as TabKey[]).map((tab) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setSelectedDoc(null); }}
            style={{
              flex: 1, height: '38px',
              background: activeTab === tab ? '#FFFFFF' : 'transparent',
              color: activeTab === tab ? 'var(--color-foreground)' : 'var(--color-secondary)',
              border: 'none', borderRadius: 'var(--radius-sm)',
              fontSize: '13px', fontWeight: activeTab === tab ? 700 : 400,
              cursor: 'pointer', transition: 'all var(--transition-fast)',
              boxShadow: activeTab === tab ? 'var(--shadow-sm)' : 'none',
            }}
          >
            {tab === 'received' ? '我收到的' : '我发出的'}
            {tab === 'received' && receivedDocs.filter(d => d.status === '待签批').length > 0 && (
              <span style={{
                marginLeft: '6px', background: 'var(--color-primary)',
                color: '#FFF', borderRadius: '10px', padding: '1px 7px',
                fontSize: '11px', fontWeight: 600,
              }}>
                {receivedDocs.filter(d => d.status === '待签批').length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Doc list */}
      {currentDocs.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '60px 20px', color: 'var(--color-secondary)',
        }}>
          <div style={{ marginBottom: '12px' }}>
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--color-border)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
            </svg>
          </div>
          <div style={{ fontSize: '14px' }}>
            {activeTab === 'received' ? '暂无收到的签批文件' : '暂无发出的签批文件'}
          </div>
        </div>
      ) : (
        currentDocs.map((doc) => {
          const sc = statusConfig[doc.status] || statusConfig['待签批'];
          const isSelected = selectedDoc?.id === doc.id;

          return (
            <div
              key={doc.id}
              style={{
                background: '#FFFFFF',
                borderRadius: 'var(--radius-md)',
                border: isSelected ? '1.5px solid var(--color-accent)' : '1px solid var(--color-border)',
                marginBottom: '10px',
                overflow: 'hidden',
                boxShadow: isSelected ? 'var(--shadow-md)' : 'var(--shadow-sm)',
              }}
            >
              <button
                onClick={() => handleTapDoc(doc)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '14px 16px', background: 'transparent', border: 'none',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                {/* File icon */}
                <div style={{
                  width: '40px', height: '40px', borderRadius: 'var(--radius-sm)',
                  background: 'rgba(220, 38, 38, 0.08)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                  </svg>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {doc.name || doc.original_name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '3px', display: 'flex', gap: '8px' }}>
                    <span>{activeTab === 'received' ? doc.sender_name : (doc.receiver_ids || '')}</span>
                    <span>{doc.created_at}</span>
                  </div>
                </div>
                <span style={{
                  padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 600,
                  background: sc.bg, color: sc.color, flexShrink: 0,
                }}>
                  {sc.text}
                </span>
              </button>

              {/* Expanded detail */}
              {isSelected && (
                <div style={{
                  borderTop: '1px solid var(--color-border)',
                  padding: '12px 16px',
                  background: 'var(--color-background)',
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--color-secondary)' }}>{activeTab === 'received' ? '发送人' : '接收人'}</div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)' }}>
                        {activeTab === 'received' ? doc.sender_name : (doc.receiver_ids || '-')}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--color-secondary)' }}>日期</div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)' }}>{doc.created_at}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--color-secondary)' }}>状态</div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: sc.color }}>{sc.text}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--color-secondary)' }}>备注</div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-foreground)' }}>
                        {doc.notes || '无'}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button style={{
                      flex: 1, height: '36px',
                      background: 'var(--color-primary)', color: '#FFFFFF',
                      border: 'none', borderRadius: 'var(--radius-sm)',
                      fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                    }}>
                      查看详情
                    </button>
                    {activeTab === 'received' && doc.status === '待签批' && (
                      <button
                        onClick={() => handleAnnotate(doc)}
                        style={{
                          flex: 1, height: '36px',
                          background: 'var(--color-success)', color: '#FFFFFF',
                          border: 'none', borderRadius: 'var(--radius-sm)',
                          fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                        }}
                      >
                        签批
                      </button>
                    )}
                    <button
                      onClick={() => handleForward(doc)}
                      style={{
                        flex: 1, height: '36px',
                        background: 'var(--color-muted)', color: 'var(--color-foreground)',
                        border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
                        fontSize: '12px', fontWeight: 600, cursor: 'pointer',
                      }}
                    >
                      转发
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};

export default AppApproval;
