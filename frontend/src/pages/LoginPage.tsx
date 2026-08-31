import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

const LoginPage: React.FC = () => {
  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // 页面加载时检查是否已记住密码
  useEffect(() => {
    const savedAccount = localStorage.getItem('rememberedAccount');
    const savedPassword = localStorage.getItem('rememberedPassword');
    if (savedAccount && savedPassword) {
      setAccount(savedAccount);
      setPassword(savedPassword);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async () => {
    setLoginError('');
    if (!account.trim()) {
      setLoginError('请输入账号');
      return;
    }
    if (!password) {
      setLoginError('请输入密码');
      return;
    }

    setLoading(true);
    try {
      const result = await authAPI.login({
        account: account.trim(),
        password: password,
      });

      // 记住密码
      if (rememberMe) {
        localStorage.setItem('rememberedAccount', account.trim());
        localStorage.setItem('rememberedPassword', password);
      } else {
        localStorage.removeItem('rememberedAccount');
        localStorage.removeItem('rememberedPassword');
      }

      // authAPI.login 内部已处理 code === 0 检查，此处 result 即 user 对象
      // 若抛出异常则进入 catch 块
      localStorage.setItem('token', result.token);
      localStorage.setItem('userType', result.user.type);
      localStorage.setItem('userInfo', JSON.stringify(result.user));

      // 根据用户类型跳转
      if (result.user.type === 'admin') {
        navigate('/admin');
      } else {
        navigate('/app/home');
      }
    } catch (err: any) {
      setLoginError(err.message || '登录失败，请检查账号和密码');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleLogin();
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
      padding: '20px',
    }}>
      {/* 顶部标题区域 */}
      <div style={{
        textAlign: 'center',
        marginBottom: '48px',
      }}>
        <div style={{
          width: '72px',
          height: '72px',
          margin: '0 auto 20px',
          background: 'rgba(255,255,255,0.08)',
          borderRadius: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid rgba(255,255,255,0.12)',
        }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#E2E8F0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        </div>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '36px',
          fontWeight: 600,
          color: '#FFFFFF',
          letterSpacing: '2px',
          marginBottom: '8px',
        }}>
          无纸化会议系统
        </h1>
        <p style={{
          fontSize: '14px',
          color: 'rgba(226, 232, 240, 0.6)',
          letterSpacing: '1px',
        }}>
          数字化会议全流程管理平台
        </p>
      </div>

      {/* 登录表单卡片 */}
      <div style={{
        maxWidth: '420px',
        width: '100%',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '12px',
        padding: '32px 28px',
        backdropFilter: 'blur(10px)',
      }}>
        <h3 style={{
          fontSize: '18px',
          fontWeight: 600,
          color: '#E2E8F0',
          textAlign: 'center',
          marginBottom: '28px',
          letterSpacing: '0.5px',
        }}>
          用户登录
        </h3>

        {/* 账号输入 */}
        <div style={{ marginBottom: '18px' }}>
          <label style={{
            display: 'block',
            fontSize: '13px',
            fontWeight: 500,
            color: 'rgba(226,232,240,0.7)',
            marginBottom: '6px',
          }}>
            账号
          </label>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '8px',
            padding: '0 12px',
            transition: 'border-color 200ms ease',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(226,232,240,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
            <input
              type="text"
              value={account}
              onChange={(e) => { setAccount(e.target.value); setLoginError(''); }}
              onKeyDown={handleKeyDown}
              placeholder="请输入账号"
              autoFocus
              disabled={loading}
              style={{
                flex: 1,
                padding: '10px 10px',
                fontSize: '14px',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#FFFFFF',
              }}
            />
          </div>
        </div>

        {/* 密码输入 */}
        <div style={{ marginBottom: '8px' }}>
          <label style={{
            display: 'block',
            fontSize: '13px',
            fontWeight: 500,
            color: 'rgba(226,232,240,0.7)',
            marginBottom: '6px',
          }}>
            密码
          </label>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '8px',
            padding: '0 12px',
            transition: 'border-color 200ms ease',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(226,232,240,0.5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => { setPassword(e.target.value); setLoginError(''); }}
              onKeyDown={handleKeyDown}
              placeholder="请输入密码"
              disabled={loading}
              style={{
                flex: 1,
                padding: '10px 10px',
                fontSize: '14px',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#FFFFFF',
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              tabIndex={-1}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px',
                color: 'rgba(226,232,240,0.5)',
                flexShrink: 0,
              }}
            >
              {showPassword ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                  <circle cx="12" cy="12" r="3"/>
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* 记住密码 / 忘记密码 */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '22px',
          marginTop: '8px',
        }}>
          <label style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            color: 'rgba(226,232,240,0.5)',
            cursor: 'pointer',
          }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ accentColor: '#0369A1' }}
            />
            记住密码
          </label>
          <button
            type="button"
            onClick={() => alert('请联系系统管理员重置密码')}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '12px',
              color: 'rgba(56,189,248,0.6)',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            忘记密码？
          </button>
        </div>

        {/* 错误提示 */}
        {loginError && (
          <div style={{
            padding: '10px 14px',
            background: 'rgba(220,38,38,0.15)',
            border: '1px solid rgba(220,38,38,0.3)',
            borderRadius: '6px',
            color: '#FCA5A5',
            fontSize: '13px',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            {loginError}
          </div>
        )}

        {/* 登录按钮 */}
        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: '100%',
            padding: '12px 0',
            fontSize: '15px',
            fontWeight: 600,
            letterSpacing: '1px',
            background: loading
              ? 'linear-gradient(135deg, #4B5563, #6B7280)'
              : 'linear-gradient(135deg, #0369A1, #0284C7)',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 200ms ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
          }}
        >
          {loading ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}>
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
              登录中...
            </>
          ) : (
            '登 录'
          )}
        </button>
      </div>

      <p style={{
        marginTop: '40px',
        fontSize: '11px',
        color: 'rgba(226, 232, 240, 0.25)',
        letterSpacing: '0.5px',
      }}>
        安全局域网环境 · 数据加密传输 · 信创合规
      </p>
    </div>
  );
};

export default LoginPage;
