# 📋 Paperless Meeting System

> A comprehensive digital meeting platform designed for government agencies, enterprises, and organizations to achieve paperless, efficient, and secure meeting management across the entire meeting lifecycle.

---

## 📖 Overview

The Paperless Meeting System is a full-stack digital meeting solution that transforms traditional paper-based meetings into a fully digital experience. It covers the entire meeting lifecycle—**before**, **during**, and **after** the meeting—enabling meeting organizers to prepare, manage, and archive meetings with ease, while providing attendees with a seamless mobile experience for reviewing documents, annotating, voting, and participating in discussions.

**Purpose**: This project demonstrates enterprise-level software engineering practices, including multi-role permission management, real-time collaboration, secure document handling, and complex business workflow orchestration.

---

## 🚀 Key Features

### 📱 APP (for Attendees)

| Module | Features |
|--------|----------|
| **Home** | Meeting information display, digital nameplate, document preview, QR code sharing |
| **Check-in** | Button-based check-in, handwritten signature check-in |
| **Meetings** | Meeting classification, meeting details, document access |
| **Library** | Document library, real-time notifications, read status tracking |
| **Approval** | Received approvals, sent approvals, forwarding |
| **Tools** | Collaborative whiteboard, calendar & schedule, contacts directory, timer |
| **Profile** | Personal information, password change, favorites, brightness adjustment, version update, logout |
| **Services** | Quick service calls (tea, paper & pen, microphone, technical support) |
| **Document Reading** | Secure document viewer, highlighter, handwritten annotations, eraser, review notes, split-screen comparison, favorites, text-to-speech, eye protection mode |

### 🖥️ Backend Management (for Organizers)

#### Pre-meeting Preparation
- **Meeting Management**: Create, edit, copy, delete meetings; manage meeting types, logos, seating plans, schedules, and check-in settings
- **Personnel Management**: Add/copy attendees and staff; search, filter, change status (present/absent), export, batch delete
- **Material Management**: Document classification, batch distribution, cache pre-download, one-click upload, one-click destroy
- **Agenda Management**: Support for multiple agenda types (check-in, speeches, voting, evaluations, scoring, oath ceremonies)
- **Screen Management**: Customize projection display settings (font size, line height, color, alignment)

#### In-meeting Services
- **Process Control**: Meeting switching, seat monitoring, simulation submission, check-in dashboard, screen projection
- **Communication Monitoring**: Log viewing, export, clearing; terminal monitoring (online/offline status)
- **Terminal Control**: Device management, cache clearing, one-click shutdown, brightness adjustment, QR code download, home page control

#### Post-meeting Archiving
- **Review Notes**: Export handwritten annotations and review comments
- **Data Archiving**: Check-in statistics, meeting logs, voting/evaluation results, scoring results; one-click package download
- **Historical Materials**: Search and filter by meeting and file type

### 📚 Library Management
- Folder management, file upload (up to 2000MB per file), file distribution, annotation export

### ✅ Approval Management
- Received approvals, sent approvals, forwarding, annotation export

### ⚙️ System Settings
- Personnel account management, admin account management, system configuration, digital nameplate configuration

---

## 🗂️ Database Design

The system contains **30+ database tables** covering:

| Category | Tables |
|----------|--------|
| **Meeting Core** | `meetings`, `meeting_schedules`, `agenda_items`, `meeting_persons` |
| **Documents** | `files`, `folders`, `file_distributions`, `file_annotations` |
| **Approval** | `approval_docs`, `approval_forwards` |
| **Voting** | `votes`, `vote_records`, `vote_results` |
| **User Management** | `person_accounts`, `person_groups`, `sign_records` |
| **Communication** | `communication_logs`, `service_requests` |
| **Collaboration** | `whiteboards`, `favorites` |
| **Terminal** | `terminal_devices` |
| **System** | `system_configs` |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Python (Flask/Django) |
| **Frontend** | Vue.js 3, TypeScript, Vite |
| **Mobile** | Android (Tablet) |
| **Database** | MySQL / PostgreSQL |
| **Real-time Communication** | WebSocket |
| **Deployment** | Local Network Server |

---


---

## ⚙️ How to Run

### Prerequisites
- Python 3.8+
- Node.js 16+
- MySQL 8.0+ / PostgreSQL
- Android Tablet (for APP)

### Steps

1. Clone the repository
   ```bash
   git clone https://github.com/your-username/Paperless-Meeting-System.git
   cd Paperless-Meeting-System

2. Setup Backend
cd backend/python
pip install -r requirements.txt
python init_db.py

3. Setup Frontend
cd frontend
npm install
npm run build 

4. Configure Environment
Copy .env.example to .env
Update database credentials and server settings

5. Run the System
bash
./run.sh

6. Access
Web Management: http://localhost:8080/admin
Mobile APP: Connect via LAN IP


### 📌 Highlights
Full Lifecycle Coverage: Pre-meeting → In-meeting → Post-meeting
Multi-role Support: Organizers, Attendees, Staff, Service Personnel, Presenters
Real-time Collaboration: Whiteboard, screen sharing, discussion synchronization
Secure Document Handling: Watermark, offline viewing, self-destruct on device loss
Rich Annotation Tools: Handwriting, highlighting, text notes, photo annotations
Smart Archiving: One-click export of all meeting data and annotations
Terminal Management: Remote device control, battery monitoring, cache clearing

### 👨‍💻 About the Author
Name: [Your Name]
Email: [Your Email]
GitHub: [Your GitHub Profile URL]

This project was independently developed as a portfolio piece for graduate school applications, demonstrating enterprise-level software engineering capabilities and complex business logic implementation.

### 📄 License
This project is for learning and demonstration purposes only. Unauthorized commercial use is prohibited.
Thank you for viewing! 😊