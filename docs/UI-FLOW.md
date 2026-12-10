# BlueMoon — Luồng hoạt động giao diện & Danh sách màn hình

> Nguồn: thiết kế mẫu `src (1).zip` (React + Tailwind, `App.tsx`, `app/routes.tsx`, `api/*.ts`).
> Trạng thái triển khai: FrontEnd thực tế tại `QLCC/FrontEnd/src/views/spec/` (CRA + CSS thuần).
> Backend: Spring Boot `http://localhost:9090/api`.

---

## 1. Tổng quan luồng hoạt động

```
                    ┌───────────────┐
   Chưa có token ──►│  /dang-nhap   │◄── 401 / Đăng xuất / token hết hạn
                    └───────┬───────┘
                            │ POST /auth/login → JWT
                            │ GET  /auth/me    → user
                            ▼
                    ┌───────────────┐
                    │  /tong-quan   │  (Dashboard — 4 thẻ số liệu)
                    └───────┬───────┘
          ┌─────────┬───────┼────────┬──────────┬──────────┐
          ▼         ▼       ▼        ▼          ▼          ▼
     /khoan-thu  /can-ho /nguoi-dan /thu-phi /bien-dong /thong-ke   /tai-khoan
      (Danh mục)          (Danh mục) (Nghiệp vụ)         (Báo cáo)  (user-menu)
```

**Bảo vệ route** (`routes/guards.tsx`):
- `PublicOnly` — đã có token → chuyển về `/tong-quan`.
- `RequireAuth` — không token → chuyển về `/dang-nhap?returnTo=...`; có token thì gọi `GET /auth/me` rồi render.
- `api/client.ts` — mọi response **401** (trừ `/auth/login`) → xoá session + `location.assign("/dang-nhap")`.

**Khung layout chung** (mọi màn hình sau đăng nhập):
- Sidebar trái (272px, nền `#0d263a`): logo **B / BLUEMOON — Quản lý thu phí**, 4 nhóm menu.
- Topbar: tên ứng dụng + tên trang hiện tại; góc phải avatar → menu **Tài khoản / Đăng xuất**.
- Nội dung: `PageHeader` (tiêu đề + mô tả + nút hành động chính), thanh tìm kiếm/lọc, bảng, phân trang 10 dòng, `BulkActionBar` khi tick chọn nhiều, `Toast` góc dưới phải, `Dialog` modal có focus-trap + ESC.

**Menu sidebar:**

| Nhóm | Mục | Đường dẫn |
|---|---|---|
| Tổng quan | Tổng quan | `/tong-quan` |
| Danh mục | Khoản thu | `/khoan-thu` |
| | Căn hộ | `/can-ho` |
| | Người dân | `/nguoi-dan` |
| Nghiệp vụ | Thu phí | `/thu-phi` |
| | Biến động | `/bien-dong` |
| Báo cáo | Thống kê | `/thong-ke` |
| | Tài khoản | `/tai-khoan` |

---

## 2. Danh sách màn hình chi tiết

### 2.1 Đăng nhập — `/dang-nhap`  ✅ đã code
- **Bố cục:** card 448px căn giữa; badge **B**, tiêu đề *BlueMoon*, mô tả *Quản lý chung cư*; hộp "Tài khoản kiểm thử nhanh".
- **Form:** Tên đăng nhập*, Mật khẩu* (nút Hiện/Ẩn), nút **Đăng nhập** (disabled khi đang gửi).
- **Validate:** rỗng → lỗi dưới field; sai → alert đỏ *"Tên đăng nhập hoặc mật khẩu không đúng."*
- **API:** `POST /auth/login {name,password}` → token; lưu `localStorage.token`.
- **Liên kết đi:** thành công → `/app/tong-quan`.
- *(Mẫu có thêm `/dang-ky` — dự án không dùng vì tài khoản do BQT cấp.)*

### 2.2 Tổng quan (Dashboard) — `/tong-quan`  ✅ đã code
- **Header:** *Xin chào, {Họ tên}* — *Tình hình chung cư hôm nay.*
- **4 thẻ** (grid 4 cột, hover nổi lên):

| Thẻ | Giá trị | Liên kết |
|---|---|---|
| Căn hộ | `apartmentCount` | `/can-ho` |
| Người dân | `residentCount` (không tính "Đã chuyển đi") | `/nguoi-dan` |
| Chưa thu | `unpaidAmount` (đ) | `/thu-phi?status=UNPAID` |
| Đã thu | `paidAmount` (đ) | `/thu-phi?status=PAID` |

- **API:** `GET /dashboard/summary`.

