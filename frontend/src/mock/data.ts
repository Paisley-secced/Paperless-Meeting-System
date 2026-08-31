// Mock data layer - separate from UI components

export interface Meeting {
  id: string;
  name: string;
  date: string;
  time: string;
  location: string;
  room: string;
  type: '常委会' | '办公会' | '评审会' | '专题会' | '培训会' | '其他';
  status: '未开始' | '进行中' | '已结束';
  emblem?: string;
  signInEnabled: boolean;
  fileExportEnabled: boolean;
  previewImage?: string;
  schedule: string;
}

export interface MeetingPerson {
  id: string;
  account: string;
  name: string;
  role: '出席人员' | '列席人员' | '工作人员';
  group: string;
  status: '出席' | '请假';
  deskCard: string;
  position: string;
  unit: string;
}

export interface AgendaItem {
  id: string;
  meetingId: string;
  type: '签到' | '议程议题' | '汇报发言' | '语音播报' | '逐项表决' | '批量表决' | '部门分组测评' | '差额评选' | '评审评分' | '人事专题' | '宣誓标语';
  title: string;
  order: number;
  status: '未开始' | '进行中' | '已结束';
  files: FileItem[];
}

export interface FileItem {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadDate: string;
  uploader: string;
  category: string;
  folderId?: string;
  annotations?: number;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  fileCount: number;
  uploadDate: string;
}

export interface TerminalDevice {
  id: string;
  name: string;
  account: string;
  status: '在线' | '离线';
  battery: number;
  wifiName: string;
  signal: number;
  appVersion: string;
  lastActive: string;
  meetingId: string;
}

export interface SignRecord {
  id: string;
  name: string;
  role: string;
  signTime: string;
  method: '按键签到' | '手写签到';
}

export interface VoteResult {
  id: string;
  agendaId: string;
  title: string;
  type: '逐项表决' | '批量表决' | '测评' | '评选' | '评分';
  shouldCount: number;
  actualCount: number;
  agreeCount: number;
  disagreeCount: number;
  abstainCount: number;
}

export interface ApprovalDoc {
  id: string;
  name: string;
  sender: string;
  receiver: string;
  date: string;
  status: '待签批' | '已签批';
  annotations: number;
  notes: number;
}

export interface ServiceRequest {
  id: string;
  type: '茶水' | '纸笔' | '话筒' | '技术员' | '自定义';
  content: string;
  requester: string;
  time: string;
  status: '待处理' | '已处理';
}

export interface AdminAccount {
  id: string;
  account: string;
  name: string;
}

export interface PersonAccount {
  id: string;
  account: string;
  name: string;
  gender: string;
  phone: string;
  group: string;
  position: string;
  unit: string;
  status: '正常' | '冻结';
  lastActive: string;
  photo?: string;
  visibleInContacts: boolean;
}

// Mock data generators
export const mockMeetings: Meeting[] = [
  {
    id: '1',
    name: '市十六届人大常委会第二十次会议',
    date: '2026-08-15',
    time: '09:00-17:00',
    location: '市人大常委会会议厅',
    room: '主会议厅A',
    type: '常委会',
    status: '未开始',
    signInEnabled: true,
    fileExportEnabled: true,
    schedule: '上午：听取和审议工作报告\n下午：分组讨论与表决',
  },
  {
    id: '2',
    name: '市政府第35次常务会议',
    date: '2026-08-12',
    time: '14:30-16:30',
    location: '市政府第一会议室',
    room: '第一会议室',
    type: '办公会',
    status: '进行中',
    signInEnabled: true,
    fileExportEnabled: false,
    schedule: '审议《城市更新条例》\n研究部署三季度经济工作',
  },
  {
    id: '3',
    name: '市法院审判委员会2026年第8次会议',
    date: '2026-08-08',
    time: '09:00-12:00',
    location: '市法院审判委员会会议室',
    room: '审委会会议室',
    type: '评审会',
    status: '已结束',
    signInEnabled: true,
    fileExportEnabled: true,
    schedule: '讨论重大疑难案件',
  },
];

