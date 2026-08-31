# 接口自动化测试报告 — 无纸化会议系统

## 测试概要

| 项目 | 内容 |
|------|------|
| 测试时间 | 2026-08-12 10:44:16 |
| 后端地址 | http://localhost:18080/app |
| 认证方式 | JWT Bearer Token |
| 测试用例总数 | 129 |
| 通过数量 | 105 |
| 失败数量 | 24 |
| 通过率 | 81.4% |

## 测试结果详情

| 编号 | 用例名称 | 方法 | 接口路径 | 期望状态码 | 实际状态码 | 结果 | 备注 |
|------|----------|------|----------|------------|------------|------|------|
| TC-HEALTH-01 | 健康检查 | GET | `/health` | 200 | 200 | ✅ | - |
| TC-HEALTH-02 | 根路径 | GET | `/` | 200 | 200 | ✅ | - |
| TC-AUTH-01 | 管理员登录-正常 | POST | `/auth/login` | 200 | 200 | ✅ | - |
| TC-AUTH-02 | 人员登录-预置账号 | POST | `/auth/login` | 200 | 401 | ❌ | 状态码不匹配: 期望200, 实际401 |
| TC-AUTH-03 | 错误密码登录 | POST | `/auth/login` | 200 | 401 | ❌ | 状态码不匹配: 期望200, 实际401 |
| TC-AUTH-04 | 不存在的账号登录 | POST | `/auth/login` | 200 | 401 | ❌ | 状态码不匹配: 期望200, 实际401 |
| TC-AUTH-05 | 获取当前用户信息 | GET | `/auth/me` | 200 | 200 | ✅ | - |
| TC-AUTH-06 | 修改密码-新旧相同 | POST | `/auth/change-password` | 200 | 200 | ✅ | - |
| TC-AUTH-07 | 未认证访问会议列表(预期401) | GET | `/meetings` | 401 | 200 | ❌ | 状态码不匹配: 期望401, 实际200 |
| TC-MEETING-01 | 创建会议 | POST | `/meetings` | 200 | 200 | ✅ | - |
| TC-MEETING-02 | 获取会议列表 | GET | `/meetings` | 200 | 200 | ✅ | - |
| TC-MEETING-03 | 按名称搜索会议 | GET | `/meetings?name=自动化测试` | 200 | 200 | ✅ | - |
| TC-MEETING-04 | 按类型筛选会议 | GET | `/meetings?type=常委会` | 200 | 200 | ✅ | - |
| TC-MEETING-05 | 按状态筛选会议 | GET | `/meetings?status=未开始` | 200 | 200 | ✅ | - |
| TC-MEETING-06 | 获取会议详情 | GET | `/meetings/2` | 200 | 200 | ✅ | - |
| TC-MEETING-07 | 更新会议信息 | PUT | `/meetings/2` | 200 | 200 | ✅ | - |
| TC-MEETING-08 | 复制会议 | POST | `/meetings/2/copy` | 200 | 200 | ✅ | - |
| TC-PERSON-01 | 添加参会人员 | POST | `/meetings/2/persons` | 200 | 200 | ✅ | - |
| TC-PERSON-02 | 获取人员列表 | GET | `/meetings/2/persons` | 200 | 200 | ✅ | - |
| TC-PERSON-03 | 按账号搜索人员 | GET | `/meetings/2/persons?search=测试` | 200 | 200 | ✅ | - |
| TC-PERSON-04 | 按角色筛选人员 | GET | `/meetings/2/persons?role=出席人员` | 200 | 200 | ✅ | - |
| TC-PERSON-05 | 切换人员出席状态 | PUT | `/meetings/2/persons/3/status` | 200 | 200 | ✅ | - |
| TC-PERSON-06 | 更新人员信息 | PUT | `/meetings/2/persons/3` | 200 | 200 | ✅ | - |
| TC-PERSON-07 | 导出人员信息 | GET | `/meetings/2/persons/export` | 200 | 200 | ✅ | - |
| TC-MATERIAL-01 | 创建签到议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建议程议题议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建汇报发言议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建逐项表决/测评议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建批量表决/测评议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建差额评选议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建评审评分议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建人事专题议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02a | 创建宣誓标语议程 | POST | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-02b | 获取议程列表 | GET | `/meetings/2/agendas` | 200 | 200 | ✅ | - |
| TC-MATERIAL-03 | 上传议程文件 | POST | `/agendas/2/files` | 200 | 200 | ✅ | - |
| TC-MATERIAL-04 | 获取议程文件列表 | GET | `/agendas/2/files` | 200 | 200 | ✅ | - |
| TC-MATERIAL-05 | 更新议程状态 | PUT | `/agendas/2/status` | 200 | 200 | ✅ | - |
| TC-MATERIAL-06 | 获取会议所有文件 | GET | `/meetings/2/files` | 200 | 200 | ✅ | - |
| TC-MATERIAL-07 | 批量分发文件 | POST | `/meetings/2/files/batch-distribute` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-MATERIAL-08 | 添加会议日程 | POST | `/meetings/2/schedules` | 200 | 200 | ✅ | - |
| TC-MATERIAL-09 | 获取日程列表 | GET | `/meetings/2/schedules` | 200 | 200 | ✅ | - |
| TC-MATERIAL-10 | 更新日程 | PUT | `/schedules/2` | 200 | 200 | ✅ | - |
| TC-PROCESS-01 | 获取进程控制会议列表 | GET | `/process/meetings` | 200 | 200 | ✅ | - |
| TC-PROCESS-02 | 坐席监测 | GET | `/process/seat-status?meeting_id=2` | 200 | 200 | ✅ | - |
| TC-PROCESS-03 | 签到统计 | GET | `/process/signin-stats?meeting_id=2` | 200 | 200 | ✅ | - |
| TC-PROCESS-04 | 进程控制-获取议程列表 | GET | `/process/agendas?meeting_id=2` | 200 | 200 | ✅ | - |
| TC-PROCESS-05 | 获取大屏投影数据 | GET | `/process/projection?meeting_id=2` | 200 | 200 | ✅ | - |
| TC-PROCESS-06 | 开始议程 | PUT | `/process/agendas/2/start` | 200 | 400 | ❌ | 状态码不匹配: 期望200, 实际400 |
| TC-PROCESS-07 | 显示议程结果 | PUT | `/process/agendas/2/show-result` | 200 | 200 | ✅ | - |
| TC-PROCESS-08 | 结束议程 | PUT | `/process/agendas/2/end` | 200 | 200 | ✅ | - |
| TC-PROCESS-09 | 退出议程 | PUT | `/process/agendas/2/exit` | 200 | 200 | ✅ | - |
| TC-COMM-01 | 添加通信日志 | POST | `/communication/logs` | 200 | 200 | ✅ | - |
| TC-COMM-02 | 获取通信日志列表 | GET | `/communication/logs` | 200 | 200 | ✅ | - |
| TC-COMM-03 | 获取终端统计 | GET | `/communication/terminal-stats` | 200 | 200 | ✅ | - |
| TC-COMM-04 | 导出通信日志 | GET | `/communication/logs/export` | 200 | 200 | ✅ | - |
| TC-TERMINAL-01 | 添加终端设备 | POST | `/terminals` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-TERMINAL-02 | 获取终端列表 | GET | `/terminals` | 200 | 200 | ✅ | - |
| TC-TERMINAL-03 | 按在线状态筛选终端 | GET | `/terminals?online_status=在线` | 200 | 200 | ✅ | - |
| TC-TERMINAL-05 | 批量清除缓存 | POST | `/terminals/batch-clear-cache` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-TERMINAL-06 | 批量关机 | POST | `/terminals/batch-shutdown` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-TERMINAL-07 | 批量调节亮度 | POST | `/terminals/batch-brightness` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-TERMINAL-08 | 批量返回主页 | POST | `/terminals/batch-home` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-ARCHIVE-01 | 获取手写标记 | GET | `/archive/2/annotations/handwritten` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-02 | 获取审议备注 | GET | `/archive/2/annotations/notes` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-03 | 导出批注 | GET | `/archive/2/annotations/export` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-04 | 签到归档 | GET | `/archive/2/signin` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-05 | 签到板归档 | GET | `/archive/2/signin-board` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-06-逐项表决 | 表决归档-逐项表决 | GET | `/archive/2/vote/逐项表决` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-06-批量表决 | 表决归档-批量表决 | GET | `/archive/2/vote/批量表决` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-06-部门分组测评 | 表决归档-部门分组测评 | GET | `/archive/2/vote/部门分组测评` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-06-评审评分 | 表决归档-评审评分 | GET | `/archive/2/vote/评审评分` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-06-差额评选 | 表决归档-差额评选 | GET | `/archive/2/vote/差额评选` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-07 | 导出表决归档 | GET | `/archive/2/vote/export` | 200 | 400 | ❌ | 状态码不匹配: 期望200, 实际400 |
| TC-ARCHIVE-08 | 打包下载全部归档 | GET | `/archive/2/package-download` | 200 | 200 | ✅ | - |
| TC-ARCHIVE-09 | 历史材料查询 | GET | `/archive/history-materials` | 200 | 200 | ✅ | - |
| TC-LIB-01 | 创建文库文件夹 | POST | `/library/folders` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-LIB-02 | 获取文件夹列表 | GET | `/library/folders` | 200 | 200 | ✅ | - |
| TC-LIB-05 | 获取文库文件列表 | GET | `/library/files` | 200 | 200 | ✅ | - |
| TC-LIB-06 | 按文件夹筛选文件 | GET | `/library/files?folder_id=None` | 200 | 200 | ✅ | - |
| TC-APPROVAL-01 | 上传签批文档 | POST | `/approval/upload` | 200 | 200 | ✅ | - |
| TC-APPROVAL-02 | 获取收到的签批 | GET | `/approval/received` | 200 | 200 | ✅ | - |
| TC-APPROVAL-03 | 获取发出的签批 | GET | `/approval/sent` | 200 | 200 | ✅ | - |
| TC-APPROVAL-04 | 获取签批详情 | GET | `/approval/1` | 200 | 200 | ✅ | - |
| TC-APPROVAL-05 | 签批批注 | PUT | `/approval/1/annotate` | 200 | 200 | ✅ | - |
| TC-APPROVAL-06 | 转发签批 | POST | `/approval/1/forward` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-APPROVAL-07 | 获取转发记录 | GET | `/approval/1/forwards` | 200 | 200 | ✅ | - |
| TC-APPROVAL-08 | 导出签批 | GET | `/approval/1/export` | 200 | 200 | ✅ | - |
| TC-TOOLS-01 | 添加应用工具 | POST | `/apps` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-TOOLS-02 | 获取应用列表 | GET | `/apps` | 200 | 200 | ✅ | - |
| TC-TOOLS-04 | 上传协作白板 | POST | `/whiteboards` | 200 | 500 | ❌ | 状态码不匹配: 期望200, 实际500 |
| TC-TOOLS-05 | 获取白板列表 | GET | `/whiteboards` | 200 | 200 | ✅ | - |
| TC-ACCOUNT-01 | 添加人员账号 | POST | `/persons` | 200 | 200 | ✅ | - |
| TC-ACCOUNT-02 | 获取人员账号列表 | GET | `/persons` | 200 | 200 | ✅ | - |
| TC-ACCOUNT-03 | 搜索人员账号 | GET | `/persons?search=自动` | 200 | 200 | ✅ | - |
| TC-ACCOUNT-04 | 获取分组列表 | GET | `/groups` | 200 | 200 | ✅ | - |
| TC-ACCOUNT-05 | 添加分组 | POST | `/groups` | 200 | 422 | ❌ | 状态码不匹配: 期望200, 实际422 |
| TC-ACCOUNT-10 | 下载导入模板 | GET | `/persons/template` | 200 | 200 | ✅ | - |
| TC-ACCOUNT-11 | 获取管理员列表 | GET | `/admins` | 200 | 200 | ✅ | - |
| TC-ACCOUNT-12 | 添加管理员 | POST | `/admins` | 200 | 200 | ✅ | - |
| TC-CONFIG-01 | 获取所有配置 | GET | `/config` | 200 | 200 | ✅ | - |
| TC-CONFIG-02 | 获取单个配置 | GET | `/config/site_url` | 200 | 200 | ✅ | - |
| TC-CONFIG-03 | 批量更新配置 | PUT | `/config` | 200 | 200 | ✅ | - |
| TC-APP-01 | APP首页数据 | GET | `/mobile/home` | 200 | 403 | ❌ | 状态码不匹配: 期望200, 实际403 |
| TC-APP-02 | APP会议列表 | GET | `/mobile/meetings` | 200 | 403 | ❌ | 状态码不匹配: 期望200, 实际403 |
| TC-APP-03 | APP签到 | POST | `/mobile/signin` | 200 | 403 | ❌ | 状态码不匹配: 期望200, 实际403 |
| TC-APP-04 | APP议程文件 | GET | `/mobile/agendas/2/files` | 200 | 200 | ✅ | - |
| TC-APP-05 | APP文库文件夹 | GET | `/mobile/library/folders` | 200 | 403 | ❌ | 状态码不匹配: 期望200, 实际403 |
| TC-APP-07 | APP收藏夹 | GET | `/mobile/favorites` | 200 | 403 | ❌ | 状态码不匹配: 期望200, 实际403 |
| TC-APP-13 | APP个人资料 | GET | `/mobile/profile` | 200 | 403 | ❌ | 状态码不匹配: 期望200, 实际403 |
| TC-APP-14 | APP更新个人资料 | PUT | `/mobile/profile` | 200 | 403 | ❌ | 状态码不匹配: 期望200, 实际403 |
| TC-APP-15 | APP通讯录 | GET | `/mobile/contacts` | 200 | 200 | ✅ | - |
| TC-SERVICE-01 | 创建服务请求 | POST | `/service/requests` | 200 | 200 | ✅ | - |
| TC-SERVICE-02 | 获取服务请求列表 | GET | `/service/requests` | 200 | 200 | ✅ | - |
| TC-SERVICE-03 | 更新服务请求状态 | PUT | `/service/requests/1/status` | 200 | 200 | ✅ | - |
| TC-SERVICE-04 | 发送纸条消息 | POST | `/service/notes` | 200 | 200 | ✅ | - |
| TC-SERVICE-05 | 获取纸条消息 | GET | `/service/notes` | 200 | 200 | ✅ | - |
| TC-HOST-01 | 主持平板会议列表 | GET | `/host/meetings` | 200 | 200 | ✅ | - |
| TC-HOST-02 | 主持平板会议信息 | GET | `/host/meetings/2/info` | 200 | 200 | ✅ | - |
| TC-HOST-03 | 主持平板签到统计 | GET | `/host/signin-stats` | 200 | 200 | ✅ | - |
| TC-HOST-04 | 主持平板-开始议程 | PUT | `/host/agendas/2/control` | 200 | 200 | ✅ | - |
| TC-HOST-05 | 主持平板-结束议程 | PUT | `/host/agendas/2/control` | 200 | 200 | ✅ | - |
| TC-HOST-06 | 主持平板-投票结果 | GET | `/host/vote-results/2` | 200 | 200 | ✅ | - |
| TC-HOST-07 | 设置投影模式 | PUT | `/host/projection-mode` | 200 | 200 | ✅ | - |
| TC-PROJ-01 | 投影大屏会议列表 | GET | `/projector/meetings` | 200 | 200 | ✅ | - |
| TC-PROJ-02 | 投影大屏展示内容 | GET | `/projector/meetings/2/display` | 200 | 200 | ✅ | - |
| TC-PROJ-03 | 投影大屏签到统计 | GET | `/projector/meetings/2/signin-stats` | 200 | 200 | ✅ | - |
| TC-PROJ-04 | 投影大屏投票结果 | GET | `/projector/vote-results/2` | 200 | 200 | ✅ | - |
| TC-WAIT-01 | 候会大屏会议列表 | GET | `/waiting/meetings` | 200 | 200 | ✅ | - |
| TC-WAIT-02 | 候会大屏配置 | GET | `/waiting/config` | 200 | 200 | ✅ | - |