### 2.3 Khoản thu — `/khoan-thu`  ⏳ placeholder
- **Header:** *Khoản thu* — nút **+ Thêm khoản thu** → `/khoan-thu/tao`.
- **Bộ lọc:** ô tìm theo tên; FilterBar loại *(Tất cả / Phí dịch vụ / Phí quản lý / Đóng góp)*; FilterBar trạng thái *(Tất cả / Đang áp dụng / Ngừng áp dụng)*. Các filter lưu trên URL (`?search&type&status&page`).
- **Bảng:** checkbox, Tên, Loại, Mức thu, Chu kỳ, Trạng thái (Badge), nút *Xem* → `/khoan-thu/:id`.
- **Bulk:** tick nhiều → *Ngừng áp dụng* (có dialog xác nhận).
- **API:** `GET /fee-types`, `POST /fee-types/bulk-delete`.

#### 2.3.1 Tạo / Sửa / Chi tiết khoản thu — `/khoan-thu/tao`, `/khoan-thu/:id`
- Nút **← Quay lại** → `/khoan-thu`.
- **Chế độ xem:** *Thông tin chung* (Loại, Mức thu, Chu kỳ/Thời gian, Bắt buộc, Trạng thái, Mô tả) + nút **Sửa** + link *Xem danh sách thu* → `/thu-phi?khoanThu=:id`.
- **Chế độ form:** Tên*, Loại* (đổi loại → gợi ý mức tham khảo: DV 2.500–16.500 đ/m², QL ≥ 7.000 đ/m², Đóng góp tự nguyện), Mức thu (ẩn khi Đóng góp), Thời gian bắt đầu/kết thúc (bắt buộc với Đóng góp), Mô tả. Nút **Lưu** / **Huỷ**.
- **API:** `GET/POST/PUT /fee-types/:id`.

### 2.4 Căn hộ — `/can-ho`  ⏳ placeholder
- **Header:** *Căn hộ* — nút **+ Thêm căn hộ** → `/can-ho/tao`.
- **Bộ lọc:** tìm theo số căn hộ/chủ hộ; FilterBar *(Tất cả / Đang ở / Trống)*.
- **Bảng:** checkbox, Số căn hộ, Tầng, Diện tích, Chủ hộ, Số người, Trạng thái, nút *Xem* → `/can-ho/:id`.
- **Bulk:** *Chuyển sang Trống*.
- **API:** `GET /apartments`, `POST /apartments/bulk-delete`.

#### 2.4.1 Thêm / Sửa căn hộ — `/can-ho/tao`
- Form: Số căn hộ*, Tầng* (1–30), Diện tích (m²)*, Trạng thái. **Lưu** → về `/can-ho`.
- **API:** `POST /apartments`, `PUT /apartments/:id`.

#### 2.4.2 Chi tiết căn hộ — `/can-ho/:id`
- **← Quay lại** → `/can-ho`. Header *Căn hộ {số}*.
- **Khối 1 — Thông tin căn hộ** (4 cột) + nút **Sửa** (form inline).
- **Khối 2 — Nhân khẩu:** bảng người dân, nút *Xem* → `/nguoi-dan/:id`; nút **+ Thêm người dân** → `/nguoi-dan/tao?returnTo=/can-ho/:id`.
- **Khối 3 — Khoản thu gần đây:** 5 dòng; link *Xem tất cả* → `/thu-phi?apartmentId=:id`.
- **Khối 4 — Phương tiện** (v2.0): danh sách xe máy/ô tô, thêm/xoá.
- Link cuối: *Xem lịch sử biến động* → `/bien-dong?apartmentId=:id`.
- **API:** `GET /apartments/:id`, `/:id/residents`, `/:id/fee-records`, `/:id/vehicles`.

### 2.5 Người dân — `/nguoi-dan`  ⏳ placeholder
- **Header:** *Người dân* — nút **+ Thêm người dân** → `/nguoi-dan/tao`.
- **Bộ lọc:** tìm theo tên/CCCD; FilterBar *(Tất cả / Đang ở / Tạm vắng / Tạm trú / Đã chuyển đi)*.
- **Bảng:** checkbox, Họ tên, CCCD, Căn hộ, Quan hệ, Tình trạng cư trú, nút *Xem* → `/nguoi-dan/:id`.
- **Bulk:** *Chuyển sang Đã chuyển đi*.
- **API:** `GET /residents`, `POST /residents/bulk-delete`.

