"""
数据库初始化脚本 - 无纸化会议系统
"""
import pymysql
import os
import sys

DB_CONFIG = {
    "host": "127.0.0.1",
    "port": 3306,
    "user": "root",
    "password": "pwd2026",
    "charset": "utf8mb4",
}

DB_NAME = "paperless_meeting"

def get_connection(with_db=True):
    config = DB_CONFIG.copy()
    if with_db:
        config["database"] = DB_NAME
    return pymysql.connect(**config)

def init_database():
    """创建数据库和所有表结构"""
    # 创建数据库
    conn = get_connection(with_db=False)
    cursor = conn.cursor()
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS {DB_NAME} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
    cursor.close()
    conn.close()
    print(f"数据库 {DB_NAME} 创建成功")

    conn = get_connection()
    cursor = conn.cursor()

    # ========================
    # 管理员账号表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS admin_accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        account VARCHAR(64) NOT NULL UNIQUE,
        password VARCHAR(256) NOT NULL,
        name VARCHAR(64) NOT NULL,
        role VARCHAR(32) DEFAULT 'admin',
        status VARCHAR(16) DEFAULT '正常',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_account (account)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 人员账号表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS person_accounts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        account VARCHAR(64) NOT NULL UNIQUE,
        password VARCHAR(256) NOT NULL DEFAULT '123456',
        name VARCHAR(64) NOT NULL,
        gender VARCHAR(8) DEFAULT '男',
        phone VARCHAR(32) DEFAULT '',
        `group` VARCHAR(64) DEFAULT '',
        position VARCHAR(64) DEFAULT '',
        unit VARCHAR(128) DEFAULT '',
        remark TEXT,
        photo VARCHAR(512) DEFAULT '',
        status VARCHAR(16) DEFAULT '正常',
        visible_in_contacts TINYINT(1) DEFAULT 1,
        last_active DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_account (account),
        INDEX idx_group (`group`),
        INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 会议表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS meetings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(256) NOT NULL,
        date VARCHAR(32) NOT NULL,
        time VARCHAR(64) DEFAULT '',
        location VARCHAR(256) DEFAULT '',
        room VARCHAR(128) DEFAULT '',
        type VARCHAR(32) NOT NULL DEFAULT '其他',
        status VARCHAR(16) DEFAULT '未开始',
        emblem VARCHAR(512) DEFAULT '',
        desk_card VARCHAR(512) DEFAULT '',
        sign_in_enabled TINYINT(1) DEFAULT 0,
        file_export_enabled TINYINT(1) DEFAULT 0,
        preview_image VARCHAR(512) DEFAULT '',
        schedule TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_type (type),
        INDEX idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 会议人员关联表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS meeting_persons (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        person_id INT DEFAULT NULL,
        account VARCHAR(64) NOT NULL,
        name VARCHAR(64) NOT NULL,
        role VARCHAR(32) NOT NULL DEFAULT '出席人员',
        `group` VARCHAR(64) DEFAULT '',
        status VARCHAR(16) DEFAULT '出席',
        desk_card VARCHAR(64) DEFAULT '',
        position VARCHAR(64) DEFAULT '',
        unit VARCHAR(128) DEFAULT '',
        can_initiate_sync TINYINT(1) DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_meeting (meeting_id),
        INDEX idx_account (account),
        INDEX idx_role (role),
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 文件夹表（文库）
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS folders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(256) NOT NULL,
        parent_id INT DEFAULT NULL,
        `year` VARCHAR(8) DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_parent (parent_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 文件表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS files (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(256) NOT NULL,
        original_name VARCHAR(256) NOT NULL,
        size BIGINT DEFAULT 0,
        type VARCHAR(32) DEFAULT '',
        file_path VARCHAR(512) NOT NULL,
        folder_id INT DEFAULT NULL,
        meeting_id INT DEFAULT NULL,
        category VARCHAR(64) DEFAULT '',
        uploader VARCHAR(64) DEFAULT '',
        upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        file_type VARCHAR(16) DEFAULT '会议材料',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_folder (folder_id),
        INDEX idx_meeting (meeting_id),
        INDEX idx_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 议程表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS agenda_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        type VARCHAR(32) NOT NULL,
        title VARCHAR(256) NOT NULL,
        `order` INT DEFAULT 0,
        status VARCHAR(16) DEFAULT '未开始',
        config JSON,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_meeting (meeting_id),
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 议程文件关联表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS agenda_files (
        id INT AUTO_INCREMENT PRIMARY KEY,
        agenda_id INT NOT NULL,
        file_id INT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_agenda (agenda_id),
        INDEX idx_file (file_id),
        FOREIGN KEY (agenda_id) REFERENCES agenda_items(id) ON DELETE CASCADE,
        FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 文件分发记录表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS file_distributions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        file_id INT NOT NULL,
        person_id INT NOT NULL,
        meeting_id INT NOT NULL,
        read_status VARCHAR(16) DEFAULT '未读',
        read_time DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_file (file_id),
        INDEX idx_person (person_id),
        INDEX idx_meeting (meeting_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 签到记录表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS sign_records (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        person_id INT NOT NULL,
        name VARCHAR(64) NOT NULL,
        role VARCHAR(32) NOT NULL,
        sign_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        method VARCHAR(16) DEFAULT '按键签到',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_meeting (meeting_id),
        INDEX idx_person (person_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 表决结果表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS vote_results (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        agenda_id INT NOT NULL,
        title VARCHAR(256) NOT NULL,
        type VARCHAR(32) NOT NULL,
        should_count INT DEFAULT 0,
        actual_count INT DEFAULT 0,
        agree_count INT DEFAULT 0,
        disagree_count INT DEFAULT 0,
        abstain_count INT DEFAULT 0,
        details JSON,
        status VARCHAR(16) DEFAULT '未开始',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_meeting (meeting_id),
        INDEX idx_agenda (agenda_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 签批文档表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS approval_docs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(256) NOT NULL,
        file_path VARCHAR(512) NOT NULL,
        original_name VARCHAR(256) NOT NULL,
        size BIGINT DEFAULT 0,
        sender_id INT NOT NULL,
        sender_name VARCHAR(64) NOT NULL,
        receiver_ids TEXT,
        status VARCHAR(16) DEFAULT '待签批',
        annotations JSON,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_sender (sender_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 签批转发记录表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS approval_forwards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        approval_id INT NOT NULL,
        from_person_id INT NOT NULL,
        from_name VARCHAR(64) NOT NULL,
        to_person_ids TEXT NOT NULL,
        to_names TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_approval (approval_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 服务请求表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS service_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        type VARCHAR(32) NOT NULL DEFAULT '自定义',
        content TEXT,
        requester_id INT NOT NULL,
        requester_name VARCHAR(64) NOT NULL,
        meeting_id INT,
        status VARCHAR(16) DEFAULT '待处理',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status (status),
        INDEX idx_meeting (meeting_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 通信日志表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS communication_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        time DATETIME DEFAULT CURRENT_TIMESTAMP,
        category VARCHAR(32) NOT NULL,
        description TEXT,
        meeting_id INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_meeting (meeting_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 终端设备表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS terminal_devices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(64) NOT NULL,
        account VARCHAR(64) NOT NULL,
        status VARCHAR(16) DEFAULT '离线',
        online_status VARCHAR(16) DEFAULT '离线',
        battery INT DEFAULT 100,
        wifi_name VARCHAR(64) DEFAULT '',
        signal_strength INT DEFAULT 0,
        app_version VARCHAR(32) DEFAULT '',
        last_active DATETIME,
        meeting_id INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_account (account),
        INDEX idx_meeting (meeting_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 应用工具表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS app_tools (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(128) NOT NULL,
        icon VARCHAR(512) DEFAULT '',
        package_name VARCHAR(256) DEFAULT '',
        download_url VARCHAR(512) DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 协作白板表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS whiteboards (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(256) NOT NULL,
        file_path VARCHAR(512) NOT NULL,
        original_name VARCHAR(256) NOT NULL,
        size BIGINT DEFAULT 0,
        icon VARCHAR(512) DEFAULT '',
        year VARCHAR(8) DEFAULT '',
        collaborators TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 批注/手写标记表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS file_annotations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        file_id INT NOT NULL,
        person_id INT NOT NULL,
        person_name VARCHAR(64) NOT NULL,
        type VARCHAR(16) DEFAULT '手写标记',
        content TEXT,
        page INT DEFAULT 1,
        position_data JSON,
        meeting_id INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_file (file_id),
        INDEX idx_person (person_id),
        INDEX idx_meeting (meeting_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 会议日程表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS meeting_schedules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        meeting_id INT NOT NULL,
        title VARCHAR(256) NOT NULL,
        time_range VARCHAR(128) DEFAULT '',
        content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_meeting (meeting_id),
        FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 参数配置表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS system_configs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        config_key VARCHAR(128) NOT NULL UNIQUE,
        config_value TEXT,
        config_type VARCHAR(32) DEFAULT 'string',
        description VARCHAR(256) DEFAULT '',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 纸条消息表（服务人员端 -> 主持平板）
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS note_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sender_id INT NOT NULL,
        sender_name VARCHAR(64) NOT NULL,
        content TEXT,
        meeting_id INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_meeting (meeting_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 分组表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS person_groups (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    # ========================
    # 收藏夹表
    # ========================
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS favorites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        person_id INT NOT NULL,
        file_id INT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_person (person_id),
        UNIQUE KEY uk_person_file (person_id, file_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    """)

    conn.commit()
    cursor.close()
    conn.close()
    print("所有数据表创建成功")


def init_default_data():
    """初始化默认数据"""
    conn = get_connection()
    cursor = conn.cursor()

    # 检查是否已有管理员账号
    cursor.execute("SELECT id FROM admin_accounts WHERE account = 'manager'")
    if not cursor.fetchone():
        import bcrypt
        hashed = bcrypt.hashpw("123456".encode(), bcrypt.gensalt()).decode()
        cursor.execute(
            "INSERT INTO admin_accounts (account, password, name, role) VALUES (%s, %s, %s, %s)",
            ("manager", hashed, "系统管理员", "admin")
        )
        print("默认管理员账号创建成功: manager / 123456")

    # 检查是否已有默认分组
    cursor.execute("SELECT id FROM person_groups")
    if not cursor.fetchone():
        groups = ["常委会委员", "办公室人员", "列席代表", "工作人员"]
        for g in groups:
            cursor.execute("INSERT INTO person_groups (name) VALUES (%s)", (g,))
        print("默认分组创建成功")

    # 初始化默认系统配置
    default_configs = [
        ("site_url", "", "string", "H5页面地址"),
        ("app_home_style", "default", "string", "APP首页显示样式"),
        ("watermark_enabled", "true", "string", "是否启用水印"),
        ("watermark_text", "机密文件", "string", "水印文字"),
        ("countdown_enabled", "false", "string", "是否启用倒计时"),
        ("font_size", "medium", "string", "平板字体大小"),
        ("reading_mode", "scroll", "string", "阅读模式"),
        ("host_display_content", "all", "string", "主持平板显示内容"),
    ]
    for key, value, config_type, desc in default_configs:
        cursor.execute("""
            INSERT IGNORE INTO system_configs (config_key, config_value, config_type, description)
            VALUES (%s, %s, %s, %s)
        """, (key, value, config_type, desc))

    conn.commit()
    cursor.close()
    conn.close()
    print("默认数据初始化完成")


if __name__ == "__main__":
    init_database()
    init_default_data()
    print("数据库初始化全部完成!")