## 失败用例分类分析

24条失败用例可归为以下5类：

### 类别A：测试脚本参数格式问题（11条）- 非后端Bug

| 编号 | 用例 | 原因 | 后端实际行为 |
|------|------|------|------|
| TC-MATERIAL-07 | 批量分发文件 | file_ids/person_ids发送了int，后端Pydantic校验期望string | 参数类型校验生效（422），属于正常 |
| TC-TERMINAL-01 | 添加终端设备 | battery/signal_strength发送了int，后端期望string | 同上，正常校验 |
| TC-TERMINAL-05 | 批量清除缓存 | 后端batch-clear-cache需要body参数，脚本未传 | 正常参数校验 |
| TC-TERMINAL-06 | 批量关机 | 同上，缺少参数 | 正常参数校验 |
| TC-TERMINAL-07 | 批量调节亮度 | ids字段缺失 | 正常参数校验 |
| TC-TERMINAL-08 | 批量返回主页 | 缺少参数 | 正常参数校验 |
| TC-LIB-01 | 创建文库文件夹 | 参数发送方式对不上后端期望的Form格式 | 正常参数校验 |
| TC-APPROVAL-06 | 转发签批 | to_person_ids参数格式不匹配 | 正常参数校验 |
| TC-TOOLS-01 | 添加应用工具 | 参数格式不匹配 | 正常参数校验 |
| TC-ACCOUNT-05 | 添加分组 | 分组名称通过json发送，后端期望query参数 | 正常参数校验 |
| TC-ARCHIVE-07 | 导出表决归档 | 路由优先级问题：/vote/export被/vote/{type}捕获，export被当作无效的投票类型 | 路由设计需优化 |

