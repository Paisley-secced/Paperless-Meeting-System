import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { appAPI, authAPI, type UserInfo } from '../../services/api';

interface MenuItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  showArrow?: boolean;
  danger?: boolean;
  desktopOnly?: boolean;
  extra?: React.ReactNode;
}

const AppProfile: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserInfo | null>(null);
  const [brightness, setBrightness] = useState(80);
  const [isDesktop] = useState(() => {
    const params = new URLSearchParams(window.location.hash.split('?')[1] || '');
    return params.get('mode') === 'desktop';
  });
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showEditProfile, setShowEditProfile] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await appAPI.getProfile();
      setProfile(data);
    } catch (err) {
      console.error('加载个人信息失败:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      await authAPI.changePassword(oldPassword, newPassword);
      alert('密码修改成功');
      setShowPasswordModal(false);
      setOldPassword('');
      setNewPassword('');
    } catch (err) {
      console.error('密码修改失败:', err);
      alert('密码修改失败');
    }
  };

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (err) {
      console.error('退出登录失败:', err);
    } finally {
      navigate('/login');
    }
  };

  const handleUpdateProfile = async () => {
    try {
      if (profile) {
        await appAPI.updateProfile({ name: profile.name, phone: profile.phone, unit: profile.unit });
        await loadProfile();
        setShowEditProfile(false);
      }
    } catch (err) {
      console.error('更新资料失败:', err);
    }
  };

  const menuItems: MenuItem[] = [
    {
      key: 'profile', label: '个人资料', showArrow: true,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
        </svg>
      ),
    },
    {
      key: 'password', label: '修改密码', showArrow: true,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      ),
    },
    {
      key: 'favorites', label: '我的收藏夹', showArrow: true,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      ),
    },
    {
      key: 'brightness', label: '调整亮度', showArrow: false, desktopOnly: false,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
          <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </svg>
      ),
      extra: !isDesktop ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="range"
            min="20" max="100" value={brightness}
            onChange={(e) => setBrightness(Number(e.target.value))}
            style={{
              width: '100px', accentColor: 'var(--color-accent)',
            }}
          />
          <span style={{ fontSize: '12px', color: 'var(--color-secondary)', minWidth: '32px' }}>{brightness}%</span>
        </div>
      ) : undefined,
    },
    {
      key: 'permission', label: '权限检测', showArrow: true, desktopOnly: false,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        </svg>
      ),
    },
    {
      key: 'version', label: '版本更新', showArrow: true, desktopOnly: false,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>
        </svg>
      ),
    },
    {
      key: 'logout', label: '退出登录', showArrow: false, danger: true,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
      ),
    },
  ];

  const filteredMenuItems = menuItems.filter(item => {
    if (item.desktopOnly === true && isDesktop) return false;
    return true;
  });

  const handleMenuItemClick = (item: MenuItem) => {
    if (item.key === 'logout') {
      setShowLogoutConfirm(true);
    } else if (item.key === 'brightness') {
      return;
    } else if (item.key === 'password') {
      setShowPasswordModal(true);
    } else if (item.key === 'profile') {
      setShowEditProfile(true);
    } else if (item.key === 'favorites') {
      navigate('/app/library');
    } else {
      alert(item.label + '功能即将上线');
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-secondary)' }}>加载中...</div>;
  }

  const displayName = profile?.name || '用户';
  const displayUnit = profile?.unit || '-';
  const displayPosition = profile?.position || '-';
  const displayPhone = profile?.phone || '-';
  const displayGroup = profile?.group || '-';

  return (
    <div style={{ padding: '16px', maxWidth: '480px', margin: '0 auto' }}>
      {/* Profile Card */}
      <div style={{
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
        borderRadius: 'var(--radius-lg)',
        padding: '24px 20px',
        marginBottom: '20px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', top: '-30px', right: '-30px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(3, 105, 161, 0.15)' }} />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '64px', height: '64px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #0369A1, #0284C7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '3px solid rgba(255,255,255,0.2)',
            flexShrink: 0,
          }}>
            <span style={{ fontSize: '28px', fontWeight: 700, color: '#FFFFFF' }}>
              {displayName.charAt(0)}
            </span>
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#FFFFFF', marginBottom: '4px' }}>
              {displayName}
            </div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginBottom: '2px' }}>
              {displayUnit} · {displayPosition}
            </div>
            <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)' }}>
              {displayPhone} · {displayGroup}
            </div>
          </div>
        </div>
      </div>

      {/* Menu List */}
      <div style={{
        background: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-md)',
        overflow: 'hidden',
      }}>
        {filteredMenuItems.map((item, index) => (
          <button
            key={item.key}
            onClick={() => handleMenuItemClick(item)}
            style={{
              display: 'flex', alignItems: 'center', gap: '14px',
              width: '100%', padding: '0 16px', minHeight: '50px',
              background: 'transparent', border: 'none',
              borderBottom: index < filteredMenuItems.length - 1 ? '1px solid var(--color-muted)' : 'none',
              cursor: 'pointer', textAlign: 'left',
              color: item.danger ? 'var(--color-destructive)' : 'var(--color-foreground)',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', opacity: item.danger ? 0.9 : 0.6 }}>
              {item.icon}
            </span>
            <span style={{
              flex: 1, fontSize: '14px', fontWeight: 500,
              color: item.danger ? 'var(--color-destructive)' : 'var(--color-foreground)',
            }}>
              {item.label}
            </span>
            {item.extra}
            {item.showArrow && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"/>
              </svg>
            )}
          </button>
        ))}
      </div>

      {/* Version info */}
      <div style={{ textAlign: 'center', padding: '20px', color: 'var(--color-secondary)', fontSize: '11px' }}>
        无纸化会议系统 v2.1.0
      </div>

      {/* Logout confirmation modal */}
      {showLogoutConfirm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '20px',
        }}
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            style={{
              background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
              padding: '24px', maxWidth: '300px', width: '100%',
              boxShadow: 'var(--shadow-lg)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{
                width: '48px', height: '48px', borderRadius: '50%',
                background: 'rgba(220, 38, 38, 0.1)', margin: '0 auto 12px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '6px' }}>
                确认退出
              </div>
              <div style={{ fontSize: '13px', color: 'var(--color-secondary)' }}>
                确定要退出登录吗？
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setShowLogoutConfirm(false)}
                style={{
                  flex: 1, height: '42px',
                  background: 'var(--color-muted)', border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600,
                  color: 'var(--color-foreground)', cursor: 'pointer',
                }}
              >
                取消
              </button>
              <button
                onClick={handleLogout}
                style={{
                  flex: 1, height: '42px',
                  background: 'var(--color-destructive)', border: 'none',
                  borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600,
                  color: '#FFFFFF', cursor: 'pointer',
                }}
              >
                退出
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password change modal */}
      {showPasswordModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '20px',
        }}
          onClick={() => { setShowPasswordModal(false); setOldPassword(''); setNewPassword(''); }}
        >
          <div
            style={{
              background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
              padding: '24px', maxWidth: '320px', width: '100%',
              boxShadow: 'var(--shadow-lg)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '16px' }}>
              修改密码
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="原密码"
                style={{
                  width: '100%', height: '40px', border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)', padding: '0 12px', fontSize: '14px',
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="新密码"
                style={{
                  width: '100%', height: '40px', border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-sm)', padding: '0 12px', fontSize: '14px',
                  outline: 'none', boxSizing: 'border-box',
                }}
              />
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  onClick={() => { setShowPasswordModal(false); setOldPassword(''); setNewPassword(''); }}
                  style={{
                    flex: 1, height: '40px',
                    background: 'var(--color-muted)', border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600,
                    color: 'var(--color-foreground)', cursor: 'pointer',
                  }}
                >
                  取消
                </button>
                <button
                  onClick={handleChangePassword}
                  disabled={!oldPassword || !newPassword}
                  style={{
                    flex: 1, height: '40px',
                    background: (!oldPassword || !newPassword) ? 'var(--color-muted)' : 'var(--color-primary)',
                    border: 'none',
                    borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600,
                    color: (!oldPassword || !newPassword) ? 'var(--color-secondary)' : '#FFFFFF',
                    cursor: (!oldPassword || !newPassword) ? 'default' : 'pointer',
                  }}
                >
                  确认修改
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit profile modal */}
      {showEditProfile && profile && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: '20px',
        }}
          onClick={() => setShowEditProfile(false)}
        >
          <div
            style={{
              background: '#FFFFFF', borderRadius: 'var(--radius-lg)',
              padding: '24px', maxWidth: '320px', width: '100%',
              boxShadow: 'var(--shadow-lg)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--color-foreground)', marginBottom: '16px' }}>
              个人资料
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginBottom: '4px' }}>姓名</div>
                <div style={{ fontSize: '14px', color: 'var(--color-foreground)' }}>{profile.name}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginBottom: '4px' }}>电话</div>
                <div style={{ fontSize: '14px', color: 'var(--color-foreground)' }}>{profile.phone || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginBottom: '4px' }}>单位</div>
                <div style={{ fontSize: '14px', color: 'var(--color-foreground)' }}>{profile.unit || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginBottom: '4px' }}>职位</div>
                <div style={{ fontSize: '14px', color: 'var(--color-foreground)' }}>{profile.position || '-'}</div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--color-secondary)', marginBottom: '4px' }}>账号</div>
                <div style={{ fontSize: '14px', color: 'var(--color-foreground)' }}>{profile.account}</div>
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  onClick={() => setShowEditProfile(false)}
                  style={{
                    flex: 1, height: '40px',
                    background: 'var(--color-muted)', border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)', fontSize: '14px', fontWeight: 600,
                    color: 'var(--color-foreground)', cursor: 'pointer',
                  }}
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppProfile;
