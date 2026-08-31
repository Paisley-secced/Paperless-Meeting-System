import React, { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { meetingsAPI, personsAPI, accountsAPI, MeetingPerson as ApiMeetingPerson, Meeting, PersonAccount } from '../../services/api';

// Internal display type aligned with API response
interface MeetingPerson extends ApiMeetingPerson {}

const PersonManagement: React.FC = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);
  const [persons, setPersons] = useState<MeetingPerson[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [filterRole, setFilterRole] = useState('全部');
  const [filterGroup, setFilterGroup] = useState('全部');
  const [filterStatus, setFilterStatus] = useState('全部');
  const [showAddModal, setShowAddModal] = useState(false);

  // 人员账号列表（用于选择导入）
  const [allPersons, setAllPersons] = useState<PersonAccount[]>([]);

  // Form state for add
  const [formName, setFormName] = useState('');
  const [formAccount, setFormAccount] = useState('');
  const [formRole, setFormRole] = useState('出席人员');
  const [formGroup, setFormGroup] = useState('');
  const [formDeskCard, setFormDeskCard] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formUnit, setFormUnit] = useState('');

  // 加载所有人员账号（用于下拉选择）
  const loadAllPersons = async () => {
    try {
      const data = await accountsAPI.listPersons();
      setAllPersons(data);
    } catch (err) {
      console.error('加载人员账号列表失败:', err);
    }
  };

  // Load available meetings
  useEffect(() => {
    meetingsAPI.list().then((data) => {
      setMeetings(data);
      // Try to restore meeting context from sessionStorage
      const savedMeetingId = sessionStorage.getItem('admin_selected_meeting_id');
      if (savedMeetingId) {
        const id = parseInt(savedMeetingId, 10);
        if (!isNaN(id) && data.some((m) => m.id === id)) {
          setSelectedMeetingId(id);
          return;
        }
      }
      if (data.length > 0 && !selectedMeetingId) {
        setSelectedMeetingId(data[0].id);
      }
    }).catch((err) => {
      setMessage('加载会议列表失败: ' + (err.message || '未知错误'));
    });
    loadAllPersons();
  }, []);

  const loadPersons = useCallback(async (meetingId: number, params?: { search?: string; role?: string; group?: string; status?: string }) => {
    if (!meetingId) return;
    setLoading(true);
    try {
      const data = await personsAPI.list(meetingId, params);
      setPersons(data);
    } catch (err: any) {
      setMessage('加载人员列表失败: ' + (err.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  }, []);

  // Reload persons when meeting or filters change
  useEffect(() => {
    if (!selectedMeetingId) return;
    const params: { search?: string; role?: string; group?: string; status?: string } = {};
    if (searchText.trim()) params.search = searchText.trim();
    if (filterRole !== '全部') params.role = filterRole;
    if (filterGroup !== '全部') params.group = filterGroup;
    if (filterStatus !== '全部') params.status = filterStatus;
    loadPersons(selectedMeetingId, params);
  }, [selectedMeetingId, searchText, filterRole, filterGroup, filterStatus, loadPersons]);

  // Persist meeting selection
  const handleMeetingChange = (meetingId: number) => {
    setSelectedMeetingId(meetingId);
    sessionStorage.setItem('admin_selected_meeting_id', String(meetingId));
    // Reset filters
    setSearchText('');
    setFilterRole('全部');
    setFilterGroup('全部');
    setFilterStatus('全部');
  };

  const groups = Array.from(new Set(persons.map((p) => p.group).filter(Boolean)));

  // 从人员账号选择后自动填充表单
  const handleSelectPerson = (personId: number) => {
    const person = allPersons.find(p => p.id === personId);
    if (person) {
      setFormName(person.name || '');
      setFormAccount(person.account || '');
      setFormGroup(person.group || '');
      setFormPosition(person.position || '');
      setFormUnit(person.unit || '');
    }
  };

  const handleAdd = async () => {
    if (!selectedMeetingId || !formName.trim() || !formAccount.trim()) {
      setMessage('姓名和账号为必填项');
      return;
    }
    try {
      // 从 allPersons 中查找当前选中人员的完整信息，匹配 person_accounts 的 id
      const selectedPerson = allPersons.find(p => p.account === formAccount.trim());
      const personId = selectedPerson?.id; // 关联到 person_accounts 的 id

      await personsAPI.add(selectedMeetingId, {
        account: formAccount.trim(),
        name: formName.trim(),
        role: formRole,
        group: formGroup,
        desk_card: formDeskCard.trim(),
        position: formPosition.trim(),
        unit: formUnit.trim(),
        person_id: personId, // meeting_persons.person_id = person_accounts.id
      });
      setShowAddModal(false);
      setFormName('');
      setFormAccount('');
      setFormRole('出席人员');
      setFormGroup('');
      setFormDeskCard('');
      setFormPosition('');
      setFormUnit('');
      setMessage('人员添加成功');
      loadPersons(selectedMeetingId);
      // 刷新人员账号列表（可能有新增）
      loadAllPersons();
    } catch (err: any) {
      setMessage('添加人员失败: ' + (err.message || '未知错误'));
    }
  };

  const handleToggleStatus = async (record: MeetingPerson) => {
    if (!selectedMeetingId) return;
    try {
      await personsAPI.toggleStatus(selectedMeetingId, record.id);
      setMessage('状态切换成功');
      loadPersons(selectedMeetingId);
    } catch (err: any) {
      setMessage('状态切换失败: ' + (err.message || '未知错误'));
    }
  };

  const handleDelete = async (record: MeetingPerson) => {
    if (!selectedMeetingId) return;
    if (!window.confirm(`确定要删除人员 "${record.name}" 吗？`)) return;
    try {
      await personsAPI.remove(selectedMeetingId, record.id);
      setMessage('人员已删除');
      loadPersons(selectedMeetingId);
    } catch (err: any) {
      setMessage('删除人员失败: ' + (err.message || '未知错误'));
    }
  };

  const handleExport = async () => {
    if (!selectedMeetingId) return;
    try {
      await personsAPI.exportPersons(selectedMeetingId);
      setMessage('导出成功');
    } catch (err: any) {
      setMessage('导出失败: ' + (err.message || '未知错误'));
    }
  };

  const columns: Column<MeetingPerson>[] = [
    {
      key: 'name', title: '姓名', dataIndex: 'name',
      render: (v: string) => <span style={{ fontWeight: 500 }}>{v}</span>,
    },
    { key: 'account', title: '账号', dataIndex: 'account' },
    {
      key: 'role', title: '角色', dataIndex: 'role',
      render: (v: string) => {
        const colors: Record<string, string> = { '出席人员': '#0369A1', '列席人员': '#D97706', '工作人员': '#64748B' };
        return <span style={{ padding: '2px 10px', background: `${colors[v]}14`, color: colors[v] || '#64748B', borderRadius: '12px', fontSize: '12px', fontWeight: 500 }}>{v}</span>;
      },
    },
    { key: 'group', title: '分组', dataIndex: 'group' },
    {
      key: 'status', title: '状态', dataIndex: 'status',
      render: (v: string) => {
        const isActive = v === '出席' || v === 'active';
        const color = isActive ? 'var(--color-success)' : 'var(--color-destructive)';
        return <span style={{ color, fontWeight: 500, fontSize: '12px' }}>
          <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: color, marginRight: '6px' }} />
          {v}
        </span>;
      },
    },
    { key: 'desk_card', title: '桌牌', dataIndex: 'desk_card', render: (v: string) => v || '-' },
    {
      key: 'actions', title: '操作', dataIndex: 'id' as any,
      render: (_: any, record: MeetingPerson) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          <ActionButton
            variant="ghost" size="sm"
            onClick={() => handleToggleStatus(record)}
          >{record.status === '出席' || record.status === 'active' ? '设为请假' : '设为出席'}</ActionButton>
          <ActionButton variant="ghost" size="sm" onClick={() => handleDelete(record)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
        </div>
      ),
    },
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', transition: 'border-color var(--transition-fast)',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>人员管理</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <ActionButton variant="secondary" size="md" onClick={handleExport}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            导出
          </ActionButton>
          <ActionButton variant="primary" size="md" onClick={() => { setShowAddModal(true); }} disabled={!selectedMeetingId}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            添加人员
          </ActionButton>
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

      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '13px', fontWeight: 500, color: 'var(--color-secondary)', whiteSpace: 'nowrap' }}>选择会议：</label>
          <select
            value={selectedMeetingId || ''}
            onChange={(e) => handleMeetingChange(Number(e.target.value))}
            style={{ ...inputStyle, background: '#FFF', minWidth: '240px' }}
          >
            {meetings.length === 0 && <option value="">暂无会议</option>}
            {meetings.map((m) => (
              <option key={m.id} value={m.id}>{m.name} ({m.date})</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <input
          placeholder="搜索姓名/账号..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{ ...inputStyle, flex: 1, maxWidth: '240px' }}
          onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
        />
        <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)}
          style={{ ...inputStyle, background: '#FFF' }}>
          <option>全部</option>
          <option>出席人员</option>
          <option>列席人员</option>
          <option>工作人员</option>
        </select>
        <select value={filterGroup} onChange={(e) => setFilterGroup(e.target.value)}
          style={{ ...inputStyle, background: '#FFF' }}>
          <option>全部</option>
          {groups.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          style={{ ...inputStyle, background: '#FFF' }}>
          <option>全部</option>
          <option>出席</option>
          <option>请假</option>
        </select>
      </div>

      <DataTable columns={columns} data={persons} rowKey="id" loading={loading} />

      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setShowAddModal(false)}>
          <div style={{ background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px', width: '90%', maxWidth: '520px', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>添加人员</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              {/* 强制从人员账号选择下拉框 */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>
                  选择人员账号 <span style={{ color: 'var(--color-destructive)' }}>*</span>
                </label>
                <select
                  value={formAccount}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      const person = allPersons.find(p => p.account === val);
                      if (person) {
                        setFormAccount(person.account);
                        setFormName(person.name || '');
                        setFormGroup(person.group || '');
                        setFormPosition(person.position || '');
                        setFormUnit(person.unit || '');
                      }
                    } else {
                      setFormAccount('');
                      setFormName('');
                      setFormGroup('');
                      setFormPosition('');
                      setFormUnit('');
                    }
                  }}
                  style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF' }}
                >
                  <option value="">-- 请选择人员 --</option>
                  {allPersons.filter(p => p.status === '正常').map((p) => (
                    <option key={p.id} value={p.account}>{p.name}（{p.account}）{p.group ? `- ${p.group}` : ''}</option>
                  ))}
                </select>
                <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '4px' }}>
                  必须从列表中选择，确保账号已存在。如果账号不在列表中，请先在「系统设置 → 人员账号」中添加
                </div>
              </div>

              {/* 姓名 - 自动填充，只读 */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>姓名</label>
                <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none', background: '#F1F5F9' }} value={formName} readOnly />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>角色</label>
                  <select style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formRole} onChange={(e) => setFormRole(e.target.value)}>
                    <option>出席人员</option>
                    <option>列席人员</option>
                    <option>工作人员</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>分组</label>
                  <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none', background: '#F1F5F9' }} value={formGroup} readOnly />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>桌牌号</label>
                  <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="例：A01" value={formDeskCard} onChange={(e) => setFormDeskCard(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>职位</label>
                  <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none', background: '#F1F5F9' }} value={formPosition} readOnly />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>单位</label>
                <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none', background: '#F1F5F9' }} value={formUnit} readOnly />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => setShowAddModal(false)}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleAdd} disabled={!formAccount}>确认添加</ActionButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PersonManagement;