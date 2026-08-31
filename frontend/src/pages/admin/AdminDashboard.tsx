import React from 'react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();

  const cards = [
    { title: '会议信息管理', desc: '创建、编辑、管理会议基本信息', path: '/admin/meetings', color: '#0369A1' },
    { title: '人员管理', desc: '管理参会人员与工作人员信息', path: '/admin/persons', color: '#0284C7' },
    { title: '材料管理', desc: '上传管理会议文件与议程', path: '/admin/materials', color: '#0EA5E9' },
    { title: '进程控制', desc: '会中实时进程控制与坐席监测', path: '/admin/process', color: '#059669' },
    { title: '通信监控', desc: '监控终端通信状态与日志', path: '/admin/communication', color: '#7C3AED' },
    { title: '终端管控', desc: '管理终端设备与控制操作', path: '/admin/terminals', color: '#D97706' },
    { title: '审议摘录', desc: '查看手写标记与审议备注', path: '/admin/deliberation', color: '#DC2626' },
    { title: '数据归档', desc: '签到/表决/测评数据归档', path: '/admin/data-archive', color: '#4F46E5' },
    { title: '历史材料', desc: '查询历史会议材料', path: '/admin/history', color: '#0891B2' },
    { title: '文库管理', desc: '文件夹管理与文件上传', path: '/admin/library', color: '#9333EA' },
    { title: '签批管理', desc: '签批文档接收与发送管理', path: '/admin/approval-received', color: '#DB2777' },
    { title: '应用聚合', desc: '第三方应用工具管理', path: '/admin/app-aggregation', color: '#2563EB' },
    { title: '协作白板', desc: '白板创建与协作邀请', path: '/admin/board', color: '#65A30D' },
    { title: '人员账号', desc: '人员账号导入与管理', path: '/admin/person-accounts', color: '#EA580C' },
    { title: '管理员账号', desc: '后台管理员账号管理', path: '/admin/admin-accounts', color: '#A855F7' },
    { title: '参数配置', desc: '网站/APP/桌牌参数配置', path: '/admin/params', color: '#14B8A6' },
  ];

  return (
    <div>
      <h2 style={{
        fontFamily: 'var(--font-display)',
        fontSize: '22px',
        fontWeight: 600,
        color: 'var(--color-foreground)',
        marginBottom: '24px',
      }}>
        功能导航
      </h2>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
        gap: '16px',
      }}>
        {cards.map((card) => (
          <button
            key={card.path}
            onClick={() => navigate(card.path)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '20px',
              background: '#FFFFFF',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-lg)',
              cursor: 'pointer',
              transition: 'all var(--transition-fast)',
              textAlign: 'left',
              boxShadow: 'var(--shadow-sm)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = 'var(--shadow-md)';
              e.currentTarget.style.borderColor = card.color;
              e.currentTarget.style.transform = 'translateY(-2px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
              e.currentTarget.style.borderColor = 'var(--color-border)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: `${card.color}10`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <div style={{
                width: '8px',
                height: '8px',
                borderRadius: '4px',
                background: card.color,
              }} />
            </div>
            <span style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-foreground)' }}>
              {card.title}
            </span>
            <span style={{ fontSize: '13px', color: 'var(--color-secondary)' }}>
              {card.desc}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
