/**
 * API服务层 - 无纸化会议系统
 * 所有后端API请求的封装，替换Mock数据
 */

const API_BASE = 'http://192.168.0.60:18080/app';

// 获取存储的token
function getToken(): string | null {
  return localStorage.getItem('token');
}

// 获取用户类型
function getUserType(): string | null {
  return localStorage.getItem('userType');
}

// 通用请求方法
async function request<T>(
  url: string,
  options: RequestInit = {}
): Promise<{ code: number; data: T; message: string }> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('userInfo');
    window.location.hash = '#/login';
    throw new Error('认证已过期，请重新登录');
  }

  const data = await response.json();
  if (!response.ok) {
    // 提取具体的错误信息
    let errorMessage = '请求失败';
    if (data.detail) {
      if (typeof data.detail === 'string') {
        errorMessage = data.detail;
      } else if (Array.isArray(data.detail)) {
        // 422 验证错误 - 提取每个字段的错误信息
        errorMessage = data.detail.map((err: any) => {
          const field = err.loc ? err.loc.join('.') : '未知字段';
          return `${field}: ${err.msg || err.message || '验证失败'}`;
        }).join('; ');
      } else if (typeof data.detail === 'object') {
        errorMessage = JSON.stringify(data.detail);
      }
    } else if (data.message) {
      errorMessage = data.message;
    }
    throw new Error(errorMessage);
  }
  return data;
}

// 上传文件请求
async function uploadRequest<T>(
  url: string,
  formData: FormData
): Promise<{ code: number; data: T; message: string }> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${url}`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (response.status === 401) {
    localStorage.removeItem('token');
    window.location.hash = '#/login';
    throw new Error('认证已过期，请重新登录');
  }

  const data = await response.json();
  if (!response.ok) {
    let errorMessage = '请求失败';
    if (data.detail) {
      if (typeof data.detail === 'string') {
        errorMessage = data.detail;
      } else if (Array.isArray(data.detail)) {
        errorMessage = data.detail.map((err: any) => {
          const field = err.loc ? err.loc.join('.') : '未知字段';
          return `${field}: ${err.msg || err.message || '验证失败'}`;
        }).join('; ');
      } else if (typeof data.detail === 'object') {
        errorMessage = JSON.stringify(data.detail);
      }
    } else if (data.message) {
      errorMessage = data.message;
    }
    throw new Error(errorMessage);
  }
  return data;
}

// FormData 请求辅助函数（用于 Form 数据提交）
async function formRequest<T>(
  url: string,
  method: 'POST' | 'PUT' = 'POST',
  formData: FormData
): Promise<{ code: number; data: T; message: string }> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${url}`, {
    method,
    headers,
    body: formData,
  });

  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('userType');
    localStorage.removeItem('userInfo');
    window.location.hash = '#/login';
    throw new Error('认证已过期，请重新登录');
  }

  const data = await response.json();
  if (!response.ok) {
    let errorMessage = '请求失败';
    if (data.detail) {
      if (typeof data.detail === 'string') {
        errorMessage = data.detail;
      } else if (Array.isArray(data.detail)) {
        errorMessage = data.detail.map((err: any) => {
          const field = err.loc ? err.loc.join('.') : '未知字段';
          return `${field}: ${err.msg || err.message || '验证失败'}`;
        }).join('; ');
      } else if (typeof data.detail === 'object') {
        errorMessage = JSON.stringify(data.detail);
      }
    } else if (data.message) {
      errorMessage = data.message;
    }
    throw new Error(errorMessage);
  }
  return data;
}

// ==================== 认证模块 ====================

export interface LoginRequest {
  account: string;
  password: string;
}

export interface UserInfo {
  id: number;
  account: string;
  name: string;
  type: 'admin' | 'person';
  role?: string;
  gender?: string;
  phone?: string;
  group?: string;
  position?: string;
  unit?: string;
}

export interface LoginResponse {
  token: string;
  user: UserInfo;
}

export const authAPI = {
  async login(data: LoginRequest): Promise<LoginResponse> {
    const result = await request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (result.code === 0 && result.data) {
      localStorage.setItem('token', result.data.token);
      localStorage.setItem('userType', result.data.user.type);
      localStorage.setItem('userInfo', JSON.stringify(result.data.user));
    }
    return result.data;
  },

  async logout(): Promise<void> {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('userType');
      localStorage.removeItem('userInfo');
    }
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
    });
  },

  async getMe(): Promise<UserInfo> {
    const result = await request<UserInfo>('/auth/me');
    return result.data;
  },

  getCurrentUser(): UserInfo | null {
    const info = localStorage.getItem('userInfo');
    return info ? JSON.parse(info) : null;
  },

  isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  },
};

