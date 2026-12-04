# Dashboard Theo dõi Công việc Tổ Thư ký — Viện Công nghệ số

Website dashboard tiếng Việt giúp lãnh đạo Viện Công nghệ số theo dõi tiến độ, tình trạng hạn, vướng mắc và khối lượng công việc của Tổ Thư ký từ Google Sheets.

## 1. Kiến trúc & Phương án kết nối Google Sheets

- **Frontend**: Vite + React + TypeScript + Tailwind CSS + Recharts + Lucide Icons.
- **Kết nối Google Sheets an toàn (chỉ đọc)**:
  - Sử dụng **Google Apps Script Web App** (`google-apps-script/Code.gs`) làm API trung gian chỉ đọc (`doGet`).
  - Không nhúng API key có quyền ghi, refresh token hay service-account private key vào mã frontend.
  - Tự động phát hiện nhãn `[GIẢ LẬP]` và hiển thị badge **"Dữ liệu thử nghiệm"** để tránh nhầm lẫn với dữ liệu vận hành chính thức.
- **Chế độ Demo tách biệt**: Khi chưa cấu hình `VITE_SHEETS_API_URL`, ứng dụng chạy chế độ Demo với bộ dữ liệu mẫu `[GIẢ LẬP]` và có nút chuyển sang dữ liệu thật ngay khi cấu hình xong.

---

## 2. Hướng dẫn chạy Local

1. Cài đặt thư viện:
   ```bash
   npm install
   ```
2. Tạo file cấu hình `.env` từ `.env.example`:
   ```bash
   copy .env.example .env
   ```
3. Chạy môi trường phát triển:
   ```bash
   npm run dev
   ```
   Truy cập địa chỉ hiển thị trên terminal (mặc định `http://localhost:5173`).

4. Chạy kiểm thử đơn vị & kiểm tra build:
   ```bash
   npm test
   npm run build
   ```

---

## 3. Hướng dẫn cấu hình kết nối Google Sheets thật

1. Mở Google Sheets của Tổ Thư ký:
   `https://docs.google.com/spreadsheets/d/1etj8yGnjGTbNyw0hCPD5lGpBXhzZZIWAfxX6snW8yNo/edit`
2. Vào **Tiện ích mở rộng (Extensions) → Apps Script**.
3. Sao chép toàn bộ nội dung file [`google-apps-script/Code.gs`](google-apps-script/Code.gs) dán vào `Code.gs` và lưu lại.
4. Nhấn **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)**, chọn loại **Ứng dụng web (Web app)**:
   - **Thực thi với tư cách**: Tôi (Me)
   - **Ai có quyền truy cập**: Chọn mức phù hợp chính sách nội bộ của Viện (ví dụ: người trong tổ chức hoặc người có liên kết).
5. Sao chép URL Web App dạng `https://script.google.com/macros/s/.../exec`.
6. Mở file `.env` và điền:
   ```env
   VITE_SHEETS_API_URL=https://script.google.com/macros/s/.../exec
   VITE_AUTO_REFRESH_SECONDS=300
   ```
7. Khởi động lại `npm run dev` (hoặc build lại khi triển khai).

---

## 4. Hướng dẫn triển khai (Deploy)

Ứng dụng là Static SPA (không cần backend riêng khi đã dùng Apps Script Web App):

```bash
npm run build
```

Thư mục `dist/` sau khi build có thể triển khai trực tiếp lên:
- **Vercel / Netlify / Cloudflare Pages**: cấu hình Build Command `npm run build`, Output Directory `dist`, và thêm biến môi trường `VITE_SHEETS_API_URL` trong phần Environment Variables của nền tảng.
- **Nginx / Máy chủ nội bộ của Trường/Viện**: trỏ web root vào thư mục `dist/`.
