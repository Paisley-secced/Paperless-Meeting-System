import React, { useState, useEffect } from 'react';
import ActionButton from '../../components/ActionButton';
import { configAPI } from '../../services/api';

const ParamConfig: React.FC = () => {
  const [configs, setConfigs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadConfigs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await configAPI.getAll();
      setConfigs(data);
    } catch (e: any) {
      setError('加载配置失败: ' + (e.message || '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfigs();
  }, []);

  const handleSaveAll = async () => {
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      await configAPI.update(configs);
      setSuccess('所有配置已保存');
      setTimeout(() => setSuccess(null), 3000);
    } catch (e: any) {
      setError('保存配置失败: ' + (e.message || '未知错误'));
    } finally {
      setSaving(false);
    }
  };

  const updateConfig = (key: string, value: string) => {
    setConfigs((prev) => ({ ...prev, [key]: value }));
  };

  const updateBoolConfig = (key: string, value: boolean) => {
    setConfigs((prev) => ({ ...prev, [key]: value ? '1' : '0' }));
  };

  const cardStyle: React.CSSProperties = {
    background: '#FFFFFF', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-lg)', padding: '24px',
  };

  const inputStyle: React.CSSProperties = {
    padding: '8px 14px', fontSize: '13px', border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)', outline: 'none', background: '#FFF',
    transition: 'border-color var(--transition-fast)',
  };

  const sectionTitleStyle: React.CSSProperties = {
    fontSize: '16px', fontWeight: 600, marginBottom: '20px',
    display: 'flex', alignItems: 'center', gap: '10px',
  };

  const getStr = (key: string, def: string = ''): string => {
    return configs[key] !== undefined ? configs[key] : def;
  };

  const getBool = (key: string, def: boolean = false): boolean => {
    if (configs[key] === undefined) return def;
    return configs[key] === '1' || configs[key] === 'true';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 600, color: 'var(--color-foreground)' }}>参数配置</h2>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {error && (
            <div style={{ padding: '6px 12px', background: 'rgba(220,38,38,0.08)', borderRadius: 'var(--radius-sm)', color: 'var(--color-destructive)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>{error}</span>
              <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: '14px' }}>&times;</button>
            </div>
          )}
          {success && (
            <div style={{ padding: '6px 12px', background: 'rgba(22,163,74,0.08)', borderRadius: 'var(--radius-sm)', color: 'var(--color-success)', fontSize: '13px' }}>
              {success}
            </div>
          )}
          <ActionButton variant="primary" size="md" onClick={handleSaveAll} disabled={saving}>
            {saving ? '保存中...' : '保存全部配置'}
          </ActionButton>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-secondary)' }}>加载中...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Site URL Config */}
          <div style={cardStyle}>
            <h3 style={sectionTitleStyle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>
              网站配置
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '16px', alignItems: 'end', maxWidth: '560px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>H5页面地址</label>
                <input
                  value={getStr('site_url')}
                  onChange={(e) => updateConfig('site_url', e.target.value)}
                  style={{ ...inputStyle, width: '100%' }}
                  onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
                  onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
                  placeholder="https://meeting.example.com/h5"
                />
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <ActionButton variant="secondary" size="md" onClick={() => { navigator.clipboard?.writeText(getStr('site_url')); alert('已复制到剪贴板'); }}>复制</ActionButton>
              </div>
            </div>
          </div>

          {/* APP Config */}
          <div style={cardStyle}>
            <h3 style={sectionTitleStyle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
              APP配置
            </h3>
            <div style={{ display: 'grid', gap: '20px', maxWidth: '640px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>有会议首页显示样式</label>
                  <select
                    value={getStr('meeting_home_style', 'default')}
                    onChange={(e) => updateConfig('meeting_home_style', e.target.value)}
                    style={{ ...inputStyle, width: '100%' }}>
                    <option value="default">默认样式</option>
                    <option value="compact">紧凑样式</option>
                    <option value="detailed">详细样式</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>无会议首页显示样式</label>
                  <select
                    value={getStr('no_meeting_home_style', 'default')}
                    onChange={(e) => updateConfig('no_meeting_home_style', e.target.value)}
                    style={{ ...inputStyle, width: '100%' }}>
                    <option value="default">默认样式</option>
                    <option value="empty">空白样式</option>
                    <option value="guide">引导样式</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={getBool('watermark_enabled', true)}
                    onChange={(e) => updateBoolConfig('watermark_enabled', e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  开启水印显示
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>倒计时（分钟）</label>
                  <input
                    type="number"
                    value={getStr('countdown_minutes', '5')}
                    onChange={(e) => updateConfig('countdown_minutes', e.target.value)}
                    style={{ ...inputStyle, width: '100px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>字体大小</label>
                  <select
                    value={getStr('font_size', 'medium')}
                    onChange={(e) => updateConfig('font_size', e.target.value)}
                    style={{ ...inputStyle, width: '100%' }}>
                    <option value="small">小号</option>
                    <option value="medium">中号</option>
                    <option value="large">大号</option>
                    <option value="xlarge">特大号</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>主持人平板显示</label>
                  <select
                    value={getStr('host_tablet_display', 'standard')}
                    onChange={(e) => updateConfig('host_tablet_display', e.target.value)}
                    style={{ ...inputStyle, width: '100%' }}>
                    <option value="standard">标准模式</option>
                    <option value="extended">扩展模式</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={getBool('reading_mode_enabled', false)}
                    onChange={(e) => updateBoolConfig('reading_mode_enabled', e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  开启阅读模式
                </label>
              </div>
            </div>
          </div>

          {/* Desk Card Config */}
          <div style={cardStyle}>
            <h3 style={sectionTitleStyle}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
              电子桌牌配置
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>设备地址</label>
                  <input
                    value={getStr('desk_card_device_address')}
                    onChange={(e) => updateConfig('desk_card_device_address', e.target.value)}
                    style={{ ...inputStyle, width: '100%' }}
                    onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
                    onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
                    placeholder="192.168.1.100"
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>账号</label>
                    <input
                      value={getStr('desk_card_account')}
                      onChange={(e) => updateConfig('desk_card_account', e.target.value)}
                      style={{ ...inputStyle, width: '100%' }}
                      onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
                      onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
                      placeholder="admin"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>密码</label>
                    <input
                      type="password"
                      value={getStr('desk_card_password')}
                      onChange={(e) => updateConfig('desk_card_password', e.target.value)}
                      style={{ ...inputStyle, width: '100%' }}
                      onFocus={(e) => e.currentTarget.style.borderColor = 'var(--color-accent)'}
                      onBlur={(e) => e.currentTarget.style.borderColor = 'var(--color-border)'}
                      placeholder="******"
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px' }}>桌牌样式</label>
                  <select
                    value={getStr('desk_card_style', 'standard')}
                    onChange={(e) => updateConfig('desk_card_style', e.target.value)}
                    style={{ ...inputStyle, width: '100%' }}>
                    <option value="standard">标准样式（姓名+职务）</option>
                    <option value="simple">简约样式（仅姓名）</option>
                    <option value="formal">正式样式（姓名+单位+职务）</option>
                  </select>
                </div>
              </div>

              {/* Desk Card Preview */}
              <div style={{
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-background)',
                padding: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexDirection: 'column',
                gap: '12px',
              }}>
                <span style={{ fontSize: '11px', color: 'var(--color-secondary)' }}>桌牌预览</span>
                <div style={{
                  width: '180px', height: '100px',
                  background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  fontSize: '18px',
                  fontWeight: 600,
                  fontFamily: 'var(--font-display)',
                  boxShadow: '0 4px 16px rgba(15,23,42,0.3)',
                  letterSpacing: '2px',
                }}>
                  张三
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ParamConfig;