// ==================== 会议管理 ====================

export interface Meeting {
  id: number;
  name: string;
  date: string;
  time: string;
  location: string;
  room: string;
  type: string;
  status: string;
  emblem?: string;
  desk_card?: string;
  sign_in_enabled: number;
  file_export_enabled: number;
  preview_image?: string;
  schedule?: string;
  created_at?: string;
  updated_at?: string;
}

export interface MeetingCreate {
  name: string;
  date: string;
  time: string;
  location?: string;
  room?: string;
  type: string;
  emblem?: string;
  desk_card?: string;
  sign_in_enabled?: number;
  file_export_enabled?: number;
  preview_image?: string;
  schedule?: string;
}

export const meetingsAPI = {
  async list(params?: { name?: string; type?: string; status?: string }): Promise<Meeting[]> {
    const query = new URLSearchParams();
    if (params?.name) query.set('name', params.name);
    if (params?.type) query.set('type', params.type);
    if (params?.status) query.set('status', params.status);
    const result = await request<Meeting[]>(`/meetings?${query.toString()}`);
    return result.data || [];
  },

  async get(id: number): Promise<Meeting> {
    const result = await request<Meeting>(`/meetings/${id}`);
    return result.data;
  },

  async create(data: MeetingCreate): Promise<Meeting> {
    const result = await request<Meeting>('/meetings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async update(id: number, data: Partial<MeetingCreate>): Promise<Meeting> {
    const result = await request<Meeting>(`/meetings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async remove(id: number): Promise<void> {
    await request(`/meetings/${id}`, { method: 'DELETE' });
  },

  async copy(id: number): Promise<Meeting> {
    const result = await request<Meeting>(`/meetings/${id}/copy`, { method: 'POST' });
    return result.data;
  },

  async reset(id: number): Promise<void> {
    await request(`/meetings/${id}/reset`, { method: 'POST' });
  },
};

// ==================== 人员管理 ====================

export interface MeetingPerson {
  id: number;
  meeting_id: number;
  person_id?: number;
  account: string;
  name: string;
  role: string;
  group: string;
  status: string;
  desk_card: string;
  position: string;
  unit: string;
  can_initiate_sync?: number;
}

export const personsAPI = {
  async list(meetingId: number, params?: { search?: string; role?: string; group?: string; status?: string }): Promise<MeetingPerson[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.role) query.set('role', params.role);
    if (params?.group) query.set('group', params.group);
    if (params?.status) query.set('status', params.status);
    const result = await request<MeetingPerson[]>(`/meetings/${meetingId}/persons?${query.toString()}`);
    return result.data || [];
  },

  async add(meetingId: number, data: Partial<MeetingPerson>): Promise<MeetingPerson> {
    const result = await request<MeetingPerson>(`/meetings/${meetingId}/persons`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async batchAdd(meetingId: number, persons: Partial<MeetingPerson>[]): Promise<void> {
    await request(`/meetings/${meetingId}/persons/batch`, {
      method: 'POST',
      body: JSON.stringify({ persons }),
    });
  },

  async update(meetingId: number, personId: number, data: Partial<MeetingPerson>): Promise<MeetingPerson> {
    const result = await request<MeetingPerson>(`/meetings/${meetingId}/persons/${personId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async remove(meetingId: number, personId: number): Promise<void> {
    await request(`/meetings/${meetingId}/persons/${personId}`, { method: 'DELETE' });
  },

  async batchDelete(meetingId: number, ids: number[]): Promise<void> {
    await request(`/meetings/${meetingId}/persons/batch-delete`, {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async toggleStatus(meetingId: number, personId: number): Promise<void> {
    await request(`/meetings/${meetingId}/persons/${personId}/status`, { method: 'PUT' });
  },

  async exportPersons(meetingId: number): Promise<any> {
    const result = await request(`/meetings/${meetingId}/persons/export`);
    return result.data;
  },
};

// ==================== 材料管理 ====================

export interface AgendaItem {
  id: number;
  meeting_id: number;
  type: string;
  title: string;
  order: number;
  status: string;
  config?: any;
  files?: FileItem[];
}

export interface FileItem {
  id: number;
  name: string;
  original_name: string;
  size: number;
  type: string;
  file_path: string;
  folder_id?: number;
  meeting_id?: number;
  category?: string;
  uploader: string;
  upload_date: string;
  file_type?: string;
}

export interface ScheduleItem {
  id: number;
  meeting_id: number;
  title: string;
  time_range: string;
  content?: string;
}

export const materialsAPI = {
  // 议程管理
  async listAgendas(meetingId: number): Promise<AgendaItem[]> {
    const result = await request<AgendaItem[]>(`/meetings/${meetingId}/agendas`);
    return result.data || [];
  },

  async createAgenda(meetingId: number, data: Partial<AgendaItem>): Promise<AgendaItem> {
    const result = await request<AgendaItem>(`/meetings/${meetingId}/agendas`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async updateAgenda(agendaId: number, data: Partial<AgendaItem>): Promise<AgendaItem> {
    const result = await request<AgendaItem>(`/agendas/${agendaId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async deleteAgenda(agendaId: number): Promise<void> {
    await request(`/agendas/${agendaId}`, { method: 'DELETE' });
  },

  async updateAgendaStatus(agendaId: number, status: string): Promise<void> {
    await request(`/agendas/${agendaId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  // 议程文件
  async listAgendaFiles(agendaId: number): Promise<FileItem[]> {
    const result = await request<FileItem[]>(`/agendas/${agendaId}/files`);
    return result.data || [];
  },

  async uploadAgendaFile(agendaId: number, file: File): Promise<FileItem> {
    const formData = new FormData();
    formData.append('file', file);
    const result = await uploadRequest<FileItem>(`/agendas/${agendaId}/files`, formData);
    return result.data;
  },

  async removeAgendaFile(agendaId: number, fileId: number): Promise<void> {
    await request(`/agendas/${agendaId}/files/${fileId}`, { method: 'DELETE' });
  },

  // 会议文件
  async listMeetingFiles(meetingId: number): Promise<FileItem[]> {
    const result = await request<FileItem[]>(`/meetings/${meetingId}/files`);
    return result.data || [];
  },

  async batchDistribute(meetingId: number, fileIds: number[], personIds: number[]): Promise<void> {
    await request(`/meetings/${meetingId}/files/batch-distribute`, {
      method: 'POST',
      body: JSON.stringify({ file_ids: fileIds, person_ids: personIds }),
    });
  },

  async destroyFiles(meetingId: number, mode: 'files' | 'all'): Promise<void> {
    await request(`/meetings/${meetingId}/files/destroy`, {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
  },

  // 会议日程
  async listSchedules(meetingId: number): Promise<ScheduleItem[]> {
    const result = await request<ScheduleItem[]>(`/meetings/${meetingId}/schedules`);
    return result.data || [];
  },

  async createSchedule(meetingId: number, data: Partial<ScheduleItem>): Promise<ScheduleItem> {
    const result = await request<ScheduleItem>(`/meetings/${meetingId}/schedules`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async updateSchedule(scheduleId: number, data: Partial<ScheduleItem>): Promise<ScheduleItem> {
    const result = await request<ScheduleItem>(`/schedules/${scheduleId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async deleteSchedule(scheduleId: number): Promise<void> {
    await request(`/schedules/${scheduleId}`, { method: 'DELETE' });
  },
};

// ==================== 进程控制 ====================

export const processAPI = {
  async getMeetings(): Promise<Meeting[]> {
    const result = await request<Meeting[]>('/process/meetings');
    return result.data || [];
  },

  async getSeatStatus(meetingId: number): Promise<any[]> {
    const result = await request(`/process/seat-status?meeting_id=${meetingId}`);
    return result.data || [];
  },

  async getSigninStats(meetingId: number): Promise<any> {
    const result = await request(`/process/signin-stats?meeting_id=${meetingId}`);
    return result.data;
  },

  async getAgendas(meetingId: number): Promise<AgendaItem[]> {
    const result = await request<AgendaItem[]>(`/process/agendas?meeting_id=${meetingId}`);
    return result.data || [];
  },

  async startAgenda(agendaId: number): Promise<void> {
    await request(`/process/agendas/${agendaId}/start`, { method: 'PUT' });
  },

  async showResult(agendaId: number): Promise<void> {
    await request(`/process/agendas/${agendaId}/show-result`, { method: 'PUT' });
  },

  async endAgenda(agendaId: number): Promise<void> {
    await request(`/process/agendas/${agendaId}/end`, { method: 'PUT' });
  },

  async exitAgenda(agendaId: number): Promise<void> {
    await request(`/process/agendas/${agendaId}/exit`, { method: 'PUT' });
  },

  async getProjection(meetingId: number): Promise<any> {
    const result = await request(`/process/projection?meeting_id=${meetingId}`);
    return result.data;
  },
};

// ==================== 通信监控 ====================

export interface CommLog {
  id: number;
  time: string;
  category: string;
  description: string;
  meeting_id?: number;
}

export const communicationAPI = {
  async getLogs(params?: { category?: string; page?: number; page_size?: number; search?: string }): Promise<{ items: CommLog[]; total: number }> {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.page) query.set('page', String(params.page));
    if (params?.page_size) query.set('page_size', String(params.page_size));
    if (params?.search) query.set('search', params.search);
    const result = await request<{ items: CommLog[]; total: number }>(`/communication/logs?${query.toString()}`);
    return result.data || { items: [], total: 0 };
  },

  async addLog(category: string, description: string, meetingId?: number): Promise<void> {
    await request('/communication/logs', {
      method: 'POST',
      body: JSON.stringify({ category, description, meeting_id: meetingId }),
    });
  },

  async clearLogs(): Promise<void> {
    await request('/communication/logs', { method: 'DELETE' });
  },

  async exportLogs(): Promise<any> {
    const result = await request('/communication/logs/export');
    return result.data;
  },

  async getTerminalStats(): Promise<{ total: number; online: number; offline: number }> {
    const result = await request<{ total: number; online: number; offline: number }>('/communication/terminal-stats');
    return result.data;
  },
};

// ==================== 终端管控 ====================

export interface TerminalDevice {
  id: number;
  name: string;
  account: string;
  status: string;
  online_status: string;
  battery: number;
  wifi_name: string;
  signal_strength: number;
  app_version: string;
  last_active: string;
  meeting_id?: number;
}

export const terminalsAPI = {
  async list(params?: { meeting_id?: number; online_status?: string; search?: string }): Promise<TerminalDevice[]> {
    const query = new URLSearchParams();
    if (params?.meeting_id) query.set('meeting_id', String(params.meeting_id));
    if (params?.online_status) query.set('online_status', params.online_status);
    if (params?.search) query.set('search', params.search);
    const result = await request<TerminalDevice[]>(`/terminals?${query.toString()}`);
    return result.data || [];
  },

  async add(data: Partial<TerminalDevice>): Promise<TerminalDevice> {
    const result = await request<TerminalDevice>('/terminals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async remove(id: number): Promise<void> {
    await request(`/terminals/${id}`, { method: 'DELETE' });
  },

  async batchDelete(ids: number[]): Promise<void> {
    await request('/terminals/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async batchClearCache(ids: number[]): Promise<void> {
    await request('/terminals/batch-clear-cache', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async batchShutdown(ids: number[]): Promise<void> {
    await request('/terminals/batch-shutdown', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async batchBrightness(ids: number[], brightness: number): Promise<void> {
    await request('/terminals/batch-brightness', {
      method: 'POST',
      body: JSON.stringify({ ids, brightness }),
    });
  },

  async batchHome(ids: number[]): Promise<void> {
    await request('/terminals/batch-home', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },
};

// ==================== 会后归档 ====================

export const archiveAPI = {
  async getAnnotations(meetingId: number, type: 'handwritten' | 'notes'): Promise<any[]> {
    const result = await request(`/archive/${meetingId}/annotations/${type}`);
    return result.data || [];
  },

  async exportAnnotations(meetingId: number): Promise<any> {
    const result = await request(`/archive/${meetingId}/annotations/export`);
    return result.data;
  },

  async getSigninArchive(meetingId: number): Promise<any> {
    const result = await request(`/archive/${meetingId}/signin`);
    return result.data;
  },

  async getSigninBoard(meetingId: number): Promise<any> {
    const result = await request(`/archive/${meetingId}/signin-board`);
    return result.data;
  },

  async getVoteArchive(meetingId: number, type: string): Promise<any[]> {
    const result = await request(`/archive/${meetingId}/vote/${encodeURIComponent(type)}`);
    return result.data || [];
  },

  async exportVoteArchive(meetingId: number): Promise<any> {
    const result = await request(`/archive/${meetingId}/vote/export`);
    return result.data;
  },

  async packageDownload(meetingId: number): Promise<any> {
    const result = await request(`/archive/${meetingId}/package-download`);
    return result.data;
  },

  async getHistoryMaterials(params?: { name?: string; date_from?: string; date_to?: string; meeting_id?: number; type?: string }): Promise<any[]> {
    const query = new URLSearchParams();
    if (params?.name) query.set('name', params.name);
    if (params?.date_from) query.set('date_from', params.date_from);
    if (params?.date_to) query.set('date_to', params.date_to);
    if (params?.meeting_id) query.set('meeting_id', String(params.meeting_id));
    if (params?.type) query.set('type', params.type);
    const result = await request(`/archive/history-materials?${query.toString()}`);
    return result.data || [];
  },
};

// ==================== 文库管理 ====================

export interface Folder {
  id: number;
  name: string;
  parent_id?: number;
  year?: string;
  file_count?: number;
}

export const libraryAPI = {
  async listFolders(): Promise<Folder[]> {
    const result = await request<Folder[]>('/library/folders');
    return result.data || [];
  },

  async createFolder(data: Partial<Folder>): Promise<Folder> {
    const formData = new FormData();
    formData.append('name', data.name || '');
    if (data.parent_id !== undefined && data.parent_id !== null) {
      formData.append('parent_id', String(data.parent_id));
    }
    if (data.year) {
      formData.append('year', String(data.year));
    }
    const result = await formRequest<Folder>('/library/folders', 'POST', formData);
    return result.data;
  },

  async updateFolder(id: number, data: Partial<Folder>): Promise<Folder> {
    const formData = new FormData();
    formData.append('name', data.name || '');
    if (data.parent_id !== undefined && data.parent_id !== null) {
      formData.append('parent_id', String(data.parent_id));
    }
    if (data.year) {
      formData.append('year', String(data.year));
    }
    const result = await formRequest<Folder>(`/library/folders/${id}`, 'PUT', formData);
    return result.data;
  },

  async deleteFolder(id: number): Promise<void> {
    await request(`/library/folders/${id}`, { method: 'DELETE' });
  },

  async listFiles(params?: { folder_id?: number; name?: string; year?: string }): Promise<FileItem[]> {
    const query = new URLSearchParams();
    if (params?.folder_id) query.set('folder_id', String(params.folder_id));
    if (params?.name) query.set('name', params.name);
    if (params?.year) query.set('year', params.year);
    const result = await request<FileItem[]>(`/library/files?${query.toString()}`);
    return result.data || [];
  },

  async uploadFile(folderId: number, file: File): Promise<FileItem> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder_id', String(folderId));
    const result = await uploadRequest<FileItem>('/library/files', formData);
    return result.data;
  },

  async deleteFile(id: number): Promise<void> {
    await request(`/library/files/${id}`, { method: 'DELETE' });
  },

  async distributeFile(fileId: number, personIds: number[], meetingId: number): Promise<void> {
    await request(`/library/files/${fileId}/distribute`, {
      method: 'POST',
      body: JSON.stringify({ person_ids: personIds, meeting_id: meetingId }),
    });
  },

  async getFileAnnotations(fileId: number): Promise<any[]> {
    const result = await request(`/library/files/${fileId}/annotations`);
    return result.data || [];
  },

  async exportFileAnnotations(fileId: number): Promise<any> {
    const result = await request(`/library/files/${fileId}/annotations/export`);
    return result.data;
  },
};

// ==================== 签批管理 ====================

export interface ApprovalDoc {
  id: number;
  name: string;
  file_path: string;
  original_name: string;
  size: number;
  sender_id: number;
  sender_name: string;
  receiver_ids: string;
  status: string;
  annotations?: any;
  notes?: string;
  created_at: string;
}

export interface ApprovalForward {
  id: number;
  approval_id: number;
  from_person_id: number;
  from_name: string;
  to_person_ids: string;
  to_names: string;
  created_at: string;
}

export const approvalAPI = {
  async listReceived(params?: { name?: string }): Promise<ApprovalDoc[]> {
    const query = new URLSearchParams();
    if (params?.name) query.set('name', params.name);
    const result = await request<ApprovalDoc[]>(`/approval/received?${query.toString()}`);
    return result.data || [];
  },

  async listSent(params?: { name?: string }): Promise<ApprovalDoc[]> {
    const query = new URLSearchParams();
    if (params?.name) query.set('name', params.name);
    const result = await request<ApprovalDoc[]>(`/approval/sent?${query.toString()}`);
    return result.data || [];
  },

  async upload(file: File, receiverIds: number[]): Promise<ApprovalDoc> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('receiver_ids', JSON.stringify(receiverIds));
    const result = await uploadRequest<ApprovalDoc>('/approval/upload', formData);
    return result.data;
  },

  async getDetail(id: number): Promise<ApprovalDoc> {
    const result = await request<ApprovalDoc>(`/approval/${id}`);
    return result.data;
  },

  async annotate(id: number, annotations: any, notes: string): Promise<void> {
    await request(`/approval/${id}/annotate`, {
      method: 'PUT',
      body: JSON.stringify({ annotations, notes }),
    });
  },

  async forward(id: number, toPersonIds: number[]): Promise<void> {
    await request(`/approval/${id}/forward`, {
      method: 'POST',
      body: JSON.stringify({ to_person_ids: toPersonIds }),
    });
  },

  async getForwards(id: number): Promise<ApprovalForward[]> {
    const result = await request<ApprovalForward[]>(`/approval/${id}/forwards`);
    return result.data || [];
  },

  async remove(id: number): Promise<void> {
    await request(`/approval/${id}`, { method: 'DELETE' });
  },

  async exportApproval(id: number): Promise<any> {
    const result = await request(`/approval/${id}/export`);
    return result.data;
  },
};

// ==================== 工具管理 ====================

export interface AppTool {
  id: number;
  name: string;
  icon?: string;
  package_name?: string;
  download_url?: string;
}

export interface Whiteboard {
  id: number;
  title: string;
  file_path: string;
  original_name: string;
  size: number;
  icon?: string;
  year?: string;
  collaborators?: string;
  created_at: string;
}

export const toolsAPI = {
  // 应用聚合
  async listApps(): Promise<AppTool[]> {
    const result = await request<AppTool[]>('/apps');
    return result.data || [];
  },

  async addApp(data: Partial<AppTool>): Promise<AppTool> {
    const result = await request<AppTool>('/apps', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async updateApp(id: number, data: Partial<AppTool>): Promise<AppTool> {
    const result = await request<AppTool>(`/apps/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async deleteApp(id: number): Promise<void> {
    await request(`/apps/${id}`, { method: 'DELETE' });
  },

  async batchDeleteApps(ids: number[]): Promise<void> {
    await request('/apps/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  // 协作白板
  async listWhiteboards(params?: { title?: string; year?: string }): Promise<Whiteboard[]> {
    const query = new URLSearchParams();
    if (params?.title) query.set('title', params.title);
    if (params?.year) query.set('year', params.year);
    const result = await request<Whiteboard[]>(`/whiteboards?${query.toString()}`);
    return result.data || [];
  },

  async uploadWhiteboard(title: string, file: File, icon?: string, year?: string): Promise<Whiteboard> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    if (icon) formData.append('icon', icon);
    if (year) formData.append('year', year);
    const result = await uploadRequest<Whiteboard>('/whiteboards', formData);
    return result.data;
  },

  async updateWhiteboard(id: number, data: Partial<Whiteboard>): Promise<Whiteboard> {
    const result = await request<Whiteboard>(`/whiteboards/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async deleteWhiteboard(id: number): Promise<void> {
    await request(`/whiteboards/${id}`, { method: 'DELETE' });
  },

  async inviteWhiteboard(id: number, personIds: number[]): Promise<void> {
    await request(`/whiteboards/${id}/invite`, {
      method: 'POST',
      body: JSON.stringify({ person_ids: personIds }),
    });
  },
};

// ==================== 账号管理 ====================

export interface PersonAccount {
  id: number;
  account: string;
  name: string;
  gender: string;
  phone: string;
  group: string;
  position: string;
  unit: string;
  remark?: string;
  photo?: string;
  status: string;
  visible_in_contacts: number;
  last_active?: string;
  allow_screen_sharing?: number;  // 新增
}

export interface AdminAccount {
  id: number;
  account: string;
  name: string;
  role: string;
  status: string;
}

export interface PersonGroup {
  id: number;
  name: string;
}

export const accountsAPI = {
  // 人员账号
  async listPersons(params?: { search?: string; group?: string }): Promise<PersonAccount[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.group) query.set('group', params.group);
    const result = await request<PersonAccount[]>(`/persons?${query.toString()}`);
    return result.data || [];
  },

  async addPerson(data: Partial<PersonAccount>): Promise<PersonAccount> {
    const result = await request<PersonAccount>('/persons', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async updatePerson(id: number, data: Partial<PersonAccount>): Promise<PersonAccount> {
    const result = await request<PersonAccount>(`/persons/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async deletePerson(id: number): Promise<void> {
    await request(`/persons/${id}`, { method: 'DELETE' });
  },

  async batchDeletePersons(ids: number[]): Promise<void> {
    await request('/persons/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async batchResetPassword(ids: number[]): Promise<void> {
    await request('/persons/batch-reset-password', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async importPersons(persons: Partial<PersonAccount>[]): Promise<void> {
    await request('/persons/import', {
      method: 'POST',
      body: JSON.stringify({ persons }),
    });
  },

  async getImportTemplate(): Promise<any> {
    const result = await request('/persons/template');
    return result.data;
  },

  async unlockPerson(id: number): Promise<void> {
    await request(`/persons/${id}/unlock`, { method: 'PUT' });
  },

  async generateQRCode(id: number): Promise<string> {
    const result = await request<{ url: string }>(`/persons/generate-qrcode/${id}`, { method: 'POST' });
    return result.data?.url || '';
  },

  // 分组管理
  async listGroups(): Promise<PersonGroup[]> {
    const result = await request<PersonGroup[]>('/groups');
    return result.data || [];
  },

  async addGroup(name: string): Promise<PersonGroup> {
    const result = await request<PersonGroup>('/groups', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
    return result.data;
  },

  async updateGroup(id: number, name: string): Promise<PersonGroup> {
    const result = await request<PersonGroup>(`/groups/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    });
    return result.data;
  },

  async deleteGroup(id: number): Promise<void> {
    await request(`/groups/${id}`, { method: 'DELETE' });
  },

  async batchSetGroup(groupId: number, personIds: number[]): Promise<void> {
    await request('/persons/batch-set-group', {
      method: 'PUT',
      body: JSON.stringify({ group_id: groupId, person_ids: personIds }),
    });
  },

  // 管理员账号
  async listAdmins(params?: { search?: string }): Promise<AdminAccount[]> {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    const result = await request<AdminAccount[]>(`/admins?${query.toString()}`);
    return result.data || [];
  },

  async addAdmin(account: string, name: string, password: string): Promise<AdminAccount> {
    const result = await request<AdminAccount>('/admins', {
      method: 'POST',
      body: JSON.stringify({ account, name, password }),
    });
    return result.data;
  },

  async deleteAdmin(id: number): Promise<void> {
    await request(`/admins/${id}`, { method: 'DELETE' });
  },

  async batchDeleteAdmins(ids: number[]): Promise<void> {
    await request('/admins/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async importAdminsFromPersons(personIds: number[]): Promise<void> {
    await request('/admins/import-from-persons', {
      method: 'POST',
      body: JSON.stringify({ person_ids: personIds }),
    });
  },
};

// ==================== 参数配置 ====================

export const configAPI = {
  async getAll(): Promise<Record<string, string>> {
    const result = await request<Record<string, string>>('/config');
    return result.data || {};
  },

  async update(configs: Record<string, string>): Promise<void> {
    await request('/config', {
      method: 'PUT',
      body: JSON.stringify(configs),
    });
  },

  async get(key: string): Promise<string> {
    const result = await request<{ value: string }>(`/config/${key}`);
    return result.data?.value || '';
  },
};

// ==================== APP端/桌面端 ====================

export const appAPI = {
  async getHome(): Promise<any> {
    const result = await request('/mobile/home');
    return result.data;
  },

  async signIn(meetingId: number): Promise<void> {
    await request('/mobile/signin', {
      method: 'POST',
      body: JSON.stringify({ meeting_id: meetingId }),
    });
  },

  async getMyMeetings(): Promise<any[]> {
    const result = await request('/mobile/meetings');
    return result.data || [];
  },

  async getAgendaFiles(agendaId: number): Promise<FileItem[]> {
    const result = await request<FileItem[]>(`/mobile/agendas/${agendaId}/files`);
    return result.data || [];
  },

  async getLibraryFolders(): Promise<Folder[]> {
    const result = await request<Folder[]>('/mobile/library/folders');
    return result.data || [];
  },

  async getLibraryFiles(folderId: number): Promise<FileItem[]> {
    const result = await request<FileItem[]>(`/mobile/library/folders/${folderId}/files`);
    return result.data || [];
  },

  async getFavorites(): Promise<FileItem[]> {
    const result = await request<FileItem[]>('/mobile/favorites');
    return result.data || [];
  },

  async addFavorite(fileId: number): Promise<void> {
    await request(`/mobile/favorites/${fileId}`, { method: 'POST' });
  },

  async removeFavorite(fileId: number): Promise<void> {
    await request(`/mobile/favorites/${fileId}`, { method: 'DELETE' });
  },

  async getProfile(): Promise<UserInfo> {
    const result = await request<UserInfo>('/mobile/profile');
    return result.data;
  },

  async updateProfile(data: Partial<UserInfo>): Promise<UserInfo> {
    const result = await request<UserInfo>('/mobile/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return result.data;
  },

  async getContacts(): Promise<Record<string, PersonAccount[]>> {
    const result = await request<Record<string, PersonAccount[]>>('/mobile/contacts');
    return result.data || {};
  },

  async getFileDetail(fileId: number): Promise<FileItem> {
    const result = await request<FileItem>(`/mobile/files/${fileId}`);
    return result.data;
  },

  async addFileAnnotation(fileId: number, data: { type: string; content?: string; page?: number; position_data?: any }): Promise<void> {
    await request(`/mobile/files/${fileId}/annotations`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getFileAnnotations(fileId: number): Promise<any[]> {
    const result = await request(`/mobile/files/${fileId}/annotations`);
    return result.data || [];
  },

  async removeFileAnnotation(annotationId: number): Promise<void> {
  await request(`/mobile/annotations/${annotationId}`, { method: 'DELETE' });
}

};

// ==================== 服务人员端 ====================

export interface ServiceRequest {
  id: number;
  type: string;
  content: string;
  requester_id: number;
  requester_name: string;
  meeting_id?: number;
  status: string;
  created_at: string;
}

export interface NoteMessage {
  id: number;
  sender_id: number;
  sender_name: string;
  content: string;
  meeting_id?: number;
  created_at: string;
}

export const serviceAPI = {
  async getRequests(params?: { status?: string; meeting_id?: number }): Promise<ServiceRequest[]> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.meeting_id) query.set('meeting_id', String(params.meeting_id));
    const result = await request<ServiceRequest[]>(`/service/requests?${query.toString()}`);
    return result.data || [];
  },

  async createRequest(type: string, content: string, meetingId?: number): Promise<ServiceRequest> {
    const result = await request<ServiceRequest>('/service/requests', {
      method: 'POST',
      body: JSON.stringify({ type, content, meeting_id: meetingId }),
    });
    return result.data;
  },

  async updateRequestStatus(id: number, status: string): Promise<void> {
    await request(`/service/requests/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async getNotes(meetingId: number): Promise<NoteMessage[]> {
    const result = await request<NoteMessage[]>(`/service/notes?meeting_id=${meetingId}`);
    return result.data || [];
  },

  async sendNote(content: string, meetingId?: number): Promise<NoteMessage> {
    const result = await request<NoteMessage>('/service/notes', {
      method: 'POST',
      body: JSON.stringify({ content, meeting_id: meetingId }),
    });
    return result.data;
  },
};

// ==================== 主持平板 ====================

export const hostAPI = {
  async getMeetings(): Promise<Meeting[]> {
    const result = await request<Meeting[]>('/host/meetings');
    return result.data || [];
  },

  async getMeetingInfo(meetingId: number): Promise<any> {
    const result = await request(`/host/meetings/${meetingId}/info`);
    return result.data;
  },

  async controlAgenda(agendaId: number, action: string): Promise<void> {
    await request(`/host/agendas/${agendaId}/control`, {
      method: 'PUT',
      body: JSON.stringify({ action }),
    });
  },

  async getVoteResults(agendaId: number): Promise<any> {
    const result = await request(`/host/vote-results/${agendaId}`);
    return result.data;
  },

  async getSigninStats(meetingId: number): Promise<any> {
    const result = await request(`/host/signin-stats?meeting_id=${meetingId}`);
    return result.data;
  },

  async setProjectionMode(mode: string): Promise<void> {
    await request('/host/projection-mode', {
      method: 'PUT',
      body: JSON.stringify({ mode }),
    });
  },
};

// ==================== 投影大屏 ====================

export const projectorAPI = {
  async getMeetings(): Promise<Meeting[]> {
    const result = await request<Meeting[]>('/projector/meetings');
    return result.data || [];
  },

  async getDisplay(meetingId: number): Promise<any> {
    const result = await request(`/projector/meetings/${meetingId}/display`);
    return result.data;
  },

  async getSigninStats(meetingId: number): Promise<any> {
    const result = await request(`/projector/meetings/${meetingId}/signin-stats`);
    return result.data;
  },

  async getVoteResults(agendaId: number): Promise<any> {
    const result = await request(`/projector/vote-results/${agendaId}`);
    return result.data;
  },
};

// ==================== 候会大屏 ====================

export const waitingAPI = {
  async getMeetings(): Promise<Meeting[]> {
    const result = await request<Meeting[]>('/waiting/meetings');
    return result.data || [];
  },

  async getConfig(): Promise<any> {
    const result = await request('/waiting/config');
    return result.data;
  },
};