export const mockPersons: MeetingPerson[] = [
  { id: '1', account: 'zhangsan', name: '张三', role: '出席人员', group: '第一组', status: '出席', deskCard: 'A01', position: '主任', unit: '市人大常委会' },
  { id: '2', account: 'lisi', name: '李四', role: '出席人员', group: '第一组', status: '出席', deskCard: 'A02', position: '副主任', unit: '市人大常委会' },
  { id: '3', account: 'wangwu', name: '王五', role: '出席人员', group: '第二组', status: '请假', deskCard: 'B01', position: '委员', unit: '市发改委' },
  { id: '4', account: 'zhaoliu', name: '赵六', role: '列席人员', group: '第三组', status: '出席', deskCard: 'C01', position: '处长', unit: '市财政局' },
  { id: '5', account: 'staff01', name: '工作人员A', role: '工作人员', group: '工作组', status: '出席', deskCard: '', position: '科员', unit: '市人大办公厅' },
];

export const mockAgendaItems: AgendaItem[] = [
  { id: 'a1', meetingId: '1', type: '签到', title: '会议签到', order: 1, status: '未开始', files: [] },
  { id: 'a2', meetingId: '1', type: '议程议题', title: '听取市政府关于上半年经济工作情况的报告', order: 2, status: '未开始', files: [
    { id: 'f1', name: '上半年经济工作报告.pdf', size: '12.5MB', type: 'pdf', uploadDate: '2026-08-10', uploader: '管理员', category: '议题材料' },
    { id: 'f2', name: '经济数据附表.xlsx', size: '3.8MB', type: 'xlsx', uploadDate: '2026-08-10', uploader: '管理员', category: '附件' },
  ]},
  { id: 'a3', meetingId: '1', type: '逐项表决', title: '表决《城市管理条例（草案）》', order: 3, status: '未开始', files: [
    { id: 'f3', name: '城市管理条例（草案）.pdf', size: '8.2MB', type: 'pdf', uploadDate: '2026-08-11', uploader: '管理员', category: '议题材料' },
  ]},
  { id: 'a4', meetingId: '1', type: '汇报发言', title: '市住建局关于住房保障工作的汇报', order: 4, status: '未开始', files: [
    { id: 'f4', name: '住房保障工作汇报.pdf', size: '6.7MB', type: 'pdf', uploadDate: '2026-08-11', uploader: '管理员', category: '汇报材料' },
  ]},
  { id: 'a5', meetingId: '1', type: '宣誓标语', title: '宪法宣誓', order: 5, status: '未开始', files: [] },
];

export const mockFiles: FileItem[] = [
  { id: 'f1', name: '上半年经济工作报告.pdf', size: '12.5MB', type: 'pdf', uploadDate: '2026-08-10', uploader: '管理员', category: '议题材料', annotations: 3 },
  { id: 'f2', name: '经济数据附表.xlsx', size: '3.8MB', type: 'xlsx', uploadDate: '2026-08-10', uploader: '管理员', category: '附件', annotations: 0 },
  { id: 'f3', name: '城市管理条例（草案）.pdf', size: '8.2MB', type: 'pdf', uploadDate: '2026-08-11', uploader: '管理员', category: '议题材料', annotations: 5 },
  { id: 'f4', name: '住房保障工作汇报.pdf', size: '6.7MB', type: 'pdf', uploadDate: '2026-08-11', uploader: '管理员', category: '汇报材料', annotations: 2 },
  { id: 'f5', name: '法规汇编2025版.pdf', size: '45.3MB', type: 'pdf', uploadDate: '2026-07-20', uploader: '管理员', category: '文库', annotations: 0 },
  { id: 'f6', name: '会议纪要模板.docx', size: '1.2MB', type: 'docx', uploadDate: '2026-06-15', uploader: '管理员', category: '文库', annotations: 0 },
];

export const mockFolders: Folder[] = [
  { id: 'fd1', name: '政策法规', parentId: null, fileCount: 23, uploadDate: '2026-07-01' },
  { id: 'fd2', name: '工作报告', parentId: null, fileCount: 15, uploadDate: '2026-07-15' },
  { id: 'fd3', name: '会议纪要', parentId: null, fileCount: 8, uploadDate: '2026-08-01' },
  { id: 'fd4', name: '参考资料', parentId: null, fileCount: 35, uploadDate: '2026-06-20' },
];

