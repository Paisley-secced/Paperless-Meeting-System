import React, { useState, useEffect, useRef } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { accountsAPI, PersonAccount, PersonGroup } from '../../services/api';

const DEFAULT_PASSWORD = '123456';

const PersonAccountManage: React.FC = () => {
  const [accounts, setAccounts] = useState<PersonAccount[]>([]);
  const [groups, setGroups] = useState<PersonGroup[]>([]);
  const [filterGroup, setFilterGroup] = useState('全部');
  const [searchText, setSearchText] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<PersonAccount | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<PersonAccount | null>(null);
  const [showBatchDelete, setShowBatchDelete] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Group management
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState<PersonGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [showBatchSetGroup, setShowBatchSetGroup] = useState(false);
  const [batchGroupId, setBatchGroupId] = useState<number | string>('');

  // Import
  const [showImport, setShowImport] = useState(false);
  const [importPreview, setImportPreview] = useState<Partial<PersonAccount>[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [formData, setFormData] = useState({
    account: '', name: '', gender: '男', phone: '', group: '第一组', position: '', unit: '', remark: '', visibleInContacts: true,
  });

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: any = { search: searchText || undefined };
      if (filterGroup !== '全部') params.group = filterGroup;
      const data = await accountsAPI.listPersons(params);
      setAccounts(data);
    } catch (e: any) {
      setError('加载人员账号列表失败: ' + (e.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  const loadGroups = async () => {
    try {
      const data = await accountsAPI.listGroups();
      setGroups(data);
    } catch {}
  };

  useEffect(() => {
    loadAccounts();
    loadGroups();
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [searchText, filterGroup]);

  const openAddModal = () => {
    setEditingAccount(null);
    setFormData({ account: '', name: '', gender: '男', phone: '', group: '第一组', position: '', unit: '', remark: '', visibleInContacts: true });
    setShowModal(true);
  };

  const openEditModal = (record: PersonAccount) => {
    setEditingAccount(record);
    setFormData({
      account: record.account,
      name: record.name,
      gender: record.gender || '男',
      phone: record.phone || '',
      group: record.group || '第一组',
      position: record.position || '',
      unit: record.unit || '',
      remark: record.remark || '',
      visibleInContacts: record.visible_in_contacts === 1,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.account.trim() || !formData.name.trim()) {
      alert('账号和姓名为必填项');
      return;
    }
    try {
      setError(null);
      if (editingAccount) {
        await accountsAPI.updatePerson(editingAccount.id, {
          name: formData.name.trim(),
          gender: formData.gender,
          phone: formData.phone.trim(),
          group: formData.group,
          position: formData.position.trim(),
          unit: formData.unit.trim(),
          remark: formData.remark,
          visible_in_contacts: formData.visibleInContacts ? 1 : 0,
        });
      } else {
        await accountsAPI.addPerson({
          account: formData.account.trim(),
          name: formData.name.trim(),
          gender: formData.gender,
          phone: formData.phone.trim(),
          group: formData.group,
          position: formData.position.trim(),
          unit: formData.unit.trim(),
          remark: formData.remark,
          visible_in_contacts: formData.visibleInContacts ? 1 : 0,
        });
      }
      setShowModal(false);
      await loadAccounts();
      await loadGroups();
    } catch (e: any) {
      setError('保存账号失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDelete = (record: PersonAccount) => {
    setShowDeleteConfirm(record);
  };

  const confirmDelete = async () => {
    if (!showDeleteConfirm) return;
    try {
      setError(null);
      await accountsAPI.deletePerson(showDeleteConfirm.id);
      setShowDeleteConfirm(null);
      await loadAccounts();
    } catch (e: any) {
      setError('删除账号失败: ' + (e.message || '未知错误'));
    }
  };

  const handleBatchDelete = () => {
    if (selectedIds.size === 0) {
      alert('请先选择要删除的账号');
      return;
    }
    setShowBatchDelete(true);
  };

  const confirmBatchDelete = async () => {
    try {
      setError(null);
      await accountsAPI.batchDeletePersons(Array.from(selectedIds));
      setSelectedIds(new Set());
      setShowBatchDelete(false);
      await loadAccounts();
    } catch (e: any) {
      setError('批量删除失败: ' + (e.message || '未知错误'));
    }
  };

  const handleBatchResetPassword = async () => {
    if (selectedIds.size === 0) {
      alert('请先选择要重置密码的账号');
      return;
    }
    try {
      setError(null);
      await accountsAPI.batchResetPassword(Array.from(selectedIds));
      alert(`已重置 ${selectedIds.size} 个账号的密码为默认密码: ${DEFAULT_PASSWORD}`);
      setSelectedIds(new Set());
    } catch (e: any) {
      setError('批量重置密码失败: ' + (e.message || '未知错误'));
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

  const handleToggleStatus = async (record: PersonAccount) => {
    try {
      setError(null);
      const newStatus = record.status === '正常' ? '冻结' : '正常';
      await accountsAPI.updatePerson(record.id, { status: newStatus });
      await loadAccounts();
    } catch (e: any) {
      setError('冻结/解冻失败: ' + (e.message || '未知错误'));
    }
  };

  const handleUnlock = async (id: number) => {
    try {
      setError(null);
      await accountsAPI.unlockPerson(id);
      await loadAccounts();
    } catch (e: any) {
      setError('解锁失败: ' + (e.message || '未知错误'));
    }
  };

  const handleGenerateQRCode = async (id: number) => {
    try {
      setError(null);
      const url = await accountsAPI.generateQRCode(id);
      alert('二维码地址: ' + (url || '生成失败'));
    } catch (e: any) {
      setError('生成二维码失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      setError(null);
      await accountsAPI.getImportTemplate();
      alert('模板已下载');
    } catch (e: any) {
      setError('下载模板失败: ' + (e.message || '未知错误'));
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          // Simple CSV/JSON parsing. Try JSON first, fallback to CSV-like
          const text = reader.result as string;
          let persons: Partial<PersonAccount>[];
          try {
            persons = JSON.parse(text);
          } catch {
            // Try CSV-like parse
            const lines = text.split('\n').filter((l) => l.trim());
            if (lines.length < 2) {
              setError('文件内容为空或格式不正确');
              return;
            }
            const headers = lines[0].split(',').map((h) => h.trim());
            persons = lines.slice(1).map((line) => {
              const values = line.split(',').map((v) => v.trim());
              const person: any = {};
              headers.forEach((h, i) => { if (values[i] !== undefined) person[h] = values[i]; });
              return person;
            });
          }
          setImportPreview(persons);
          setShowImport(true);
        } catch {
          setError('文件解析失败，请使用正确格式');
        }
      };
      reader.readAsText(file);
    } catch (e: any) {
      setError('导入文件失败: ' + (e.message || '未知错误'));
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const confirmImport = async () => {
    try {
      setError(null);
      await accountsAPI.importPersons(importPreview);
      setShowImport(false);
      setImportPreview([]);
      await loadAccounts();
      await loadGroups();
    } catch (e: any) {
      setError('导入失败: ' + (e.message || '未知错误'));
    }
  };

  // Group management
  const openAddGroup = () => {
    setEditingGroup(null);
    setGroupName('');
    setShowGroupModal(true);
  };

  const openEditGroup = (group: PersonGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setShowGroupModal(true);
  };

  const handleToggleScreenSharing = async (record: PersonAccount) => {
  const isCurrentlyOpen = record.allow_screen_sharing === 1;
  const action = isCurrentlyOpen ? '关闭' : '开启';
  
  if (!window.confirm(`确认要${action}「${record.name}」的发起同屏功能吗？`)) {
    return;
  }
  
  try {
    setError(null);
    const newValue = isCurrentlyOpen ? 0 : 1;
    
    // 1. 先更新本地状态（即时反馈）
    setAccounts(prev => prev.map(item => 
      item.id === record.id 
        ? { ...item, allow_screen_sharing: newValue }
        : item
    ));
    
    // 2. 调用 API 更新数据库
    await accountsAPI.updatePerson(record.id, { allow_screen_sharing: newValue });
    
    // 3. 可选：重新加载确认数据一致性（但本地已更新，所以不需要）
    // await loadAccounts();
    
    alert(`已${action}「${record.name}」的发起同屏功能`);
  } catch (e: any) {
    // 如果 API 失败，回滚本地状态
    setAccounts(prev => prev.map(item => 
      item.id === record.id 
        ? { ...item, allow_screen_sharing: isCurrentlyOpen ? 1 : 0 }
        : item
    ));
    setError('更新权限失败: ' + (e.message || '未知错误'));
  }
};

  const handleSaveGroup = async () => {
    if (!groupName.trim()) return;
    try {
      setError(null);
      if (editingGroup) {
        await accountsAPI.updateGroup(editingGroup.id, groupName.trim());
      } else {
        await accountsAPI.addGroup(groupName.trim());
      }
      setShowGroupModal(false);
      await loadGroups();
    } catch (e: any) {
      setError('保存分组失败: ' + (e.message || '未知错误'));
    }
  };

  const handleDeleteGroup = async (id: number) => {
    if (!confirm('确定要删除该分组吗？')) return;
    try {
      setError(null);
      await accountsAPI.deleteGroup(id);
      await loadGroups();
    } catch (e: any) {
      setError('删除分组失败: ' + (e.message || '未知错误'));
    }
  };

  const handleBatchSetGroup = async () => {
    if (selectedIds.size === 0) {
      alert('请先选择账号');
      return;
    }
    setShowBatchSetGroup(true);
  };

  const confirmBatchSetGroup = async () => {
    if (!batchGroupId) {
      alert('请选择目标分组');
      return;
    }
    try {
      setError(null);
      await accountsAPI.batchSetGroup(Number(batchGroupId), Array.from(selectedIds));
      setShowBatchSetGroup(false);
      setBatchGroupId('');
      setSelectedIds(new Set());
      await loadAccounts();
    } catch (e: any) {
      setError('批量设置分组失败: ' + (e.message || '未知错误'));
    }
  };

  const groupNames = groups.map((g) => g.name);
  const groupStats = Array.from(new Set(accounts.map((a) => a.group)));

  const columns: Column<PersonAccount>[] = [
    {
      key: 'select', title: (
        <input type="checkbox" checked={accounts.length > 0 && selectedIds.size === accounts.length}
          onChange={handleSelectAll} style={{ accentColor: 'var(--color-accent)' }} />
      ), dataIndex: 'id' as any,
      render: (_: any, record: PersonAccount) => (
        <input type="checkbox" checked={selectedIds.has(record.id)}
          onChange={() => handleToggleSelect(record.id)} style={{ accentColor: 'var(--color-accent)' }} />
      ),
      width: '44px',
    },
    {
      key: 'account', title: '账号', dataIndex: 'account',
      render: (v: string) => <span style={{ fontFamily: 'monospace', fontSize: '13px', fontWeight: 500 }}>{v}</span>,
    },
    { key: 'name', title: '姓名', dataIndex: 'name', render: (v: string) => <span style={{ fontWeight: 500 }}>{v}</span> },
    {
      key: 'gender', title: '性别', dataIndex: 'gender',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v || '-'}</span>,
    },
    {
      key: 'group', title: '分组', dataIndex: 'group',
      render: (v: string) => <span style={{ padding: '2px 10px', background: 'var(--color-muted)', borderRadius: '10px', fontSize: '11px' }}>{v || '-'}</span>,
    },
    {
      key: 'status', title: '状态', dataIndex: 'status',
      render: (v: string) => {
        const color = v === '正常' ? 'var(--color-success)' : 'var(--color-destructive)';
        return <span style={{ color, fontWeight: 500, fontSize: '12px' }}>
          <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: color, marginRight: '6px' }} />
          {v || '正常'}
        </span>;
      },
    },
    {
  key: 'allow_screen_sharing',
  title: '允许同屏',
  dataIndex: 'allow_screen_sharing',
  render: (v: number, record: PersonAccount) => (
    <button
      onClick={() => handleToggleScreenSharing(record)}
      style={{
        padding: '4px 12px',
        borderRadius: '12px',
        border: 'none',
        background: v === 1 ? '#22C55E' : '#CBD5E1',
        color: '#FFF',
        fontSize: '12px',
        fontWeight: 600,
        cursor: 'pointer', // 确保鼠标变为手型
        transition: 'all 0.2s ease',
        minWidth: '44px',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.opacity = '0.8';
        e.currentTarget.style.transform = 'scale(1.05)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.opacity = '1';
        e.currentTarget.style.transform = 'scale(1)';
      }}
    >
      {v === 1 ? '开启' : '关闭'}
    </button>
  ),
},
    {
      key: 'last_active', title: '最后活跃', dataIndex: 'last_active',
      render: (v: string) => <span style={{ fontSize: '12px', color: 'var(--color-secondary)' }}>{v || '-'}</span>,
    },
    { key: 'position', title: '职位', dataIndex: 'position', render: (v: string) => <span>{v || '-'}</span> },
    { key: 'phone', title: '手机号', dataIndex: 'phone', render: (v: string) => <span>{v || '-'}</span> },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: PersonAccount) => (
        <div style={{ display: 'flex', gap: '2px', flexWrap: 'wrap' }}>
          <ActionButton variant="ghost" size="sm" onClick={() => openEditModal(record)}>编辑</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleToggleStatus(record)}>
            {record.status === '正常' ? '冻结' : '解冻'}
          </ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleUnlock(record.id)}>解锁</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleGenerateQRCode(record.id)}>二维码</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleDelete(record)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
        </div>
      ),
    },
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF', width: '100%',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--color-secondary)', marginBottom: '4px',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>人员账号管理</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <ActionButton variant="secondary" size="md" onClick={openAddGroup}>管理分组</ActionButton>
          <ActionButton variant="primary" size="md" onClick={openAddModal}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            添加账号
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

      {/* Stats summary */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
        <div style={{ flex: 1, padding: '16px', background: '#FFFFFF', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-primary)' }}>{accounts.length}</div>
          <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginTop: '4px' }}>总账号数</div>
        </div>
        <div style={{ flex: 1, padding: '16px', background: '#FFFFFF', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-success)' }}>{accounts.filter(a => a.status === '正常' || !a.status).length}</div>
          <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginTop: '4px' }}>正常</div>
        </div>
        <div style={{ flex: 1, padding: '16px', background: '#FFFFFF', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-destructive)' }}>{accounts.filter(a => a.status === '冻结').length}</div>
          <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginTop: '4px' }}>冻结</div>
        </div>
        <div style={{ flex: 1, padding: '16px', background: '#FFFFFF', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
          <div style={{ fontSize: '24px', fontWeight: 700, color: 'var(--color-accent)' }}>{groups.length}</div>
          <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginTop: '4px' }}>分组数</div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div style={{
        padding: '16px', background: '#FFFFFF', border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)', marginBottom: '16px',
        display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }}>
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              placeholder="搜索账号 / 姓名 / 手机号..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              style={{ ...inputStyle, paddingLeft: '32px', width: '260px' }}
            />
          </div>
          <select value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)} style={{ ...inputStyle, width: 'auto' }}>
            <option value="全部">全部分组</option>
            {groups.map((g) => <option key={g.id}>{g.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input ref={fileInputRef} type="file" accept=".json,.csv,.txt"
            style={{ display: 'none' }} onChange={handleFileImport} />
          <ActionButton variant="secondary" size="sm" onClick={handleDownloadTemplate}>
            下载模板
          </ActionButton>
          <ActionButton variant="secondary" size="sm" onClick={handleImportClick}>
            导入
          </ActionButton>
          <ActionButton variant="secondary" size="sm" onClick={handleBatchResetPassword}>
            批量重置密码
          </ActionButton>
          <ActionButton variant="secondary" size="sm" onClick={handleBatchSetGroup}>
            批量设分组
          </ActionButton>
          <ActionButton variant="danger" size="sm" onClick={handleBatchDelete}>
            批量删除
          </ActionButton>
        </div>
      </div>

      {/* Selected count info */}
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

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      ) : (
        <DataTable columns={columns} data={accounts} rowKey="id" />
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowModal(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '560px', maxHeight: '85vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>
              {editingAccount ? '编辑人员账号' : '添加人员账号'}
            </h3>

            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={labelStyle}>账号 <span style={{ color: 'var(--color-destructive)' }}>*</span></label>
                <input style={inputStyle} value={formData.account}
                  onChange={(e) => setFormData({ ...formData, account: e.target.value })}
                  placeholder="请输入登录账号" disabled={!!editingAccount} />
              </div>
              <div>
                <label style={labelStyle}>姓名 <span style={{ color: 'var(--color-destructive)' }}>*</span></label>
                <input style={inputStyle} value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入真实姓名" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>性别</label>
                  <select style={inputStyle} value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}>
                    <option>男</option><option>女</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>手机号</label>
                  <input style={inputStyle} value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="请输入手机号" />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>分组</label>
                  <select style={inputStyle} value={formData.group}
                    onChange={(e) => setFormData({ ...formData, group: e.target.value })}>
                    {groups.map((g) => <option key={g.id}>{g.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>职位</label>
                  <input style={inputStyle} value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    placeholder="请输入职位" />
                </div>
              </div>
              <div>
                <label style={labelStyle}>单位</label>
                <input style={inputStyle} value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  placeholder="请输入工作单位" />
              </div>
              <div>
                <label style={labelStyle}>备注</label>
                <textarea rows={2} style={{ ...inputStyle, resize: 'vertical' }} value={formData.remark}
                  onChange={(e) => setFormData({ ...formData, remark: e.target.value })}
                  placeholder="可选填写备注信息" />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', cursor: 'pointer' }}>
                <input type="checkbox" checked={formData.visibleInContacts} style={{ accentColor: 'var(--color-accent)' }}
                  onChange={(e) => setFormData({ ...formData, visibleInContacts: e.target.checked })} />
                在通讯录中可见
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowModal(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleSave}>
                {editingAccount ? '保存修改' : '确认添加'}
              </ActionButton>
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
                确定要删除账号 <strong>{showDeleteConfirm.name}</strong>（{showDeleteConfirm.account}）吗？此操作不可恢复。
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
                确定要删除选中的 <strong>{selectedIds.size}</strong> 个账号吗？此操作不可恢复。
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              <ActionButton variant="secondary" onClick={() => setShowBatchDelete(false)}>取消</ActionButton>
              <ActionButton variant="danger" onClick={confirmBatchDelete}>确认删除</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Group Management Modal */}
      {showGroupModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowGroupModal(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>
              {editingGroup ? '编辑分组' : '添加分组'}
            </h3>
            <div>
              <label style={labelStyle}>分组名称</label>
              <input style={inputStyle} value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="请输入分组名称"
                onKeyDown={(e) => { if (e.key === 'Enter') handleSaveGroup(); }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
              <ActionButton variant="secondary" onClick={() => setShowGroupModal(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleSaveGroup}>
                {editingGroup ? '保存' : '添加'}
              </ActionButton>
            </div>
            {/* Group List */}
            <div style={{ marginTop: '24px', borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '12px' }}>现有分组</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflow: 'auto' }}>
                {groups.map((g) => (
                  <div key={g.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--color-background)', borderRadius: 'var(--radius-sm)', fontSize: '13px' }}>
                    <span>{g.name}</span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => openEditGroup(g)} style={{ padding: '2px 6px', fontSize: '11px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-accent)' }}>编辑</button>
                      <button onClick={() => handleDeleteGroup(g.id)} style={{ padding: '2px 6px', fontSize: '11px', border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-destructive)' }}>删除</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Batch Set Group Modal */}
      {showBatchSetGroup && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowBatchSetGroup(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>批量设置分组</h3>
            <p style={{ fontSize: '13px', color: 'var(--color-secondary)', marginBottom: '16px' }}>
              为选中的 {selectedIds.size} 个账号设置分组
            </p>
            <div>
              <label style={labelStyle}>目标分组</label>
              <select style={inputStyle} value={batchGroupId}
                onChange={(e) => setBatchGroupId(e.target.value)}>
                <option value="">请选择分组</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '20px' }}>
              <ActionButton variant="secondary" onClick={() => setShowBatchSetGroup(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={confirmBatchSetGroup}>确认设置</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Import Preview Modal */}
      {showImport && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => { setShowImport(false); setImportPreview([]); }}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '600px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>导入预览 ({importPreview.length} 条)</h3>
            <div style={{ maxHeight: '300px', overflow: 'auto', marginBottom: '16px' }}>
              <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>账号</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>姓名</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>分组</th>
                    <th style={{ padding: '6px 8px', textAlign: 'left' }}>手机号</th>
                  </tr>
                </thead>
                <tbody>
                  {importPreview.map((p: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '4px 8px' }}>{p.account || '-'}</td>
                      <td style={{ padding: '4px 8px' }}>{p.name || '-'}</td>
                      <td style={{ padding: '4px 8px' }}>{p.group || '-'}</td>
                      <td style={{ padding: '4px 8px' }}>{p.phone || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <ActionButton variant="secondary" onClick={() => { setShowImport(false); setImportPreview([]); }}>取消</ActionButton>
              <ActionButton variant="primary" onClick={confirmImport}>确认导入</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PersonAccountManage;
