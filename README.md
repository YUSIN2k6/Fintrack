# Fintrack — Ứng Dụng Quản Lý Tài Chính Cá Nhân (Desktop)

**Fintrack** là ứng dụng quản lý tài chính cá nhân chạy trên Desktop (Windows / Electron), được thiết kế theo **kiến trúc Microservice cục bộ** kết hợp **Lập trình hướng đối tượng (OOP)** thuần túy, giao diện nền trắng tối giản với phông chữ **Arial**, định dạng tiền tệ chuẩn Việt Nam (`1.000.000 VND`) và tích hợp sẵn **Máy tính nhanh (Calculator)**.

---

## 1. Cấu trúc thư mục Microservice

```text
Fintrack/
├── main.js                     # Electron Main Process & vòng đời ứng dụng (Full Screen)
├── preload.js                  # IPC Bridge an toàn cho Renderer
├── package.json                # Cấu hình dự án & scripts (start, test, build:exe)
├── Dua_Ra_Desktop.bat          # Script tạo shortcut Fintrack.exe ra màn hình Desktop
├── README.md                   # Tài liệu hướng dẫn sử dụng
├── shared/                     # Các lớp OOP cơ sở dùng chung
│   ├── BaseEntity.js           # Lớp thực thể gốc (id, createdAt, updatedAt)
│   ├── BaseRepository.js       # Lớp lưu trữ JSON theo từng microservice
│   ├── BaseService.js          # Lớp HTTP Microservice cơ sở
│   ├── ServiceClient.js        # HTTP Client giao tiếp giữa các microservice
│   └── CurrencyFormatter.js    # Định dạng tiền tệ 1.000.000 VND
├── gateway/
│   └── ApiGateway.js           # API Gateway (cổng 4100) điều phối /api/*
├── services/                   # 5 Microservices độc lập
│   ├── account-service/        # Cổng 4101 — Quản lý ví & tài khoản
│   ├── transaction-service/    # Cổng 4102 — Quản lý thu/chi/chuyển khoản & đồng bộ số dư
│   ├── budget-service/         # Cổng 4103 — Quản lý ngân sách chi tiêu tháng
│   ├── goal-service/           # Cổng 4104 — Quản lý mục tiêu tiết kiệm
│   └── analytics-service/      # Cổng 4105 — Tổng hợp KPI, biểu đồ & báo cáo
├── renderer/                   # Giao diện Desktop (Nền trắng, phông Arial)
│   ├── index.html
│   ├── styles/main.css
│   └── js/
│       ├── core/               # ApiClient.js, Formatter.js
│       ├── components/         # CalculatorWidget.js, ChartRenderer.js, ToastManager.js
│       ├── views/              # DashboardView, TransactionsView, AccountsView, BudgetsView, GoalsView
│       └── AppController.js    # Bộ điều khiển giao diện chính (OOP)
├── data/                       # Dữ liệu JSON cục bộ (rỗng mặc định để bạn tự nhập)
├── tests/
│   └── microservices.test.js   # Kiểm thử tích hợp 5 Microservices & API Gateway
└── dist/
    └── Fintrack-win32-x64/
        └── Fintrack.exe        # File chạy Desktop đã đóng gói sẵn
```

---

## 2. Tính năng nổi bật

- **Tổng quan (Dashboard)**: Thống kê Tài sản ròng, Thu nhập tháng, Chi tiêu tháng, Tiết kiệm ròng, biểu đồ cột dòng tiền 6 tháng và biểu đồ tròn cơ cấu chi tiêu.
- **Sổ giao dịch**: Ghi chép Thu nhập / Chi tiêu / Chuyển khoản nội bộ, lọc đa điều kiện và xuất báo cáo **CSV** chuẩn tiếng Việt (UTF-8 BOM cho Excel).
- **Ví & Tài khoản**: Quản lý Tiền mặt, Ngân hàng, Ví điện tử, Tiết kiệm, Thẻ tín dụng.
- **Ngân sách & Mục tiêu**: Đặt hạn mức chi tiêu theo danh mục và theo dõi mục tiêu tiết kiệm.
- **Máy tính nhanh tích hợp (`Ctrl+K`)**: Hỗ trợ tính nhẩm nhanh, phím tắt **`000`** cho đơn vị nghìn đồng, lưu lịch sử và nút **"Áp dụng kết quả vào số tiền"** trực tiếp vào ô nhập liệu.
- **Toàn màn hình (`F11`) & Nút Thoát**: Mở tự động ở chế độ Full Screen, có nút **Thoát ứng dụng** ở góc dưới thanh menu trái.

---

## 3. Cách chạy & Đưa ra Desktop

### Cách 1: Dùng ngay file `.exe` và đưa ra Desktop
1. Chạy file **`Dua_Ra_Desktop.bat`** (nháy đúp vào file).
2. Script sẽ tự động tạo biểu tượng **Fintrack** trên màn hình **Desktop** trỏ tới `dist\Fintrack-win32-x64\Fintrack.exe`.
3. Hoặc mở trực tiếp file `dist\Fintrack-win32-x64\Fintrack.exe`.

> **Lưu ý:** Khi chạy từ bản `.exe` đã đóng gói, dữ liệu cá nhân của bạn được lưu an toàn tại thư mục người dùng Windows (`%APPDATA%\Fintrack\data`).

### Cách 2: Chạy từ mã nguồn (Khi tải từ GitHub)
**Yêu cầu:** Máy đã cài [Node.js](https://nodejs.org/) (v18 trở lên). Mở terminal tại thư mục `Fintrack` và chạy:

```powershell
# 1. Cài đặt thư viện cần thiết (Electron & Packager) — chỉ cần chạy 1 lần đầu
npm install

# 2. Chạy ứng dụng Desktop
npm start

# 3. Chạy kiểm thử tự động 5 Microservices
npm test

# 4. Đóng gói lại file Fintrack.exe (tùy chọn)
npm run build:exe
```