#### 2.5.1 Thêm / Sửa người dân — `/nguoi-dan/tao`
- Form (2 cột): Họ tên*, CCCD*, Ngày sinh, SĐT, Căn hộ* (select), Quan hệ với chủ hộ*, Ngày chuyển vào. **Lưu** → về `/nguoi-dan` hoặc `returnTo`.
- **API:** `POST /residents` (tự tạo sự kiện MOVE_IN), `PUT /residents/:id`.

#### 2.5.2 Chi tiết người dân — `/nguoi-dan/:id`
- **← Quay lại** → `/nguoi-dan`. Header *{Họ tên}*.
- **Khối 1 — Thông tin cá nhân & cư trú** + nút **Sửa**.
- **Khối 2 — Lịch sử biến động** (timeline: loại, ngày, ghi chú).
- Nút **+ Ghi nhận biến động** (mở dialog như 2.7).
- **API:** `GET /residents/:id`, `/:id/events`.

### 2.6 Thu phí — `/thu-phi`  ⏳ placeholder
- **Header:** *Thu phí* — mô tả đổi theo ngữ cảnh (*"Các khoản thu của căn hộ X"* khi có `?apartmentId`).
- **Nút hành động:** **Lập danh sách thu** (dialog), **Ghi nhận đóng góp** (dialog).
- **Bộ lọc:** tìm theo căn hộ/chủ hộ; select Khoản thu; select Kỳ (YYYY-MM); FilterBar *(Tất cả / Chưa thu / Đã thu)*. Hỗ trợ query từ nơi khác: `?status=UNPAID|PAID`, `?apartmentId=`, `?khoanThu=`, `?period=`.
- **Bảng:** checkbox, Căn hộ, Chủ hộ, Khoản thu, Kỳ, Số tiền, Trạng thái, nút *Xem* (dialog) / **Thu**.
- **Bulk:** *Thu phí đã chọn* → `POST /fee-records/collect-bulk`.
- **Dialog "Thông tin thu phí":** chi tiết 1 bản ghi; nút **Thu phí** (nếu chưa thu) / **Huỷ thu**; với điện/nước: ô nhập số tiền → `PUT /fee-records/:id/amount`.
- **Dialog "Lập danh sách thu":** chọn Kỳ + tick các khoản thu → `POST /fee-records/generate` → báo *created/skipped*.
- **Dialog "Ghi nhận đóng góp":** chọn Căn hộ, Khoản đóng góp, Số tiền, Ngày → `POST /fee-records/contributions`.
- **API:** `GET /fee-records`, `POST /:id/collect`, `/:id/uncollect`.

### 2.7 Biến động — `/bien-dong`  ⏳ placeholder
- **Header:** *Biến động* — nút **+ Ghi nhận biến động** (dialog).
- **Bộ lọc:** Căn hộ, Loại *(Chuyển vào / Chuyển đi / Tạm trú / Tạm vắng / Trở về)*, Từ ngày – Đến ngày. Hỗ trợ `?apartmentId=`.
- **Bảng:** Ngày, Người dân, Căn hộ, Loại (Badge), Ghi chú, nút *Sửa* / *Xoá* (chỉ sự kiện mới nhất của người đó).
- **Dialog ghi nhận:** Người dân*, Loại*, Ngày*, Ghi chú → hệ thống tự đổi trạng thái cư trú & trạng thái căn hộ.
- **API:** `GET/POST /residency-events`, `PUT/DELETE /residency-events/:id`.

### 2.8 Thống kê — `/thong-ke`  ⏳ placeholder
- **Header:** *Thống kê* — nút **Xuất báo cáo** (dialog "Xuất báo cáo tài chính": chọn kỳ, định dạng).
- **Bộ lọc:** Từ kỳ – Đến kỳ (YYYY-MM), Khoản thu; nút **Áp dụng**.
- **Thẻ tổng:** Phải thu / Đã thu / Chưa thu (số tiền + số hộ).
- **Bảng theo khoản thu:** Khoản thu, Số hộ phải đóng, Đã đóng, Chưa đóng, Tiền đã thu, Tiền chưa thu, link *Xem chi tiết →* `/thu-phi?khoanThu=&period=`.
- **API:** `GET /statistics/fees?fromPeriod&toPeriod&feeTypeId`.

### 2.9 Tài khoản — `/tai-khoan`  ✅ đã code (bố cục 2 cột)
- **Cột trái (card hồ sơ):** avatar chữ cái, Họ tên, badge vai trò, Tên đăng nhập, Trạng thái; menu dọc 2 tab.
- **Tab Thông tin cá nhân:** Họ tên (sửa được), Tên đăng nhập / Vai trò / Email (chỉ đọc) → **Lưu thay đổi** → `PUT /auth/me`.
- **Tab Đổi mật khẩu:** Mật khẩu hiện tại, Mật khẩu mới (≥ 8), Xác nhận → **Đổi mật khẩu** → `PUT /auth/password`. Lỗi backend hiển thị theo từng field (`errors.oldPassword`…).
- Toast góc dưới phải khi thành công.