### 类别B：APP端接口权限校验（7条）- 非Bug

| 编号 | 用例 | 原因 |
|------|------|------|
| TC-APP-01~03,05,07,13,14 | APP端接口 | 返回403 "仅参会人员可访问"。管理员token(user_type=admin)调用人员端专用接口被正确拒绝，属于权限控制正常行为 |

### 类别C：预期业务逻辑（3条）- 非Bug

| 编号 | 用例 | 原因 |
|------|------|------|
| TC-AUTH-03 | 错误密码登录 | 正确返回401+错误信息，接口正确拒绝了错误密码 |
| TC-AUTH-04 | 不存在的账号 | 正确返回401+"账号不存在"，接口正确拒绝了不存在账号 |
| TC-PROCESS-06 | 开始议程 | 议程已处于"进行中"状态无法再次开始，返回400合理 |

### 类别D：实际Bug（2条）

| 编号 | 用例 | 现象 | 严重程度 |
|------|------|------|------|
| TC-AUTH-07 | GET /meetings 未认证可访问 | 不携带token即可获取全部会议列表 | 中等 |
| TC-TOOLS-04 | POST /whiteboards 500错误 | 上传协作白板接口抛出Internal Server Error | 严重 |

### 类别E：环境问题（1条）

| 编号 | 用例 | 原因 |
|------|------|------|
| TC-AUTH-02 | 人员登录-预置账号zhangsan | 数据库中不存在该账号，前端mock数据未同步到DB |

