import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { toolsAPI, AppTool } from '../../services/api';

const AppAggregation: React.FC = () => {
  const [apps, setApps] = useState<AppTool[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingApp, setEditingApp] = useState<AppTool | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({ name: '', package_name: '', icon: '', download_url: '' });

  const loadApps = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await toolsAPI.listApps();
      setApps(data);
    } catch (e: any) {
      setError('加载应用列表失败: ' + (e.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApps();
  }, []);

  const openAddModal = () => {
    setEditingApp(null);
    setFormData({ name: '', package_name: '', icon: '', download_url: '' });
    setShowAddModal(true);
  };

  const openEditModal = (app: AppTool) => {
    setEditingApp(app);
    setFormData({
      name: app.name,
      package_name: app.package_name || '',
      icon: app.icon || '',
      download_url: app.download_url || '',
    });
    setShowAddModal(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      alert('应用名称为必填项');
      return;
    }
    try {
      setError(null);
      if (editingApp) {
        await toolsAPI.updateApp(editingApp.id, { name: formData.name.trim(), package_name: formData.package_name, icon: formData.icon, download_url: formData.download_url });
      } else {
        await toolsAPI.addApp({ name: formData.name.trim(), package_name: formData.package_name, icon: formData.icon, download_url: formData.download_url });
      }
      setShowAddModal(false);
      await loadApps();
    } catch (e: any) {
      setError('保存应用失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除该应用吗？')) return;
    try {
      setError(null);
      await toolsAPI.deleteApp(id);
      await loadApps();
    } catch (e: any) {
      setError('删除应用失败: ' + (e.message || '未知错误'));
    }
  };

  const getIconColor = (name: string): string => {
    const colors = ['#0369A1', '#DC2626', '#7C3AED', '#16A34A', '#D97706', '#0891B2', '#E11D48', '#9333EA'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash) + name.charCodeAt(i);
    return colors[Math.abs(hash) % colors.length];
  };

  const columns: Column<AppTool>[] = [
    {
      key: 'name', title: '应用名称', dataIndex: 'name',
      render: (v: string, record: AppTool) => {
        const iconColor = record.icon || getIconColor(v);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: 'var(--radius-md)',
              background: `${iconColor}14`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{
                width: '16px', height: '16px', borderRadius: '4px',
                background: iconColor,
              }} />
            </div>
            <span style={{ fontWeight: 500 }}>{v}</span>
          </div>
        );
      },
    },
    {
      key: 'package_name', title: '包名', dataIndex: 'package_name',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)', fontFamily: 'monospace' }}>{v || '-'}</span>,
    },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: AppTool) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => openEditModal(record)}>编辑</ActionButton>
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
    width: '100%', padding: '8px 12px', fontSize: '13px',
    border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>应用聚合</h2>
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
          <ActionButton variant="primary" size="md" onClick={openAddModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            添加应用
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

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      ) : viewMode === 'grid' ? (
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px',
        }}>
          {apps.map((app) => {
            const iconColor = app.icon || getIconColor(app.name);
            return (
              <div key={app.id} style={{
                ...cardStyle, textAlign: 'center', cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
                onMouseEnter={(e) => { e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)'; e.currentTarget.style.borderColor = 'var(--color-accent)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'var(--color-border)'; }}
              >
                <div style={{
                  width: '56px', height: '56px', borderRadius: 'var(--radius-lg)',
                  background: `${iconColor}12`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 14px',
                }}>
                  <div style={{
                    width: '28px', height: '28px', borderRadius: 'var(--radius-sm)',
                    background: iconColor, opacity: 0.8,
                  }} />
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>{app.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', fontFamily: 'monospace', wordBreak: 'break-all' }}>{app.package_name || '-'}</div>
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'center', marginTop: '12px' }}>
                  <ActionButton variant="ghost" size="sm" onClick={() => { openEditModal(app); }}>编辑</ActionButton>
                  <ActionButton variant="ghost" size="sm" onClick={() => { handleDelete(app.id); }} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable columns={columns} data={apps} rowKey="id" />
      )}

      {/* Add / Edit Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowAddModal(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>
              {editingApp ? '编辑应用' : '添加应用'}
            </h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>应用名称 <span style={{ color: 'var(--color-destructive)' }}>*</span></label>
                <input style={inputStyle} value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入应用名称" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>包名</label>
                <input style={inputStyle} value={formData.package_name}
                  onChange={(e) => setFormData({ ...formData, package_name: e.target.value })}
                  placeholder="例: com.example.app" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>图标颜色</label>
                <input style={inputStyle} value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="例: #0369A1" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>下载地址</label>
                <input style={inputStyle} value={formData.download_url}
                  onChange={(e) => setFormData({ ...formData, download_url: e.target.value })}
                  placeholder="请输入下载地址（可选）" />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowAddModal(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleSave}>
                {editingApp ? '保存修改' : '确认添加'}
              </ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppAggregation;
