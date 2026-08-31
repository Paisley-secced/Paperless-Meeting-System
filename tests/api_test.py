#!/usr/bin/env python3
"""
无纸化会议系统 — 接口自动化测试脚本
后端: http://localhost:18080, 接口前缀: /app
管理员: manager/123456
"""

import requests
import json
import time
import os
import sys
from datetime import datetime

# ============================================================
# 配置
# ============================================================
BASE_URL = "http://localhost:18080"
PREFIX = "/app"
ADMIN_ACCOUNT = "manager"
ADMIN_PASSWORD = "123456"
TEST_RESOURCES = "/data/share/project/tests/test_resources"

# 全局变量
token = None
created_ids = {}  # 存储测试中创建的ID，用于cleanup
test_results = []
SUCCESS_COUNT = 0
FAIL_COUNT = 0

# ============================================================
# 工具函数
# ============================================================

def get_headers():
    """获取带auth的请求头"""
    h = {"Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return h

def get_headers_multipart():
    """获取multipart请求头"""
    h = {}
    if token:
        h["Authorization"] = f"Bearer {token}"
    return h

def api(method, path, **kwargs):
    """统一API调用"""
    url = f"{BASE_URL}{PREFIX}{path}"
    if "headers" not in kwargs:
        if "files" in kwargs:
            kwargs["headers"] = get_headers_multipart()
        else:
            kwargs["headers"] = get_headers()
    try:
        resp = requests.request(method, url, timeout=30, **kwargs)
        return resp
    except Exception as e:
        return type('ErrorResp', (), {"status_code": 0, "text": str(e), "json": lambda: {}})()

def record(case_id, name, method, path, resp, expected_code=200, check_body=None):
    """记录测试结果"""
    global SUCCESS_COUNT, FAIL_COUNT
    status = resp.status_code
    try:
        body = resp.json()
    except:
        body = resp.text[:200]

    passed = True
    details = []

    # 检查状态码
    if status != expected_code:
        passed = False
        details.append(f"状态码不匹配: 期望{expected_code}, 实际{status}")

    # 检查响应体
    if check_body and passed:
        for key, expected_val in check_body.items():
            actual_val = body.get(key) if isinstance(body, dict) else None
            if actual_val != expected_val:
                passed = False
                details.append(f"响应字段[{key}]不匹配: 期望{expected_val}, 实际{actual_val}")

    if passed:
        SUCCESS_COUNT += 1
        result = "PASS"
    else:
        FAIL_COUNT += 1
        result = "FAIL"

    test_results.append({
        "case_id": case_id,
        "name": name,
        "method": method,
        "path": path,
        "expected_code": expected_code,
        "actual_code": status,
        "result": result,
        "details": "; ".join(details) if details else "",
        "response_snippet": str(body)[:300]
    })

    status_icon = "✓" if passed else "✗"
    print(f"  [{status_icon}] {case_id}: {name} (HTTP {status})")
    if details:
        for d in details:
            print(f"      ⚠ {d}")

    return body if isinstance(body, dict) else {}

def summarize():
    """输出测试总结"""
    total = SUCCESS_COUNT + FAIL_COUNT
    print("\n" + "=" * 60)
    print(f"测试完成: 共 {total} 条, 通过 {SUCCESS_COUNT} 条, 失败 {FAIL_COUNT} 条")
    if total > 0:
        print(f"通过率: {SUCCESS_COUNT/total*100:.1f}%")
    print("=" * 60)

# ============================================================
# 测试阶段
# ============================================================

def test_auth():
    """认证模块测试"""
    print("\n>>> 认证模块测试")

    # TC-AUTH-01: 管理员登录
    resp = api("POST", "/auth/login", json={"account": ADMIN_ACCOUNT, "password": ADMIN_PASSWORD})
    body = record("TC-AUTH-01", "管理员登录-正常", "POST", "/auth/login", resp, 200)
    if "token" in body:
        global token
        token = body["token"]
        created_ids["admin_token"] = token
        print(f"    获取Token成功")

    # TC-AUTH-02: 人员登录
    resp = api("POST", "/auth/login", json={"account": "zhangsan", "password": "123456"})
    person_body = record("TC-AUTH-02", "人员登录-预置账号", "POST", "/auth/login", resp, 200)

    # TC-AUTH-03: 错误密码登录
    resp = api("POST", "/auth/login", json={"account": ADMIN_ACCOUNT, "password": "wrong_password"})
    record("TC-AUTH-03", "错误密码登录", "POST", "/auth/login", resp, 200, check_body={"code": 0})

    # TC-AUTH-04: 不存在账号登录
    resp = api("POST", "/auth/login", json={"account": "nonexistent_user", "password": "123456"})
    record("TC-AUTH-04", "不存在的账号登录", "POST", "/auth/login", resp, 200)

    # TC-AUTH-05: 获取当前用户信息
    resp = api("GET", "/auth/me")
    record("TC-AUTH-05", "获取当前用户信息", "GET", "/auth/me", resp, 200)

    # TC-AUTH-06: 修改密码
    resp = api("POST", "/auth/change-password", json={"old_password": ADMIN_PASSWORD, "new_password": ADMIN_PASSWORD})
    record("TC-AUTH-06", "修改密码-新旧相同", "POST", "/auth/change-password", resp, 200)

    # 未认证访问
    old_token = token
    token = None
    resp = api("GET", "/meetings")
    record("TC-AUTH-07", "未认证访问会议列表(预期401)", "GET", "/meetings", resp, 401)
    token = old_token

def test_meetings():
    """会议管理模块测试"""
    print("\n>>> 会议管理模块测试")

    # TC-MEETING-01: 创建会议
    meeting_data = {
        "name": f"自动化测试会议_{int(time.time())}",
        "date": "2026-08-20",
        "time": "09:00-17:00",
        "location": "测试会议室A",
        "room": "301会议室",
        "type": "常委会",
        "sign_in_enabled": True,
        "file_export_enabled": True
    }
    resp = api("POST", "/meetings", json=meeting_data)
    body = record("TC-MEETING-01", "创建会议", "POST", "/meetings", resp, 200)
    if body.get("code") in [0, 200] and body.get("data"):
        created_ids["meeting_id"] = body["data"].get("id")

    # TC-MEETING-02: 获取会议列表
    resp = api("GET", "/meetings")
    record("TC-MEETING-02", "获取会议列表", "GET", "/meetings", resp, 200)

    # TC-MEETING-03: 按名称搜索
    resp = api("GET", "/meetings", params={"name": "自动化测试"})
    record("TC-MEETING-03", "按名称搜索会议", "GET", "/meetings?name=自动化测试", resp, 200)

    # TC-MEETING-04: 按类型筛选
    resp = api("GET", "/meetings", params={"type": "常委会"})
    record("TC-MEETING-04", "按类型筛选会议", "GET", "/meetings?type=常委会", resp, 200)

    # TC-MEETING-05: 按状态筛选
    resp = api("GET", "/meetings", params={"status": "未开始"})
    record("TC-MEETING-05", "按状态筛选会议", "GET", "/meetings?status=未开始", resp, 200)

    # 获取会议ID
    mid = created_ids.get("meeting_id")
    if mid:
        # TC-MEETING-06: 获取单个会议详情
        resp = api("GET", f"/meetings/{mid}")
        record("TC-MEETING-06", "获取会议详情", "GET", f"/meetings/{mid}", resp, 200)

        # TC-MEETING-07: 更新会议
        resp = api("PUT", f"/meetings/{mid}", json={"location": "更新后的会议室"})
        record("TC-MEETING-07", "更新会议信息", "PUT", f"/meetings/{mid}", resp, 200)

        # TC-MEETING-08: 复制会议
        resp = api("POST", f"/meetings/{mid}/copy")
        body = record("TC-MEETING-08", "复制会议", "POST", f"/meetings/{mid}/copy", resp, 200)
        if body.get("code") in [0, 200] and body.get("data"):
            created_ids["copied_meeting_id"] = body["data"].get("id")

def test_persons():
    """人员管理模块测试"""
    print("\n>>> 人员管理模块测试")

    mid = created_ids.get("meeting_id")
    if not mid:
        print("  跳过(无会议ID)")
        return

    # 添加人员
    person_data = {
        "account": f"test_person_{int(time.time())}",
        "name": "测试人员A",
        "role": "出席人员",
        "group": "常委会委员",
        "desk_card": "A01",
        "position": "主任",
        "unit": "测试单位"
    }
    resp = api("POST", f"/meetings/{mid}/persons", json=person_data)
    body = record("TC-PERSON-01", "添加参会人员", "POST", f"/meetings/{mid}/persons", resp, 200)
    if body.get("code") in [0, 200]:
        # 获取人员列表来取ID
        resp2 = api("GET", f"/meetings/{mid}/persons")
        if resp2.status_code == 200:
            pdata = resp2.json()
            if pdata.get("data"):
                created_ids["person_id"] = pdata["data"][0]["id"] if pdata["data"] else None

    # 获取人员列表
    resp = api("GET", f"/meetings/{mid}/persons")
    record("TC-PERSON-02", "获取人员列表", "GET", f"/meetings/{mid}/persons", resp, 200)

    # 搜索人员
    resp = api("GET", f"/meetings/{mid}/persons", params={"search": "测试"})
    record("TC-PERSON-03", "按账号搜索人员", "GET", f"/meetings/{mid}/persons?search=测试", resp, 200)

    # 按角色筛选
    resp = api("GET", f"/meetings/{mid}/persons", params={"role": "出席人员"})
    record("TC-PERSON-04", "按角色筛选人员", "GET", f"/meetings/{mid}/persons?role=出席人员", resp, 200)

    pid = created_ids.get("person_id")
    if pid:
        # 切换状态
        resp = api("PUT", f"/meetings/{mid}/persons/{pid}/status")
        record("TC-PERSON-05", "切换人员出席状态", "PUT", f"/meetings/{mid}/persons/{pid}/status", resp, 200)

        # 更新人员
        resp = api("PUT", f"/meetings/{mid}/persons/{pid}", json={"desk_card": "A02"})
        record("TC-PERSON-06", "更新人员信息", "PUT", f"/meetings/{mid}/persons/{pid}", resp, 200)

    # 导出人员
    resp = api("GET", f"/meetings/{mid}/persons/export")
    record("TC-PERSON-07", "导出人员信息", "GET", f"/meetings/{mid}/persons/export", resp, 200)

def test_materials():
    """材料管理模块测试"""
    print("\n>>> 材料管理模块测试")

    mid = created_ids.get("meeting_id")
    if not mid:
        print("  跳过(无会议ID)")
        return

    # 创建议程
    agenda_data = {
        "type": "签到",
        "title": f"自动化测试议程_{int(time.time())}",
        "order": 1,
        "status": "未开始"
    }
    resp = api("POST", f"/meetings/{mid}/agendas", json=agenda_data)
    body = record("TC-MATERIAL-01", "创建签到议程", "POST", f"/meetings/{mid}/agendas", resp, 200)
    if body.get("code") in [0, 200] and body.get("data"):
        created_ids["agenda_id"] = body["data"].get("id")

    aid = created_ids.get("agenda_id")

    # 创建多种议程类型
    agenda_types = ["议程议题", "汇报发言", "逐项表决/测评", "批量表决/测评", "差额评选", "评审评分", "人事专题", "宣誓标语"]
    created_agendas = []
    for i, atype in enumerate(agenda_types):
        resp = api("POST", f"/meetings/{mid}/agendas", json={"type": atype, "title": f"{atype}-自动化测试", "order": i+2})
        body = record(f"TC-MATERIAL-02a", f"创建{atype}议程", "POST", f"/meetings/{mid}/agendas", resp, 200)
        if body.get("code") in [0, 200] and body.get("data"):
            created_agendas.append(body["data"].get("id"))

    # 获取议程列表
    resp = api("GET", f"/meetings/{mid}/agendas")
    record("TC-MATERIAL-02b", "获取议程列表", "GET", f"/meetings/{mid}/agendas", resp, 200)

    if aid:
        # 上传文件到议程
        test_png = f"{TEST_RESOURCES}/test_image_01.png"
        if os.path.exists(test_png):
            with open(test_png, "rb") as f:
                resp = api("POST", f"/agendas/{aid}/files", files={"file": ("test_doc.png", f, "image/png")})
            body = record("TC-MATERIAL-03", "上传议程文件", "POST", f"/agendas/{aid}/files", resp, 200)
            if body.get("code") in [0, 200] and body.get("data"):
                created_ids["file_id"] = body["data"].get("id")

        # 获取议程文件列表
        resp = api("GET", f"/agendas/{aid}/files")
        record("TC-MATERIAL-04", "获取议程文件列表", "GET", f"/agendas/{aid}/files", resp, 200)

        # 更新议程状态
        resp = api("PUT", f"/agendas/{aid}/status", json={"status": "进行中"})
        record("TC-MATERIAL-05", "更新议程状态", "PUT", f"/agendas/{aid}/status", resp, 200)

    # 获取会议文件
    resp = api("GET", f"/meetings/{mid}/files")
    record("TC-MATERIAL-06", "获取会议所有文件", "GET", f"/meetings/{mid}/files", resp, 200)

    # 批量分发文件
    fid = created_ids.get("file_id")
    pid = created_ids.get("person_id")
    if fid and pid:
        resp = api("POST", f"/meetings/{mid}/files/batch-distribute", json={"file_ids": [fid], "person_ids": [pid]})
        record("TC-MATERIAL-07", "批量分发文件", "POST", f"/meetings/{mid}/files/batch-distribute", resp, 200)

    # 添加日程
    resp = api("POST", f"/meetings/{mid}/schedules", json={"title": "测试日程", "time_range": "09:00-10:00", "content": "日程内容"})
    sbody = record("TC-MATERIAL-08", "添加会议日程", "POST", f"/meetings/{mid}/schedules", resp, 200)
    if sbody.get("code") in [0, 200] and sbody.get("data"):
        created_ids["schedule_id"] = sbody["data"].get("id")

    # 获取日程列表
    resp = api("GET", f"/meetings/{mid}/schedules")
    record("TC-MATERIAL-09", "获取日程列表", "GET", f"/meetings/{mid}/schedules", resp, 200)

    sid = created_ids.get("schedule_id")
    if sid:
        resp = api("PUT", f"/schedules/{sid}", json={"title": "更新后日程"})
        record("TC-MATERIAL-10", "更新日程", "PUT", f"/schedules/{sid}", resp, 200)

def test_process():
    """进程控制模块测试"""
    print("\n>>> 进程控制模块测试")

    mid = created_ids.get("meeting_id")
    if not mid:
        print("  跳过(无会议ID)")
        return

    # 获取进程控制会议列表
    resp = api("GET", "/process/meetings")
    record("TC-PROCESS-01", "获取进程控制会议列表", "GET", "/process/meetings", resp, 200)

    # 坐席监测
    resp = api("GET", "/process/seat-status", params={"meeting_id": mid})
    record("TC-PROCESS-02", "坐席监测", "GET", f"/process/seat-status?meeting_id={mid}", resp, 200)

    # 签到统计
    resp = api("GET", "/process/signin-stats", params={"meeting_id": mid})
    record("TC-PROCESS-03", "签到统计", "GET", f"/process/signin-stats?meeting_id={mid}", resp, 200)

    # 获取议程列表(进程控制)
    resp = api("GET", "/process/agendas", params={"meeting_id": mid})
    record("TC-PROCESS-04", "进程控制-获取议程列表", "GET", f"/process/agendas?meeting_id={mid}", resp, 200)

    # 投影数据
    resp = api("GET", "/process/projection", params={"meeting_id": mid})
    record("TC-PROCESS-05", "获取大屏投影数据", "GET", f"/process/projection?meeting_id={mid}", resp, 200)

    aid = created_ids.get("agenda_id")
    if aid:
        resp = api("PUT", f"/process/agendas/{aid}/start")
        record("TC-PROCESS-06", "开始议程", "PUT", f"/process/agendas/{aid}/start", resp, 200)

        resp = api("PUT", f"/process/agendas/{aid}/show-result")
        record("TC-PROCESS-07", "显示议程结果", "PUT", f"/process/agendas/{aid}/show-result", resp, 200)

        resp = api("PUT", f"/process/agendas/{aid}/end")
        record("TC-PROCESS-08", "结束议程", "PUT", f"/process/agendas/{aid}/end", resp, 200)

        resp = api("PUT", f"/process/agendas/{aid}/exit")
        record("TC-PROCESS-09", "退出议程", "PUT", f"/process/agendas/{aid}/exit", resp, 200)

def test_communication():
    """通信监控模块测试"""
    print("\n>>> 通信监控模块测试")

    mid = created_ids.get("meeting_id")

    # 添加通信日志
    resp = api("POST", "/communication/logs", json={"category": "系统日志", "description": "自动化测试日志", "meeting_id": mid})
    body = record("TC-COMM-01", "添加通信日志", "POST", "/communication/logs", resp, 200)
    if body.get("code") in [0, 200] and body.get("data"):
        created_ids["log_id"] = body["data"].get("id")

    # 获取通信日志列表
    resp = api("GET", "/communication/logs")
    record("TC-COMM-02", "获取通信日志列表", "GET", "/communication/logs", resp, 200)

    # 终端统计
    resp = api("GET", "/communication/terminal-stats")
    record("TC-COMM-03", "获取终端统计", "GET", "/communication/terminal-stats", resp, 200)

    # 导出日志
    resp = api("GET", "/communication/logs/export")
    record("TC-COMM-04", "导出通信日志", "GET", "/communication/logs/export", resp, 200)

def test_terminals():
    """终端管控模块测试"""
    print("\n>>> 终端管控模块测试")

    mid = created_ids.get("meeting_id")

    # 添加终端
    terminal_data = {
        "name": "测试平板-01",
        "account": "test_person_terminal",
        "status": "在线",
        "online_status": "在线",
        "battery": 85,
        "wifi_name": "Meeting-WiFi",
        "signal_strength": 4,
        "app_version": "1.0.0",
        "meeting_id": mid
    }
    resp = api("POST", "/terminals", json=terminal_data)
    body = record("TC-TERMINAL-01", "添加终端设备", "POST", "/terminals", resp, 200)
    if body.get("code") in [0, 200] and body.get("data"):
        created_ids["terminal_id"] = body["data"].get("id")

    # 获取终端列表
    resp = api("GET", "/terminals")
    record("TC-TERMINAL-02", "获取终端列表", "GET", "/terminals", resp, 200)

    # 按条件筛选
    resp = api("GET", "/terminals", params={"online_status": "在线"})
    record("TC-TERMINAL-03", "按在线状态筛选终端", "GET", "/terminals?online_status=在线", resp, 200)

    tid = created_ids.get("terminal_id")
    if tid:
        resp = api("PUT", f"/terminals/{tid}", json={"battery": 50})
        record("TC-TERMINAL-04", "更新终端信息", "PUT", f"/terminals/{tid}", resp, 200)

    # 批量操作(记录日志型)
    resp = api("POST", "/terminals/batch-clear-cache")
    record("TC-TERMINAL-05", "批量清除缓存", "POST", "/terminals/batch-clear-cache", resp, 200)

    resp = api("POST", "/terminals/batch-shutdown")
    record("TC-TERMINAL-06", "批量关机", "POST", "/terminals/batch-shutdown", resp, 200)

    resp = api("POST", "/terminals/batch-brightness", json={"brightness": 70})
    record("TC-TERMINAL-07", "批量调节亮度", "POST", "/terminals/batch-brightness", resp, 200)

    resp = api("POST", "/terminals/batch-home")
    record("TC-TERMINAL-08", "批量返回主页", "POST", "/terminals/batch-home", resp, 200)

def test_archive():
    """会后归档模块测试"""
    print("\n>>> 会后归档模块测试")

    mid = created_ids.get("meeting_id")
    if not mid:
        print("  跳过(无会议ID)")
        return

    # 审议摘录 - 手写标记
    resp = api("GET", f"/archive/{mid}/annotations/handwritten")
    record("TC-ARCHIVE-01", "获取手写标记", "GET", f"/archive/{mid}/annotations/handwritten", resp, 200)

    # 审议摘录 - 审议备注
    resp = api("GET", f"/archive/{mid}/annotations/notes")
    record("TC-ARCHIVE-02", "获取审议备注", "GET", f"/archive/{mid}/annotations/notes", resp, 200)

    # 导出批注
    resp = api("GET", f"/archive/{mid}/annotations/export")
    record("TC-ARCHIVE-03", "导出批注", "GET", f"/archive/{mid}/annotations/export", resp, 200)

    # 签到归档
    resp = api("GET", f"/archive/{mid}/signin")
    record("TC-ARCHIVE-04", "签到归档", "GET", f"/archive/{mid}/signin", resp, 200)

    # 签到板归档
    resp = api("GET", f"/archive/{mid}/signin-board")
    record("TC-ARCHIVE-05", "签到板归档", "GET", f"/archive/{mid}/signin-board", resp, 200)

    # 表决归档(各类型)
    vote_types = ["逐项表决", "批量表决", "部门分组测评", "评审评分", "差额评选"]
    for vt in vote_types:
        resp = api("GET", f"/archive/{mid}/vote/{vt}")
        record(f"TC-ARCHIVE-06-{vt}", f"表决归档-{vt}", "GET", f"/archive/{mid}/vote/{vt}", resp, 200)

    # 导出表决
    resp = api("GET", f"/archive/{mid}/vote/export")
    record("TC-ARCHIVE-07", "导出表决归档", "GET", f"/archive/{mid}/vote/export", resp, 200)

    # 打包下载
    resp = api("GET", f"/archive/{mid}/package-download")
    record("TC-ARCHIVE-08", "打包下载全部归档", "GET", f"/archive/{mid}/package-download", resp, 200)

    # 历史材料
    resp = api("GET", "/archive/history-materials")
    record("TC-ARCHIVE-09", "历史材料查询", "GET", "/archive/history-materials", resp, 200)

def test_library():
    """文库管理模块测试"""
    print("\n>>> 文库管理模块测试")

    # 创建文件夹
    folder_data = {"name": f"测试文库文件夹_{int(time.time())}", "year": "2026"}
    resp = api("POST", "/library/folders", data=folder_data)
    body = record("TC-LIB-01", "创建文库文件夹", "POST", "/library/folders", resp, 200)
    if body.get("code") in [0, 200] and body.get("data"):
        created_ids["folder_id"] = body["data"].get("id")

    # 获取文件夹列表
    resp = api("GET", "/library/folders")
    record("TC-LIB-02", "获取文件夹列表", "GET", "/library/folders", resp, 200)

    fid_folder = created_ids.get("folder_id")
    if fid_folder:
        # 编辑文件夹
        resp = api("PUT", f"/library/folders/{fid_folder}", data={"name": "更新后文件夹名"})
        record("TC-LIB-03", "编辑文件夹", "PUT", f"/library/folders/{fid_folder}", resp, 200)

        # 上传文库文件
        test_png = f"{TEST_RESOURCES}/test_image_01.png"
        if os.path.exists(test_png):
            with open(test_png, "rb") as f:
                resp = api("POST", "/library/files", files={"file": ("library_doc.png", f, "image/png")}, data={"folder_id": str(fid_folder)})
            body = record("TC-LIB-04", "上传文库文件", "POST", "/library/files", resp, 200)
            if body.get("code") in [0, 200] and body.get("data"):
                created_ids["library_file_id"] = body["data"].get("id")

    # 获取文库文件列表
    resp = api("GET", "/library/files")
    record("TC-LIB-05", "获取文库文件列表", "GET", "/library/files", resp, 200)

    # 按条件筛选
    resp = api("GET", "/library/files", params={"folder_id": fid_folder} if fid_folder else None)
    record("TC-LIB-06", "按文件夹筛选文件", "GET", f"/library/files?folder_id={fid_folder}", resp, 200)

    lfid = created_ids.get("library_file_id")
    pid = created_ids.get("person_id")
    mid = created_ids.get("meeting_id")
    if lfid and pid:
        resp = api("POST", f"/library/files/{lfid}/distribute", data={"person_ids": str(pid), "meeting_id": str(mid)})
        record("TC-LIB-07", "分发文库文件", "POST", f"/library/files/{lfid}/distribute", resp, 200)

        resp = api("GET", f"/library/files/{lfid}/annotations")
        record("TC-LIB-08", "获取文库文件批注", "GET", f"/library/files/{lfid}/annotations", resp, 200)

        resp = api("GET", f"/library/files/{lfid}/annotations/export")
        record("TC-LIB-09", "导出文库文件批注", "GET", f"/library/files/{lfid}/annotations/export", resp, 200)

def test_approval():
    """签批管理模块测试"""
    print("\n>>> 签批管理模块测试")

    pid = created_ids.get("person_id")
    if not pid:
        print("  跳过(无人员ID)")
        return

    # 获取人员信息来构造签批
    resp = api("GET", "/persons")
    person_ids = []
    if resp.status_code == 200:
        data = resp.json().get("data", [])
        for p in data[:2]:
            person_ids.append(p["id"])

    if not person_ids:
        print("  跳过(无可用人员)")
        return

    # 上传签批文件
    test_png = f"{TEST_RESOURCES}/test_image_01.png"
    if os.path.exists(test_png):
        with open(test_png, "rb") as f:
            resp = api("POST", "/approval/upload", files={"file": ("approval_doc.png", f, "image/png")}, data={"name": "测试签批文档", "receiver_ids": ",".join(map(str, person_ids))})
        body = record("TC-APPROVAL-01", "上传签批文档", "POST", "/approval/upload", resp, 200)
        if body.get("code") in [0, 200] and body.get("data"):
            created_ids["approval_id"] = body["data"].get("id")

    # 我收到的签批
    resp = api("GET", "/approval/received")
    record("TC-APPROVAL-02", "获取收到的签批", "GET", "/approval/received", resp, 200)

    # 我发出的签批
    resp = api("GET", "/approval/sent")
    record("TC-APPROVAL-03", "获取发出的签批", "GET", "/approval/sent", resp, 200)

    apid = created_ids.get("approval_id")
    if apid:
        # 签批详情
        resp = api("GET", f"/approval/{apid}")
        record("TC-APPROVAL-04", "获取签批详情", "GET", f"/approval/{apid}", resp, 200)

        # 添加批注
        resp = api("PUT", f"/approval/{apid}/annotate", data={"annotations": json.dumps([{"type": "text", "content": "同意"}]), "notes": "测试备注"})
        record("TC-APPROVAL-05", "签批批注", "PUT", f"/approval/{apid}/annotate", resp, 200)

        # 转发
        if person_ids:
            resp = api("POST", f"/approval/{apid}/forward", data={"to_person_ids": ",".join(map(str, person_ids[:1]))})
            record("TC-APPROVAL-06", "转发签批", "POST", f"/approval/{apid}/forward", resp, 200)

        # 转发记录
        resp = api("GET", f"/approval/{apid}/forwards")
        record("TC-APPROVAL-07", "获取转发记录", "GET", f"/approval/{apid}/forwards", resp, 200)

        # 导出签批
        resp = api("GET", f"/approval/{apid}/export")
        record("TC-APPROVAL-08", "导出签批", "GET", f"/approval/{apid}/export", resp, 200)

def test_tools():
    """工具管理模块测试"""
    print("\n>>> 工具管理模块测试")

    # 应用工具
    app_data = {"name": "测试应用", "icon": "", "package_name": "com.test.app", "download_url": "https://example.com/app.apk"}
    resp = api("POST", "/apps", data=app_data)
    body = record("TC-TOOLS-01", "添加应用工具", "POST", "/apps", resp, 200)
    if body.get("code") in [0, 200]:
        created_ids["app_tool_id"] = body.get("data", {}).get("id") if isinstance(body.get("data"), dict) else None

    resp = api("GET", "/apps")
    record("TC-TOOLS-02", "获取应用列表", "GET", "/apps", resp, 200)

    atid = created_ids.get("app_tool_id")
    if atid:
        resp = api("PUT", f"/apps/{atid}", data={"name": "更新后应用"})
        record("TC-TOOLS-03", "编辑应用工具", "PUT", f"/apps/{atid}", resp, 200)

    # 协作白板
    test_png = f"{TEST_RESOURCES}/test_image_02.png"
    if os.path.exists(test_png):
        with open(test_png, "rb") as f:
            resp = api("POST", "/whiteboards", files={"file": ("whiteboard.png", f, "image/png")}, data={"title": "测试白板", "year": "2026"})
        body = record("TC-TOOLS-04", "上传协作白板", "POST", "/whiteboards", resp, 200)
        if body.get("code") in [0, 200] and body.get("data"):
            created_ids["whiteboard_id"] = body["data"].get("id")

    resp = api("GET", "/whiteboards")
    record("TC-TOOLS-05", "获取白板列表", "GET", "/whiteboards", resp, 200)

    wbid = created_ids.get("whiteboard_id")
    if wbid and created_ids.get("person_id"):
        resp = api("POST", f"/whiteboards/{wbid}/invite", json=[created_ids["person_id"]])
        record("TC-TOOLS-06", "邀请协作", "POST", f"/whiteboards/{wbid}/invite", resp, 200)

def test_accounts():
    """账号管理模块测试"""
    print("\n>>> 账号管理模块测试")

    # 人员账号
    person_data = {
        "account": f"auto_test_{int(time.time())}",
        "name": "自动测试用户",
        "gender": "男",
        "phone": "13800138000",
        "group": "常委会委员",
        "position": "测试职位",
        "unit": "测试单位"
    }
    resp = api("POST", "/persons", json=person_data)
    body = record("TC-ACCOUNT-01", "添加人员账号", "POST", "/persons", resp, 200)
    if body.get("code") in [0, 200] and body.get("data"):
        created_ids["person_account_id"] = body["data"]["id"] if isinstance(body.get("data"), dict) else None

    # 获取人员列表
    resp = api("GET", "/persons")
    record("TC-ACCOUNT-02", "获取人员账号列表", "GET", "/persons", resp, 200)

    # 搜索
    resp = api("GET", "/persons", params={"search": "自动"})
    record("TC-ACCOUNT-03", "搜索人员账号", "GET", "/persons?search=自动", resp, 200)

    # 分组管理
    resp = api("GET", "/groups")
    record("TC-ACCOUNT-04", "获取分组列表", "GET", "/groups", resp, 200)

    resp = api("POST", "/groups", json=f"新分组_{int(time.time())}")
    gbody = record("TC-ACCOUNT-05", "添加分组", "POST", "/groups", resp, 200)
    if gbody.get("code") in [0, 200] and gbody.get("data"):
        created_ids["group_id"] = gbody["data"].get("id")

    paid = created_ids.get("person_account_id")
    if paid:
        resp = api("PUT", f"/persons/{paid}", json={"position": "更新后职位"})
        record("TC-ACCOUNT-06", "编辑人员账号", "PUT", f"/persons/{paid}", resp, 200)

        resp = api("PUT", f"/persons/{paid}/unlock")
        record("TC-ACCOUNT-07", "解锁账号", "PUT", f"/persons/{paid}/unlock", resp, 200)

        resp = api("POST", f"/persons/generate-qrcode/{paid}")
        record("TC-ACCOUNT-08", "生成登录二维码", "POST", f"/persons/generate-qrcode/{paid}", resp, 200)

    # 批量重置密码
    if paid:
        resp = api("POST", "/persons/batch-reset-password", json={"ids": [paid]})
        record("TC-ACCOUNT-09", "批量重置密码", "POST", "/persons/batch-reset-password", resp, 200)

    # 下载模板
    resp = api("GET", "/persons/template")
    record("TC-ACCOUNT-10", "下载导入模板", "GET", "/persons/template", resp, 200)

    # 管理员账号
    resp = api("GET", "/admins")
    record("TC-ACCOUNT-11", "获取管理员列表", "GET", "/admins", resp, 200)

    # 添加管理员
    admin_data = {"account": f"test_admin_{int(time.time())}", "name": "测试管理员", "password": "123456"}
    resp = api("POST", "/admins", json=admin_data)
    abody = record("TC-ACCOUNT-12", "添加管理员", "POST", "/admins", resp, 200)
    if abody.get("code") in [0, 200] and abody.get("data"):
        created_ids["new_admin_id"] = abody["data"].get("id")

def test_config():
    """参数配置模块测试"""
    print("\n>>> 参数配置模块测试")

    # 获取所有配置
    resp = api("GET", "/config")
    record("TC-CONFIG-01", "获取所有配置", "GET", "/config", resp, 200)

    # 获取单个配置
    resp = api("GET", "/config/site_url")
    record("TC-CONFIG-02", "获取单个配置", "GET", "/config/site_url", resp, 200)

    # 更新配置
    resp = api("PUT", "/config", json={"configs": {"site_url": "http://meeting.local/h5", "watermark_text": "自动化测试水印"}})
    record("TC-CONFIG-03", "批量更新配置", "PUT", "/config", resp, 200)

def test_app_mobile():
    """APP端/移动端接口测试"""
    print("\n>>> APP端接口测试")

    mid = created_ids.get("meeting_id")
    if not mid:
        print("  跳过(无会议ID)")
        return

    # APP首页
    resp = api("GET", "/mobile/home")
    record("TC-APP-01", "APP首页数据", "GET", "/mobile/home", resp, 200)

    # APP会议列表
    resp = api("GET", "/mobile/meetings")
    record("TC-APP-02", "APP会议列表", "GET", "/mobile/meetings", resp, 200)

    # APP签到
    resp = api("POST", "/mobile/signin", json={"meeting_id": mid})
    record("TC-APP-03", "APP签到", "POST", "/mobile/signin", resp, 200)

    aid = created_ids.get("agenda_id")
    if aid:
        resp = api("GET", f"/mobile/agendas/{aid}/files")
        record("TC-APP-04", "APP议程文件", "GET", f"/mobile/agendas/{aid}/files", resp, 200)

    # 文库
    resp = api("GET", "/mobile/library/folders")
    record("TC-APP-05", "APP文库文件夹", "GET", "/mobile/library/folders", resp, 200)

    fid_folder = created_ids.get("folder_id")
    if fid_folder:
        resp = api("GET", f"/mobile/library/folders/{fid_folder}/files")
        record("TC-APP-06", "APP文库文件", "GET", f"/mobile/library/folders/{fid_folder}/files", resp, 200)

    # 收藏夹
    resp = api("GET", "/mobile/favorites")
    record("TC-APP-07", "APP收藏夹", "GET", "/mobile/favorites", resp, 200)

    lfid = created_ids.get("library_file_id")
    if lfid:
        resp = api("POST", f"/mobile/favorites/{lfid}")
        record("TC-APP-08", "APP添加收藏", "POST", f"/mobile/favorites/{lfid}", resp, 200)

        resp = api("DELETE", f"/mobile/favorites/{lfid}")
        record("TC-APP-09", "APP取消收藏", "DELETE", f"/mobile/favorites/{lfid}", resp, 200)

        # 文件详情
        resp = api("GET", f"/mobile/files/{lfid}")
        record("TC-APP-10", "APP文件详情", "GET", f"/mobile/files/{lfid}", resp, 200)

        # 添加批注
        resp = api("POST", f"/mobile/files/{lfid}/annotations", json={"type": "手写标记", "content": "测试批注", "page": 1})
        record("TC-APP-11", "APP添加文件批注", "POST", f"/mobile/files/{lfid}/annotations", resp, 200)

        # 获取批注
        resp = api("GET", f"/mobile/files/{lfid}/annotations")
        record("TC-APP-12", "APP获取文件批注", "GET", f"/mobile/files/{lfid}/annotations", resp, 200)

    # 个人资料
    resp = api("GET", "/mobile/profile")
    record("TC-APP-13", "APP个人资料", "GET", "/mobile/profile", resp, 200)

    resp = api("PUT", "/mobile/profile", json={"name": "更新后姓名", "phone": "13900001111"})
    record("TC-APP-14", "APP更新个人资料", "PUT", "/mobile/profile", resp, 200)

    # 通讯录
    resp = api("GET", "/mobile/contacts")
    record("TC-APP-15", "APP通讯录", "GET", "/mobile/contacts", resp, 200)

def test_service():
    """服务人员端接口测试"""
    print("\n>>> 服务人员端接口测试")

    mid = created_ids.get("meeting_id")

    # 创建服务请求
    resp = api("POST", "/service/requests", json={"type": "茶水", "content": "需要加茶水", "meeting_id": mid})
    body = record("TC-SERVICE-01", "创建服务请求", "POST", "/service/requests", resp, 200)
    if body.get("code") in [0, 200] and body.get("data"):
        created_ids["service_req_id"] = body["data"].get("id")

    # 获取服务请求列表
    resp = api("GET", "/service/requests")
    record("TC-SERVICE-02", "获取服务请求列表", "GET", "/service/requests", resp, 200)

    srid = created_ids.get("service_req_id")
    if srid:
        resp = api("PUT", f"/service/requests/{srid}/status", json={"status": "已处理"})
        record("TC-SERVICE-03", "更新服务请求状态", "PUT", f"/service/requests/{srid}/status", resp, 200)

    # 纸条消息
    resp = api("POST", "/service/notes", json={"content": "主席，有紧急文件需要您签阅", "meeting_id": mid})
    body2 = record("TC-SERVICE-04", "发送纸条消息", "POST", "/service/notes", resp, 200)

    resp = api("GET", "/service/notes", params={"meeting_id": mid})
    record("TC-SERVICE-05", "获取纸条消息", "GET", "/service/notes", resp, 200)

def test_host():
    """主持平板接口测试"""
    print("\n>>> 主持平板接口测试")

    mid = created_ids.get("meeting_id")
    if not mid:
        print("  跳过(无会议ID)")
        return

    # 主持平板会议列表
    resp = api("GET", "/host/meetings")
    record("TC-HOST-01", "主持平板会议列表", "GET", "/host/meetings", resp, 200)

    # 会议信息
    resp = api("GET", f"/host/meetings/{mid}/info")
    record("TC-HOST-02", "主持平板会议信息", "GET", f"/host/meetings/{mid}/info", resp, 200)

    # 签到统计
    resp = api("GET", "/host/signin-stats")
    record("TC-HOST-03", "主持平板签到统计", "GET", "/host/signin-stats", resp, 200)

    # 议程控制
    aid = created_ids.get("agenda_id")
    if aid:
        resp = api("PUT", f"/host/agendas/{aid}/control", json={"action": "start"})
        record("TC-HOST-04", "主持平板-开始议程", "PUT", f"/host/agendas/{aid}/control", resp, 200)

        resp = api("PUT", f"/host/agendas/{aid}/control", json={"action": "end"})
        record("TC-HOST-05", "主持平板-结束议程", "PUT", f"/host/agendas/{aid}/control", resp, 200)

        resp = api("GET", f"/host/vote-results/{aid}")
        record("TC-HOST-06", "主持平板-投票结果", "GET", f"/host/vote-results/{aid}", resp, 200)

    # 投影模式
    resp = api("PUT", "/host/projection-mode", json={"mode": "agenda"})
    record("TC-HOST-07", "设置投影模式", "PUT", "/host/projection-mode", resp, 200)

def test_projector():
    """投影大屏接口测试"""
    print("\n>>> 投影大屏接口测试")

    mid = created_ids.get("meeting_id")
    if not mid:
        print("  跳过(无会议ID)")
        return

    # 会议列表
    resp = api("GET", "/projector/meetings")
    record("TC-PROJ-01", "投影大屏会议列表", "GET", "/projector/meetings", resp, 200)

    # 展示内容
    resp = api("GET", f"/projector/meetings/{mid}/display")
    record("TC-PROJ-02", "投影大屏展示内容", "GET", f"/projector/meetings/{mid}/display", resp, 200)

    # 签到统计
    resp = api("GET", f"/projector/meetings/{mid}/signin-stats")
    record("TC-PROJ-03", "投影大屏签到统计", "GET", f"/projector/meetings/{mid}/signin-stats", resp, 200)

    aid = created_ids.get("agenda_id")
    if aid:
        resp = api("GET", f"/projector/vote-results/{aid}")
        record("TC-PROJ-04", "投影大屏投票结果", "GET", f"/projector/vote-results/{aid}", resp, 200)

def test_waiting():
    """候会大屏接口测试"""
    print("\n>>> 候会大屏接口测试")

    # 会议列表
    resp = api("GET", "/waiting/meetings")
    record("TC-WAIT-01", "候会大屏会议列表", "GET", "/waiting/meetings", resp, 200)

    # 配置
    resp = api("GET", "/waiting/config")
    record("TC-WAIT-02", "候会大屏配置", "GET", "/waiting/config", resp, 200)

def test_health():
    """健康检查测试"""
    print("\n>>> 健康检查测试")

    resp = api("GET", "/health")
    body = record("TC-HEALTH-01", "健康检查", "GET", "/health", resp, 200, check_body={"status": "ok"})

    resp = api("GET", "/")
    record("TC-HEALTH-02", "根路径", "GET", "/", resp, 200)

def cleanup():
    """清理测试数据"""
    print("\n>>> 清理测试数据")

    # 删除顺序：先删关联，再删核心

    # 删除协作白板
    wbid = created_ids.get("whiteboard_id")
    if wbid:
        api("DELETE", f"/whiteboards/{wbid}")

    # 删除应用工具
    atid = created_ids.get("app_tool_id")
    if atid:
        api("DELETE", f"/apps/{atid}")

    # 删除签批
    apid = created_ids.get("approval_id")
    if apid:
        api("DELETE", f"/approval/{apid}")

    # 删除终端
    tid = created_ids.get("terminal_id")
    if tid:
        api("DELETE", f"/terminals/{tid}")

    # 删除日程
    sid = created_ids.get("schedule_id")
    if sid:
        api("DELETE", f"/schedules/{sid}")

    # 删除议程
    aid = created_ids.get("agenda_id")
    if aid:
        api("DELETE", f"/agendas/{aid}")

    # 删除人员账号
    paid = created_ids.get("person_account_id")
    if paid:
        api("DELETE", f"/persons/{paid}")

    # 删除新管理员
    naid = created_ids.get("new_admin_id")
    if naid:
        api("DELETE", f"/admins/{naid}")

    # 删除会议
    mid = created_ids.get("meeting_id")
    if mid:
        api("DELETE", f"/meetings/{mid}")

    cmid = created_ids.get("copied_meeting_id")
    if cmid and cmid != mid:
        api("DELETE", f"/meetings/{cmid}")

    # 删除文库文件夹
    fid_folder = created_ids.get("folder_id")
    if fid_folder:
        api("DELETE", f"/library/folders/{fid_folder}")

    # 删除分组
    gid = created_ids.get("group_id")
    if gid:
        api("DELETE", f"/groups/{gid}")

    print("  清理完成")

# ============================================================
# 生成报告
# ============================================================

def generate_report():
    """生成HTML和Markdown报告"""
    total = SUCCESS_COUNT + FAIL_COUNT
    pass_rate = SUCCESS_COUNT / total * 100 if total > 0 else 0
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    # Markdown报告
    md_lines = [
        f"# 接口自动化测试报告 — 无纸化会议系统",
        f"",
        f"## 测试概要",
        f"",
        f"| 项目 | 内容 |",
        f"|------|------|",
        f"| 测试时间 | {now} |",
        f"| 后端地址 | {BASE_URL}{PREFIX} |",
        f"| 认证方式 | JWT Bearer Token |",
        f"| 测试用例总数 | {total} |",
        f"| 通过数量 | {SUCCESS_COUNT} |",
        f"| 失败数量 | {FAIL_COUNT} |",
        f"| 通过率 | {pass_rate:.1f}% |",
        f"",
        f"## 测试结果详情",
        f"",
        f"| 编号 | 用例名称 | 方法 | 接口路径 | 期望状态码 | 实际状态码 | 结果 | 备注 |",
        f"|------|----------|------|----------|------------|------------|------|------|",
    ]

    for r in test_results:
        result_icon = "✅" if r["result"] == "PASS" else "❌"
        details = r["details"][:100] if r["details"] else "-"
        md_lines.append(f"| {r['case_id']} | {r['name']} | {r['method']} | `{r['path']}` | {r['expected_code']} | {r['actual_code']} | {result_icon} | {details} |")

    # 按模块统计
    md_lines.append("")
    md_lines.append("## 模块统计")
    md_lines.append("")
    md_lines.append("| 模块 | 用例数 | 通过 | 失败 | 通过率 |")
    md_lines.append("|------|--------|------|------|--------|")

    modules = {
        "认证模块": ["TC-AUTH"],
        "会议管理": ["TC-MEETING"],
        "人员管理": ["TC-PERSON"],
        "材料管理": ["TC-MATERIAL"],
        "进程控制": ["TC-PROCESS"],
        "通信监控": ["TC-COMM"],
        "终端管控": ["TC-TERMINAL"],
        "会后归档": ["TC-ARCHIVE"],
        "文库管理": ["TC-LIB"],
        "签批管理": ["TC-APPROVAL"],
        "工具管理": ["TC-TOOLS"],
        "账号管理": ["TC-ACCOUNT"],
        "参数配置": ["TC-CONFIG"],
        "APP端接口": ["TC-APP-"],
        "服务人员端": ["TC-SERVICE"],
        "主持平板": ["TC-HOST"],
        "投影大屏": ["TC-PROJ"],
        "候会大屏": ["TC-WAIT"],
        "健康检查": ["TC-HEALTH"],
    }

    for mod_name, prefixes in modules.items():
        mod_results = [r for r in test_results if any(r["case_id"].startswith(p) for p in prefixes)]
        mod_pass = sum(1 for r in mod_results if r["result"] == "PASS")
        mod_fail = len(mod_results) - mod_pass
        mod_rate = mod_pass / len(mod_results) * 100 if mod_results else 0
        md_lines.append(f"| {mod_name} | {len(mod_results)} | {mod_pass} | {mod_fail} | {mod_rate:.0f}% |")

    # 失败用例
    failed = [r for r in test_results if r["result"] == "FAIL"]
    if failed:
        md_lines.append("")
        md_lines.append("## 失败用例详情")
        md_lines.append("")
        for r in failed:
            md_lines.append(f"### {r['case_id']}: {r['name']}")
            md_lines.append(f"- **路径**: `{r['method']} {r['path']}`")
            md_lines.append(f"- **期望状态码**: {r['expected_code']}, **实际**: {r['actual_code']}")
            md_lines.append(f"- **失败原因**: {r['details']}")
            md_lines.append(f"- **响应内容**: `{r['response_snippet']}`")
            md_lines.append("")

    md_lines.append("---")
    md_lines.append(f"*报告生成时间: {now}*")

    report_path = "/data/share/project/tests/api-test-report.md"
    with open(report_path, "w", encoding="utf-8") as f:
        f.write("\n".join(md_lines))

    print(f"\n报告已生成: {report_path}")
    return report_path

# ============================================================
# 主流程
# ============================================================

def main():
    print("=" * 60)
    print("  无纸化会议系统 — 接口自动化测试")
    print(f"  后端: {BASE_URL}{PREFIX}")
    print(f"  时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 60)

    # 按顺序执行各模块测试
    test_health()
    test_auth()
    test_meetings()
    test_persons()
    test_materials()
    test_process()
    test_communication()
    test_terminals()
    test_archive()
    test_library()
    test_approval()
    test_tools()
    test_accounts()
    test_config()
    test_app_mobile()
    test_service()
    test_host()
    test_projector()
    test_waiting()

    # 清理
    cleanup()

    # 总结
    summarize()

    # 生成报告
    report_path = generate_report()
    return report_path

if __name__ == "__main__":
    main()