## 实际Bug详情

### BUG-10 [中等]：GET /meetings 接口缺少认证保护
- **文件**：`routers/meetings_router.py`
- **现象**：不携带token即可获取全部会议列表数据
- **影响**：任何人可通过直接访问接口获取所有会议信息，违反PRD中分级权限管理要求
- **修复**：在list接口添加 `Depends(get_current_admin)` 依赖

### BUG-11 [严重]：POST /whiteboards 上传白板返回500
- **文件**：`routers/tools_router.py`
- **现象**：上传协作白板接口抛出 Internal Server Error
- **影响**：协作白板功能完全不可用
- **修复**：排查文件保存逻辑和数据库写入的异常处理

### BUG-12 [低]：登录失败返回HTTP 401而非200
- **文件**：`routers/auth_router.py`
- **现象**：错误密码/不存在账号登录返回HTTP 401而非HTTP 200+统一错误码
- **影响**：前端通用拦截器可能将401误判为Token过期强制跳转登录页
- **修复**：登录接口失败时应返回HTTP 200，通过body中code字段区分

### BUG-13 [低]：GET /archive/{id}/vote/export 路由冲突
- **文件**：`routers/archive_router.py`
- **现象**：`/vote/{type}` 路由将 "export" 当作无效的投票类型
- **修复**：将 export 路由定义在 `/{type}` 路由之前，或使用独立路径