### 2.10 Không tìm thấy — `*`
- Card *"Không tìm thấy trang"* + nút về `/tong-quan`.

---

## 3. Bản đồ liên kết giữa các màn hình

| Từ màn hình | Hành động | Đến |
|---|---|---|
| Đăng nhập | Đăng nhập thành công | Tổng quan |
| Bất kỳ | Topbar → Đăng xuất / 401 | Đăng nhập |
| Bất kỳ | Topbar → Tài khoản | Tài khoản |
| Tổng quan | Thẻ Căn hộ / Người dân | Căn hộ / Người dân |
| Tổng quan | Thẻ Chưa thu / Đã thu | Thu phí `?status=UNPAID` / `?status=PAID` |
| Khoản thu | + Thêm / Xem | Form khoản thu / Chi tiết khoản thu |
| Chi tiết khoản thu | Xem danh sách thu | Thu phí `?khoanThu=:id` |
| Căn hộ | + Thêm / Xem | Form căn hộ / Chi tiết căn hộ |
| Chi tiết căn hộ | Xem người dân | Chi tiết người dân |
| Chi tiết căn hộ | + Thêm người dân | Form người dân `?returnTo=/can-ho/:id` |
| Chi tiết căn hộ | Xem tất cả khoản thu | Thu phí `?apartmentId=:id` |
| Chi tiết căn hộ | Xem lịch sử biến động | Biến động `?apartmentId=:id` |
| Người dân | + Thêm / Xem | Form người dân / Chi tiết người dân |
| Chi tiết người dân | Ghi nhận biến động | Dialog biến động (tại chỗ) |
| Thu phí | Lập danh sách thu / Ghi nhận đóng góp / Xem | Dialog (tại chỗ) |
| Thống kê | Xem chi tiết → | Thu phí `?khoanThu=&period=` |
| Form bất kỳ | ← Quay lại / Huỷ | Trang danh sách tương ứng (hoặc `returnTo`) |

---

## 4. Đối chiếu đường dẫn mẫu ↔ dự án thực tế

| Mẫu (zip) | Dự án (`QLCC/FrontEnd`) | Trạng thái |
|---|---|---|
| `/dang-nhap` | `/dang-nhap` | ✅ |
| `/tong-quan` | `/app/tong-quan` | ✅ |
| `/tai-khoan` | `/app/tai-khoan` | ✅ |
| `/khoan-thu`, `/khoan-thu/tao`, `/khoan-thu/:id` | `/app/khoan-thu/*` | ⏳ "Chức năng chưa hoạt động" |
| `/can-ho`, `/can-ho/tao`, `/can-ho/:id` | `/app/can-ho/*` | ⏳ |
| `/nguoi-dan`, `/nguoi-dan/tao`, `/nguoi-dan/:id` | `/app/nguoi-dan/*` | ⏳ |
| `/thu-phi`, `/thu-phi/:id` | `/app/thu-phi/*` | ⏳ |
| `/bien-dong` | `/app/bien-dong` | ⏳ |
| `/thong-ke` | `/app/thong-ke` | ⏳ |
| `/dang-ky` | — | ✗ không dùng |

---

## 5. Quy ước giao diện (từ `index.css` mẫu)

| Token | Giá trị | Dùng cho |
|---|---|---|
| brand / brand-dark / brand-light / brand-soft | `#1769aa` / `#0b4f87` / `#8ec9ee` / `#eaf5fc` | nút chính, link, tab active |
| sidebar / sidebar-active / sidebar-hover | `#0d263a` / `#19567f` / `#15384f` | thanh điều hướng |
| app / surface / line | `#f4f7fa` / `#f7f9fc` / `#dbe3ea` | nền trang / nền phụ / viền |
| success / warning / danger | `#287a55` / `#946713` / `#b43b42` | badge Đã thu, Tạm vắng, lỗi |
| Bo góc | card 16px, input/nút 10px, badge 999px | |
| Font | Inter, 14px nội dung, 24px tiêu đề trang | |
| Bảng | th sticky, uppercase 12px; td 16px padding; hover `brand-soft` | |
| Phân trang | 10 dòng/trang, hiển thị *"1–10 / 52"* | |