export const mockTerminals: TerminalDevice[] = [
  { id: 't1', name: '张三', account: 'zhangsan', status: '在线', battery: 85, wifiName: 'Meeting-AP-01', signal: 4, appVersion: 'v2.1.0', lastActive: '2026-08-12 14:30', meetingId: '2' },
  { id: 't2', name: '李四', account: 'lisi', status: '在线', battery: 62, wifiName: 'Meeting-AP-01', signal: 3, appVersion: 'v2.1.0', lastActive: '2026-08-12 14:28', meetingId: '2' },
  { id: 't3', name: '王五', account: 'wangwu', status: '离线', battery: 0, wifiName: '-', signal: 0, appVersion: 'v2.0.5', lastActive: '2026-08-12 10:15', meetingId: '2' },
  { id: 't4', name: '赵六', account: 'zhaoliu', status: '在线', battery: 91, wifiName: 'Meeting-AP-02', signal: 5, appVersion: 'v2.1.0', lastActive: '2026-08-12 14:31', meetingId: '2' },
];

export const mockApprovalDocs: ApprovalDoc[] = [
  { id: 'ap1', name: '关于城市更新的调研报告', sender: '张三', receiver: '李四', date: '2026-08-10', status: '已签批', annotations: 3, notes: 2 },
  { id: 'ap2', name: '经费预算审批表', sender: '李四', receiver: '张三', date: '2026-08-11', status: '待签批', annotations: 0, notes: 0 },
  { id: 'ap3', name: '会议纪要（草案）', sender: '工作人员A', receiver: '张三', date: '2026-08-09', status: '已签批', annotations: 1, notes: 1 },
];

export const mockPersonAccounts: PersonAccount[] = [
  { id: 'pa1', account: 'zhangsan', name: '张三', gender: '男', phone: '13800001111', group: '第一组', position: '主任', unit: '市人大常委会', status: '正常', lastActive: '2026-08-12 14:30', visibleInContacts: true },
  { id: 'pa2', account: 'lisi', name: '李四', gender: '男', phone: '13800002222', group: '第一组', position: '副主任', unit: '市人大常委会', status: '正常', lastActive: '2026-08-12 14:28', visibleInContacts: true },
  { id: 'pa3', account: 'wangwu', name: '王五', gender: '男', phone: '13800003333', group: '第二组', position: '委员', unit: '市发改委', status: '正常', lastActive: '2026-08-12 10:15', visibleInContacts: true },
  { id: 'pa4', account: 'zhaoliu', name: '赵六', gender: '女', phone: '13800004444', group: '第三组', position: '处长', unit: '市财政局', status: '正常', lastActive: '2026-08-12 14:31', visibleInContacts: true },
  { id: 'pa5', account: 'sunqi', name: '孙七', gender: '男', phone: '13800005555', group: '第二组', position: '副处长', unit: '市住建局', status: '冻结', lastActive: '2026-08-08 09:00', visibleInContacts: false },
];

export const mockAdminAccounts: AdminAccount[] = [
  { id: 'aa1', account: 'admin', name: '系统管理员' },
  { id: 'aa2', account: 'subadmin1', name: '会务管理员A' },
  { id: 'aa3', account: 'subadmin2', name: '会务管理员B' },
];

export const mockServiceRequests: ServiceRequest[] = [
  { id: 'sr1', type: '茶水', content: '需要加茶水', requester: '张三', time: '14:35', status: '待处理' },
  { id: 'sr2', type: '纸笔', content: '需要纸和笔', requester: '李四', time: '14:32', status: '已处理' },
];

export const mockVoteResults: VoteResult[] = [
  { id: 'vr1', agendaId: 'a3', title: '表决《城市管理条例（草案）》', type: '逐项表决', shouldCount: 35, actualCount: 33, agreeCount: 30, disagreeCount: 1, abstainCount: 2 },
];

export const mockLogs = [
  { time: '2026-08-12 14:30:15', category: '系统', description: '终端 zhangsan 已连接到服务器' },
  { time: '2026-08-12 14:29:58', category: '通信', description: '推送会议文件到终端 lisi 成功' },
  { time: '2026-08-12 14:29:30', category: '系统', description: '服务启动完成，监听端口 18080' },
];

// Simple auth mock
export const mockUsers = {
  admin: { password: 'admin123', name: '系统管理员', role: 'admin' },
  zhangsan: { password: '123456', name: '张三', role: 'attendee' },
  lisi: { password: '123456', name: '李四', role: 'attendee' },
  wangwu: { password: '123456', name: '王五', role: 'attendee' },
  zhaoliu: { password: '123456', name: '赵六', role: 'attendee' },
  staff01: { password: '123456', name: '工作人员A', role: 'staff' },
  host01: { password: '123456', name: '主持人', role: 'host' },
  service01: { password: '123456', name: '服务人员', role: 'service' },
};