## 模块统计

| 模块 | 用例数 | 通过 | 失败 | 通过率 |
|------|--------|------|------|--------|
| 认证模块 | 7 | 3 | 4 | 43% |
| 会议管理 | 8 | 8 | 0 | 100% |
| 人员管理 | 7 | 7 | 0 | 100% |
| 材料管理 | 18 | 17 | 1 | 94% |
| 进程控制 | 9 | 8 | 1 | 89% |
| 通信监控 | 4 | 4 | 0 | 100% |
| 终端管控 | 7 | 2 | 5 | 29% |
| 会后归档 | 13 | 12 | 1 | 92% |
| 文库管理 | 4 | 3 | 1 | 75% |
| 签批管理 | 8 | 7 | 1 | 88% |
| 工具管理 | 4 | 2 | 2 | 50% |
| 账号管理 | 8 | 7 | 1 | 88% |
| 参数配置 | 3 | 3 | 0 | 100% |
| APP端接口 | 9 | 2 | 7 | 22% |
| 服务人员端 | 5 | 5 | 0 | 100% |
| 主持平板 | 7 | 7 | 0 | 100% |
| 投影大屏 | 4 | 4 | 0 | 100% |
| 候会大屏 | 2 | 2 | 0 | 100% |
| 健康检查 | 2 | 2 | 0 | 100% |

