import React, { useState, useEffect } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { accountsAPI, AdminAccount, PersonAccount } from '../../services/api';

const AdminAccountManage: React.FC = () => {
  const [accounts, setAccounts] = useState<AdminAccount[]>([]);
  const [searchText, setSearchText] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<AdminAccount | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [showBatchDelete, setShowBatchDelete] = useState(false);

  // Import from persons
  const [showImport, setShowImport] = useState(false);
  const [persons, setPersons] = useState<PersonAccount[]>([]);
  const [importSelectedIds, setImportSelectedIds] = useState<Set<number>>(new Set());

  // Add form
  const [formData, setFormData] = useState({ account: '', name: '', password: '' });

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await accountsAPI.listAdmins({ search: searchText || undefined });
      setAccounts(data);
    } catch (e: any) {
      setError('加载管理员列表失败: ' + (e.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const handleSearch = () => {
    loadAccounts();
  };

  const handleAdd = async () => {
    if (!formData.account.trim() || !formData.name.trim() || !formData.password.trim()) {
      alert('请填写完整信息');
      return;
    }
    try {
      setError(null);
      await accountsAPI.addAdmin(formData.account.trim(), formData.name.trim(), formData.password);
      setShowAddModal(false);
      setFormData({ account: '', name: '', password: '' });
      await loadAccounts();
    } catch (e: any) {
      setError('添加管理员失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDelete = (record: AdminAccount) => {
    setShowDeleteConfirm(record);
  };

  const confirmDelete = async () => {
    if (!showDeleteConfirm) return;
    try {
      setError(null);
      await accountsAPI.deleteAdmin(showDeleteConfirm.id);
      setShowDeleteConfirm(null);
      await loadAccounts();
    } catch (e: any) {
      setError('删除管理员失败: ' + (e.message || '未知错误'));
    }
  };

  const handleToggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === accounts.length && accounts.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(accounts.map((a) => a.id)));
    }
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) {
      alert('请先选择管理员');
      return;
    }
    setShowBatchDelete(true);
  };

  const confirmBatchDelete = async () => {
    try {
      setError(null);
      await accountsAPI.batchDeleteAdmins(Array.from(selectedIds));
      setSelectedIds(new Set());
      setShowBatchDelete(false);
      await loadAccounts();
    } catch (e: any) {
      setError('批量删除失败: ' + (e.message || '未知错误'));
    }
  };

  const openImportFromPersons = async () => {
    try {
      setError(null);
      const data = await accountsAPI.listPersons();
      setPersons(data);
      setImportSelectedIds(new Set());
      setShowImport(true);
    } catch (e: any) {
      setError('加载人员列表失败: ' + (e.message || '未知错误'));
    }
  };

  const handleImportPersonToggle = (id: number) => {
    setImportSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const confirmImport = async () => {
    if (importSelectedIds.size === 0) {
      alert('请选择要导入的人员');
      return;
    }
    try {
      setError(null);
      await accountsAPI.importAdminsFromPersons(Array.from(importSelectedIds));
      setShowImport(false);
      setPersons([]);
      await loadAccounts();
    } catch (e: any) {
      setError('导入失败: ' + (e.message || '未知错误'));
    }
  };

  const columns: Column<AdminAccount>[] = [
    {
      key: 'select', title: (
        <input type="checkbox" checked={accounts.length > 0 && selectedIds.size === accounts.length}
          onChange={handleSelectAll} style={{ accentColor: 'var(--color-accent)' }} />
      ), dataIndex: 'id' as any,
      render: (_: any, record: AdminAccount) => (
        <input type="checkbox" checked={selectedIds.has(record.id)}
          onChange={() => handleToggleSelect(record.id)} style={{ accentColor: 'var(--color-accent)' }} />
      ),
      width: '44px',
    },
    {
      key: 'account', title: '账号', dataIndex: 'account',
      render: (v: string) => <span style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: 500 }}>{v}</span>,
    },
    {
      key: 'name', title: '姓名', dataIndex: 'name',
      render: (v: string) => <span style={{ fontWeight: 500 }}>{v}</span>,
    },
    {
      key: 'role', title: '角色', dataIndex: 'role',
      render: (v: string) => <span style={{ padding: '2px 10px', background: 'var(--color-muted)', borderRadius: '10px', fontSize: '11px' }}>{v || '-'}</span>,
    },
    {
      key: 'status', title: '状态', dataIndex: 'status',
      render: (v: string) => {
        const isActive = v === '正常' || v === 'active' || !v;
        const color = isActive ? 'var(--color-success)' : 'var(--color-destructive)';
        return <span style={{ color, fontWeight: 500, fontSize: '12px' }}>
          <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: color, marginRight: '6px' }} />
          {isActive ? '正常' : v || '正常'}
        </span>;
      },
    },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: AdminAccount) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => alert('编辑: ' + record.name)}>编辑</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleDelete(record)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
        </div>
      ),
    },
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
    transition: 'border-color var(--transition-fast)',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>管理员账号管理</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <ActionButton variant="secondary" size="md" onClick={openImportFromPersons}>从人员账号导入</ActionButton>
          {selectedIds.size > 0 && (
            <ActionButton variant="danger" size="md" onClick={handleBatchDelete}>
              批量删除 ({selectedIds.size})
            </ActionButton>
          )}
          <ActionButton variant="primary" size="md" onClick={() => setShowAddModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            添加管理员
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

      {selectedIds.size > 0 && (
        <div style={{
          marginBottom: '12px', padding: '8px 16px',
          background: 'rgba(3,105,161,0.08)', border: '1px solid rgba(3,105,161,0.2)',
          borderRadius: 'var(--radius-sm)', fontSize: '13px', color: 'var(--color-accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span>已选择 {selectedIds.size} 项</span>
          <button onClick={() => setSelectedIds(new Set())} style={{
            background: 'none', border: 'none', color: 'var(--color-accent)',
            cursor: 'pointer', fontSize: '13px', fontWeight: 500,
          }}>取消选择</button>
        </div>
      )}

      <div style={{ marginBottom: '16px', display: 'flex', gap: '10px' }}>
        <input
          placeholder="搜索姓名/账号..."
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
        <DataTable columns={columns} data={accounts} rowKey="id" />
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowAddModal(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>添加管理员账号</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>账号 <span style={{ color: 'var(--color-destructive)' }}>*</span></label>
                <input style={{ ...inputStyle, width: '100%' }} value={formData.account}
                  onChange={(e) => setFormData({ ...formData, account: e.target.value })}
                  placeholder="请输入账号" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>姓名 <span style={{ color: 'var(--color-destructive)' }}>*</span></label>
                <input style={{ ...inputStyle, width: '100%' }} value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入姓名" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>密码 <span style={{ color: 'var(--color-destructive)' }}>*</span></label>
                <input type="password" style={{ ...inputStyle, width: '100%' }} value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="请输入密码"
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAdd(); }} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowAddModal(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleAdd}>确认添加</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {showDeleteConfirm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowDeleteConfirm(null)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(220,38,38,0.1)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-destructive)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>确认删除</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-secondary)', marginTop: '8px' }}>
                确定要删除管理员 <strong>{showDeleteConfirm.name}</strong>（{showDeleteConfirm.account}）吗？此操作不可恢复。
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              <ActionButton variant="secondary" onClick={() => setShowDeleteConfirm(null)}>取消</ActionButton>
              <ActionButton variant="danger" onClick={confirmDelete}>确认删除</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Batch Delete Confirm Modal */}
      {showBatchDelete && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowBatchDelete(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(220,38,38,0.1)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-destructive)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>确认批量删除</h3>
              <p style={{ fontSize: '13px', color: 'var(--color-secondary)', marginTop: '8px' }}>
                确定要删除选中的 <strong>{selectedIds.size}</strong> 个管理员吗？此操作不可恢复。
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              <ActionButton variant="secondary" onClick={() => setShowBatchDelete(false)}>取消</ActionButton>
              <ActionButton variant="danger" onClick={confirmBatchDelete}>确认删除</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Import from Persons Modal */}
      {showImport && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowImport(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '600px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>
              从人员账号导入 ({importSelectedIds.size} 已选)
            </h3>
            <div style={{ maxHeight: '300px', overflow: 'auto', marginBottom: '16px' }}>
              <table style={{ width: '100%', fontSize: '13px', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>
                      <input type="checkbox" checked={persons.length > 0 && importSelectedIds.size === persons.length}
                        onChange={() => {
                          if (importSelectedIds.size === persons.length) {
                            setImportSelectedIds(new Set());
                          } else {
                            setImportSelectedIds(new Set(persons.map((p) => p.id)));
                          }
                        }} style={{ accentColor: 'var(--color-accent)' }} />
                    </th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>账号</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>姓名</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>分组</th>
                  </tr>
                </thead>
                <tbody>
                  {persons.map((p) => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '4px 8px' }}>
                        <input type="checkbox" checked={importSelectedIds.has(p.id)}
                          onChange={() => handleImportPersonToggle(p.id)} style={{ accentColor: 'var(--color-accent)' }} />
                      </td>
                      <td style={{ padding: '4px 8px', fontFamily: 'monospace' }}>{p.account}</td>
                      <td style={{ padding: '4px 8px' }}>{p.name}</td>
                      <td style={{ padding: '4px 8px' }}>{p.group || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <ActionButton variant="secondary" onClick={() => setShowImport(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={confirmImport}>确认导入</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAccountManage;
