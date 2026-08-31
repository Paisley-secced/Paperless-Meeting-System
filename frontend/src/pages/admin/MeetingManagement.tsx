import React, { useState, useEffect, useCallback } from 'react';
import DataTable, { Column } from '../../components/DataTable';
import ActionButton from '../../components/ActionButton';
import { meetingsAPI, Meeting as ApiMeeting, MeetingCreate } from '../../services/api';

// Internal display type aligned with API response
interface Meeting extends ApiMeeting {}

const MeetingManagement: React.FC = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [filterType, setFilterType] = useState('全部');
  const [filterStatus, setFilterStatus] = useState('全部');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<string>('');
  const [backgroundFile, setBackgroundFile] = useState<File | null>(null);

  // Form state for add/edit
  const [formName, setFormName] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formRoom, setFormRoom] = useState('');
  const [formType, setFormType] = useState('办公会');
  const [formStatus, setFormStatus] = useState('未开始');
  const [formSchedule, setFormSchedule] = useState('');
  const [formSignInEnabled, setFormSignInEnabled] = useState(true);
  const [formFileExportEnabled, setFormFileExportEnabled] = useState(true);
  const [showNoticeModal, setShowNoticeModal] = useState(false);

  const loadMeetings = useCallback(async (params?: { name?: string; type?: string; status?: string }) => {
    setLoading(true);
    try {
      const apiParams: { name?: string; type?: string; status?: string } = {};
      if (params?.name) apiParams.name = params.name;
      if (params?.type) apiParams.type = params.type;
      if (params?.status) apiParams.status = params.status;
      const data = await meetingsAPI.list(apiParams);
      setMeetings(data);
    } catch (err: any) {
      setMessage('加载会议列表失败: ' + (err.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  // When filter changes, trigger API search
  useEffect(() => {
    const params: { name?: string; type?: string; status?: string } = {};
    if (searchText.trim()) params.name = searchText.trim();
    if (filterType !== '全部') params.type = filterType;
    if (filterStatus !== '全部') params.status = filterStatus;
    loadMeetings(params);
  }, [searchText, filterType, filterStatus, loadMeetings]);

  const BACKGROUND_OPTIONS = [
  { value: 'red.png', label: '红色主题1' },
  { value: 'red-1.png', label: '红色主题2' },
  { value: 'red-2.png', label: '红色主题3' },
  { value: 'blue.png', label: '蓝色主题1' },
  { value: 'blue-1.png', label: '蓝色主题2' },
  { value: '', label: '默认背景' }, // 空字符串表示使用默认背景
  ];

  const resetForm = () => {
    setFormName('');
    setFormDate('');
    setFormTime('');
    setFormLocation('');
    setFormRoom('');
    setFormType('办公会');
    setFormStatus('未开始');
    setFormSchedule('');
    setFormSignInEnabled(true);
    setFormFileExportEnabled(true);
    setBackgroundImage('');
    setBackgroundFile(null);
  };

  const openEditModal = (meeting: Meeting) => {
    setEditingMeeting(meeting);
    setFormName(meeting.name);
    setFormDate(meeting.date);
    setFormTime(meeting.time);
    setFormLocation(meeting.location || '');
    setFormRoom(meeting.room || '');
    setFormType(meeting.type);
    setFormStatus(meeting.status || '未开始');
    setFormSchedule(meeting.schedule || '');
    setFormSignInEnabled(meeting.sign_in_enabled === 1);
    setFormFileExportEnabled(meeting.file_export_enabled === 1);
    setShowEditModal(true);
  };

  const doCreate = async () => {
    if (!formName.trim() || !formDate.trim()) {
      setMessage('会议名称和日期为必填项');
      return;
    }
    try {
      const data: MeetingCreate = {
        name: formName.trim(),
        date: formDate.trim(),
        time: formTime.trim(),
        type: formType,
        status: formStatus,
        location: formLocation.trim(),
        room: formRoom.trim(),
        schedule: formSchedule.trim(),
        sign_in_enabled: formSignInEnabled ? 1 : 0,
        file_export_enabled: formFileExportEnabled ? 1 : 0,
        background_image: backgroundImage,  // 新增
      };
      await meetingsAPI.create(data);
      setShowAddModal(false);
      resetForm();
      setMessage('会议创建成功');
      loadMeetings(searchText ? { name: searchText } : undefined);
    } catch (err: any) {
      setMessage('创建会议失败: ' + (err.message || '未知错误'));
    }
  };

  const handleCreate = () => {
    // 先做简单校验，避免空表单也弹窗
    if (!formName.trim() || !formDate.trim()) {
      setMessage('会议名称和日期为必填项');
      return;
    }
    setShowNoticeModal(true);
  };

  const handleUpdate = async () => {
    if (!editingMeeting || !formName.trim() || !formDate.trim()) {
      setMessage('会议名称和日期为必填项');
      return;
    }
    try {
      await meetingsAPI.update(editingMeeting.id, {
        name: formName.trim(),
        date: formDate.trim(),
        time: formTime.trim(),
        type: formType,
        status: formStatus,
        location: formLocation.trim(),
        room: formRoom.trim(),
        schedule: formSchedule.trim(),
        sign_in_enabled: formSignInEnabled ? 1 : 0,
        file_export_enabled: formFileExportEnabled ? 1 : 0,
        background_image: backgroundImage,
      });
      setShowEditModal(false);
      setEditingMeeting(null);
      resetForm();
      setMessage('会议更新成功');
      loadMeetings(searchText ? { name: searchText } : undefined);
    } catch (err: any) {
      setMessage('更新会议失败: ' + (err.message || '未知错误'));
    }
  };

  // 快速切换会议状态
  const handleChangeStatus = async (meeting: Meeting, newStatus: string) => {
    if (!window.confirm(`确定将会议 "${meeting.name}" 状态改为 "${newStatus}" 吗？`)) return;
    try {
      await meetingsAPI.update(meeting.id, { status: newStatus });
      setMessage(`会议状态已更新为 ${newStatus}`);
      loadMeetings(searchText ? { name: searchText } : undefined);
    } catch (err: any) {
      setMessage('更新会议状态失败: ' + (err.message || '未知错误'));
    }
  };

  const handleDelete = async (meeting: Meeting) => {
    if (!window.confirm(`确定要删除会议 "${meeting.name}" 吗？此操作不可恢复。`)) return;
    try {
      await meetingsAPI.remove(meeting.id);
      setMessage('会议已删除');
      loadMeetings(searchText ? { name: searchText } : undefined);
    } catch (err: any) {
      setMessage('删除会议失败: ' + (err.message || '未知错误'));
    }
  };

  const handleCopy = async (meeting: Meeting) => {
    try {
      await meetingsAPI.copy(meeting.id);
      setMessage('会议已复制');
      loadMeetings(searchText ? { name: searchText } : undefined);
    } catch (err: any) {
      setMessage('复制会议失败: ' + (err.message || '未知错误'));
    }
  };

  // 状态颜色映射
  const statusColors: Record<string, string> = {
    '未开始': '#D97706',
    '进行中': '#16A34A',
    '已结束': '#64748B',
  };

  // 状态列表
  const statusList = ['未开始', '进行中', '已结束'];

  const columns: Column<Meeting>[] = [
    { key: 'name', title: '会议名称', dataIndex: 'name', render: (v: string) => <span style={{ fontWeight: 500 }}>{v}</span> },
    { key: 'date', title: '日期', dataIndex: 'date' },
    { key: 'time', title: '时间', dataIndex: 'time' },
    { key: 'type', title: '类型', dataIndex: 'type', render: (v: string) => (
      <span style={{ padding: '2px 10px', background: 'var(--color-muted)', borderRadius: '12px', fontSize: '12px' }}>{v}</span>
    )},
    { 
      key: 'status', 
      title: '会议状态', 
      dataIndex: 'status', 
      render: (v: string, record: Meeting) => {
        const color = statusColors[v] || '#64748B';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ color, fontWeight: 500, fontSize: '12px' }}>
              <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: color, marginRight: '6px' }} />
              {v}
            </span>
            {/* 状态切换按钮组 */}
            <div style={{ display: 'flex', gap: '2px' }}>
              {statusList.map(status => (
                <button
                  key={status}
                  onClick={() => handleChangeStatus(record, status)}
                  disabled={v === status}
                  style={{
                    padding: '1px 6px',
                    fontSize: '10px',
                    border: v === status ? '2px solid var(--color-accent)' : '1px solid var(--color-border)',
                    borderRadius: '3px',
                    background: v === status ? 'var(--color-accent)' : 'transparent',
                    color: v === status ? '#FFF' : 'var(--color-secondary)',
                    cursor: v === status ? 'default' : 'pointer',
                    opacity: v === status ? 1 : 0.6,
                  }}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        );
      }
    },
    { key: 'actions', title: '操作', dataIndex: 'id' as any, render: (_: any, record: Meeting) => (
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <ActionButton variant="ghost" size="sm" onClick={() => openEditModal(record)}>编辑</ActionButton>
        <ActionButton variant="ghost" size="sm" onClick={() => handleCopy(record)}>复制</ActionButton>
        <ActionButton variant="ghost" size="sm" onClick={() => handleDelete(record)} style={{ color: 'var(--color-destructive)' }}>删除</ActionButton>
      </div>
    )},
  ];

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', transition: 'border-color var(--transition-fast)',
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600 }}>会议信息管理</h2>
        <ActionButton variant="primary" size="md" onClick={() => { resetForm(); setShowAddModal(true); }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          添加会议
        </ActionButton>
      </div>

      {message && (
        <div style={{
          padding: '10px 16px', marginBottom: '16px', borderRadius: 'var(--radius-sm)',
          fontSize: '13px', background: 'var(--color-background)', border: '1px solid var(--color-border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span>{message}</span>
          <button onClick={() => setMessage(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '14px', color: 'var(--color-secondary)' }}>×</button>
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
        <input
          placeholder="搜索会议名称..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{
            flex: 1, maxWidth: '300px', padding: '8px 14px', fontSize: '13px',
            border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)',
            outline: 'none', transition: 'border-color var(--transition-fast)',
          }}
          onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
          onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
        />
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{
          padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-sm)', background: '#FFF', outline: 'none',
        }}>
          <option>全部</option>
          <option>办公会</option>
          <option>评审会</option>
          <option>专题会</option>
          <option>培训会</option>
        </select>
        
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={{
          padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-sm)', background: '#FFF', outline: 'none',
        }}>
          <option>全部</option>
          <option>未开始</option>
          <option>进行中</option>
          <option>已结束</option>
        </select>
      </div>

      <DataTable columns={columns} data={meetings} rowKey="id" loading={loading} />

      {/* Add Modal */}
      {showAddModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }} onClick={() => { setShowAddModal(false); resetForm(); }}>
          <div style={{
            background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px',
            width: '90%', maxWidth: '560px', maxHeight: '80vh', overflow: 'auto',
          }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>添加会议</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议名称</label>
                <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="请输入会议名称" value={formName} onChange={(e) => setFormName(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>日期</label>
                  <input type="date" style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formDate} onChange={(e) => setFormDate(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>时间</label>
                  <input type="text" style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="例: 09:00-17:00" value={formTime} onChange={(e) => setFormTime(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>地点</label>
                  <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="请输入会议地点" value={formLocation} onChange={(e) => setFormLocation(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议室</label>
                  <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="请输入会议室" value={formRoom} onChange={(e) => setFormRoom(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议类型</label>
                  <select style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formType} onChange={(e) => setFormType(e.target.value)}>
                    <option>办公会</option><option>评审会</option><option>专题会</option><option>培训会</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议状态</label>
                  <select style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formStatus} onChange={(e) => setFormStatus(e.target.value)}>
                    <option>未开始</option>
                    <option>进行中</option>
                    <option>已结束</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议日程</label>
                <textarea rows={3} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none', resize: 'vertical' }} placeholder="请输入会议日程安排" value={formSchedule} onChange={(e) => setFormSchedule(e.target.value)} />
                  <div>
  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议背景图片</label>
  <select
    value={backgroundImage}
    onChange={(e) => setBackgroundImage(e.target.value)}
    style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }}
  >
    {BACKGROUND_OPTIONS.map(opt => (
      <option key={opt.value} value={opt.value}>{opt.label}</option>
    ))}
  </select>
  {backgroundImage && (
    <div style={{ marginTop: '8px', width: '100px', height: '60px', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
      <img src={`/uploads/${backgroundImage}`} alt="背景预览" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  )}
</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <input type="checkbox" checked={formSignInEnabled} onChange={(e) => setFormSignInEnabled(e.target.checked)} /> 开启会前签到
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <input type="checkbox" checked={formFileExportEnabled} onChange={(e) => setFormFileExportEnabled(e.target.checked)} /> 允许文件带走
                </label>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => { setShowAddModal(false); resetForm(); }}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleCreate}>确认添加</ActionButton>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
        }} onClick={() => { setShowEditModal(false); setEditingMeeting(null); resetForm(); }}>
          <div style={{
            background: '#FFF', borderRadius: 'var(--radius-lg)', padding: '28px',
            width: '90%', maxWidth: '560px', maxHeight: '80vh', overflow: 'auto',
          }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '20px' }}>编辑会议</h3>
            <div style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议名称</label>
                <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="请输入会议名称" value={formName} onChange={(e) => setFormName(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>日期</label>
                  <input type="date" style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formDate} onChange={(e) => setFormDate(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>时间</label>
                  <input type="text" style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="例: 09:00-17:00" value={formTime} onChange={(e) => setFormTime(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>地点</label>
                  <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="请输入会议地点" value={formLocation} onChange={(e) => setFormLocation(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议室</label>
                  <input style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} placeholder="请输入会议室" value={formRoom} onChange={(e) => setFormRoom(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议类型</label>
                  <select style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formType} onChange={(e) => setFormType(e.target.value)}>
                    <option>办公会</option><option>评审会</option><option>专题会</option><option>培训会</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议状态</label>
                  <select style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none' }} value={formStatus} onChange={(e) => setFormStatus(e.target.value)}>
                    <option>未开始</option>
                    <option>进行中</option>
                    <option>已结束</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议日程</label>
                <textarea rows={3} style={{ width: '100%', padding: '8px 12px', fontSize: '13px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)', outline: 'none', resize: 'vertical' }} placeholder="请输入会议日程安排" value={formSchedule} onChange={(e) => setFormSchedule(e.target.value)} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <input type="checkbox" checked={formSignInEnabled} onChange={(e) => setFormSignInEnabled(e.target.checked)} /> 开启会前签到
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                  <input type="checkbox" checked={formFileExportEnabled} onChange={(e) => setFormFileExportEnabled(e.target.checked)} /> 允许文件带走
                </label>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
              <ActionButton variant="secondary" onClick={() => { setShowEditModal(false); setEditingMeeting(null); resetForm(); }}>取消</ActionButton>
              <ActionButton variant="primary" onClick={handleUpdate}>确认保存</ActionButton>
            </div>
          </div>
        </div>
      )}
      <div>
  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>会议背景图片</label>
  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
    <input
      type="file"
      accept="image/*"
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) {
          setBackgroundFile(file);
          const reader = new FileReader();
          reader.onload = () => setBackgroundImage(reader.result as string);
          reader.readAsDataURL(file);
        }
      }}
      style={{ flex: 1 }}
    />
    {backgroundImage && (
      <div style={{ width: '60px', height: '40px', borderRadius: '4px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
        <img src={backgroundImage} alt="背景预览" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    )}
  </div>
  <div style={{ fontSize: '11px', color: 'var(--color-secondary)', marginTop: '4px' }}>
    建议尺寸: 1920x1080，仅支持 jpg/png
  </div>
</div>
      {/* 会议须知弹窗 */}
{showNoticeModal && (
  <div style={{
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  }} onClick={() => setShowNoticeModal(false)}>
    <div style={{
      background: '#FFF',
      borderRadius: 'var(--radius-lg)',
      padding: '32px',
      maxWidth: '480px',
      width: '90%',
      boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
    }} onClick={(e) => e.stopPropagation()}>
      <h3 style={{
        fontSize: '20px',
        fontWeight: 700,
        marginBottom: '16px',
        color: 'var(--color-foreground)',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}>
        <span style={{ fontSize: '24px' }}>📢</span> 会议须知
      </h3>
      <div style={{
        fontSize: '14px',
        lineHeight: '1.8',
        color: 'var(--color-secondary)',
        marginBottom: '24px',
        padding: '16px',
        background: 'var(--color-background)',
        borderRadius: 'var(--radius-sm)',
      }}>
        <p style={{ margin: '4px 0' }}>1. 会议内容属于内部机密，请勿外泄。</p>
        <p style={{ margin: '4px 0' }}>2. 会议文件仅限参会人员查阅，严禁转发。</p>
        <p style={{ margin: '4px 0' }}>3. 请确保会议资料在会议结束后妥善保管或销毁。</p>
        <p style={{ margin: '4px 0' }}>4. 未经授权，不得复制、传播会议材料。</p>
        <p style={{ margin: '4px 0' }}>5. 如有违反保密规定，将承担相应责任。</p>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
        <button
          onClick={() => setShowNoticeModal(false)}
          style={{
            padding: '8px 20px',
            background: 'var(--color-muted)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer',
            color: 'var(--color-foreground)',
          }}
        >
          取消
        </button>
        <button
          onClick={() => {
            setShowNoticeModal(false);
            doCreate();
          }}
          style={{
            padding: '8px 24px',
            background: 'var(--color-primary)',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            color: '#FFF',
          }}
        >
          同意并创建
        </button>
      </div>
    </div>
  </div>
)}
    </div>
  );
};

export default MeetingManagement;