## 失败用例详情

### TC-AUTH-02: 人员登录-预置账号
- **路径**: `POST /auth/login`
- **期望状态码**: 200, **实际**: 401
- **失败原因**: 状态码不匹配: 期望200, 实际401
- **响应内容**: `{'detail': '账号不存在'}`

### TC-AUTH-03: 错误密码登录
- **路径**: `POST /auth/login`
- **期望状态码**: 200, **实际**: 401
- **失败原因**: 状态码不匹配: 期望200, 实际401
- **响应内容**: `{'detail': '密码错误'}`

### TC-AUTH-04: 不存在的账号登录
- **路径**: `POST /auth/login`
- **期望状态码**: 200, **实际**: 401
- **失败原因**: 状态码不匹配: 期望200, 实际401
- **响应内容**: `{'detail': '账号不存在'}`

### TC-AUTH-07: 未认证访问会议列表(预期401)
- **路径**: `GET /meetings`
- **期望状态码**: 401, **实际**: 200
- **失败原因**: 状态码不匹配: 期望401, 实际200
- **响应内容**: `{'code': 0, 'data': [{'id': 1, 'name': '测试会议', 'date': '2026-08-15', 'time': '09:00-12:00', 'location': '3楼会议室', 'room': '301', 'type': '常委会', 'status': '未开始', 'emblem': None, 'desk_card': None, 'sign_in_enabled': 0, 'file_export_enabled': 0, 'preview_image': None, 'schedule': None, 'created_at': '2`

### TC-MATERIAL-07: 批量分发文件
- **路径**: `POST /meetings/2/files/batch-distribute`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'string_type', 'loc': ['body', 'file_ids', 0], 'msg': 'Input should be a valid string', 'input': 1}, {'type': 'string_type', 'loc': ['body', 'person_ids', 0], 'msg': 'Input should be a valid string', 'input': 3}]}`

### TC-PROCESS-06: 开始议程
- **路径**: `PUT /process/agendas/2/start`
- **期望状态码**: 200, **实际**: 400
- **失败原因**: 状态码不匹配: 期望200, 实际400
- **响应内容**: `{'detail': "当前议程状态为'进行中'，无法开始"}`

### TC-TERMINAL-01: 添加终端设备
- **路径**: `POST /terminals`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'string_type', 'loc': ['body', 'battery'], 'msg': 'Input should be a valid string', 'input': 85}, {'type': 'string_type', 'loc': ['body', 'signal_strength'], 'msg': 'Input should be a valid string', 'input': 4}]}`

### TC-TERMINAL-05: 批量清除缓存
- **路径**: `POST /terminals/batch-clear-cache`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['body'], 'msg': 'Field required', 'input': None}]}`

### TC-TERMINAL-06: 批量关机
- **路径**: `POST /terminals/batch-shutdown`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['body'], 'msg': 'Field required', 'input': None}]}`

### TC-TERMINAL-07: 批量调节亮度
- **路径**: `POST /terminals/batch-brightness`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['body', 'ids'], 'msg': 'Field required', 'input': {'brightness': 70}}]}`

### TC-TERMINAL-08: 批量返回主页
- **路径**: `POST /terminals/batch-home`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['body'], 'msg': 'Field required', 'input': None}]}`

### TC-ARCHIVE-07: 导出表决归档
- **路径**: `GET /archive/2/vote/export`
- **期望状态码**: 200, **实际**: 400
- **失败原因**: 状态码不匹配: 期望200, 实际400
- **响应内容**: `{'detail': '无效的投票类型: export，可选值: 差额评选, 批量表决, 评审评分, 逐项表决, 部门分组测评'}`

### TC-LIB-01: 创建文库文件夹
- **路径**: `POST /library/folders`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['body', 'name'], 'msg': 'Field required', 'input': None}]}`

### TC-APPROVAL-06: 转发签批
- **路径**: `POST /approval/1/forward`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['body', 'to_person_ids'], 'msg': 'Field required', 'input': None}]}`

### TC-TOOLS-01: 添加应用工具
- **路径**: `POST /apps`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['body', 'name'], 'msg': 'Field required', 'input': None}, {'type': 'missing', 'loc': ['body', 'package_name'], 'msg': 'Field required', 'input': None}]}`

### TC-TOOLS-04: 上传协作白板
- **路径**: `POST /whiteboards`
- **期望状态码**: 200, **实际**: 500
- **失败原因**: 状态码不匹配: 期望200, 实际500
- **响应内容**: `Internal Server Error`

### TC-ACCOUNT-05: 添加分组
- **路径**: `POST /groups`
- **期望状态码**: 200, **实际**: 422
- **失败原因**: 状态码不匹配: 期望200, 实际422
- **响应内容**: `{'detail': [{'type': 'missing', 'loc': ['query', 'name'], 'msg': 'Field required', 'input': None}]}`

### TC-APP-01: APP首页数据
- **路径**: `GET /mobile/home`
- **期望状态码**: 200, **实际**: 403
- **失败原因**: 状态码不匹配: 期望200, 实际403
- **响应内容**: `{'detail': '仅参会人员可访问'}`

### TC-APP-02: APP会议列表
- **路径**: `GET /mobile/meetings`
- **期望状态码**: 200, **实际**: 403
- **失败原因**: 状态码不匹配: 期望200, 实际403
- **响应内容**: `{'detail': '仅参会人员可访问'}`

### TC-APP-03: APP签到
- **路径**: `POST /mobile/signin`
- **期望状态码**: 200, **实际**: 403
- **失败原因**: 状态码不匹配: 期望200, 实际403
- **响应内容**: `{'detail': '仅参会人员可访问'}`

### TC-APP-05: APP文库文件夹
- **路径**: `GET /mobile/library/folders`
- **期望状态码**: 200, **实际**: 403
- **失败原因**: 状态码不匹配: 期望200, 实际403
- **响应内容**: `{'detail': '仅参会人员可访问'}`

### TC-APP-07: APP收藏夹
- **路径**: `GET /mobile/favorites`
- **期望状态码**: 200, **实际**: 403
- **失败原因**: 状态码不匹配: 期望200, 实际403
- **响应内容**: `{'detail': '仅参会人员可访问'}`

### TC-APP-13: APP个人资料
- **路径**: `GET /mobile/profile`
- **期望状态码**: 200, **实际**: 403
- **失败原因**: 状态码不匹配: 期望200, 实际403
- **响应内容**: `{'detail': '仅参会人员可访问'}`

### TC-APP-14: APP更新个人资料
- **路径**: `PUT /mobile/profile`
- **期望状态码**: 200, **实际**: 403
- **失败原因**: 状态码不匹配: 期望200, 实际403
- **响应内容**: `{'detail': '仅参会人员可访问'}`

---
*报告生成时间: 2026-08-12 10:44:16*