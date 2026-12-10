# BlueMoon — Tổng quan & Phân công giao diện (nhóm Danh mục)

> File này giao việc cho **3 thành viên code UI** phần Danh mục: **Khoản thu**, **Căn hộ**, **Người dân**.
> Đặc tả từng màn hình chi tiết xem thêm `docs/UI-FLOW.md` (mục 2.3–2.5).

---

## 1. Tổng quan hệ thống

| Tầng | Công nghệ | Chạy ở |
|---|---|---|
| Frontend | React 18 (CRA) + CSS thuần theo thiết kế BlueMoon | `http://localhost:3000` |
| Backend | Spring Boot 3.4 REST API + JWT | `http://localhost:9090/api` |
| Database | MySQL trên Docker (`bluemoon_db`, Flyway V1–V6) | `localhost:3306` |

**Chạy dev:** `docker compose up -d mysql` → `Backend: ./mvnw spring-boot:run` → `FrontEnd: npm start`. Tài khoản: `admin / 1234567890`.

## 2. Trạng thái hiện tại

| Đã code xong (làm mẫu tham khảo) | Đang placeholder `ComingSoonPage` |
|---|---|
| `SpecLayout.jsx` (sidebar/topbar/user menu), `SignIn.jsx`, `DashboardPage.jsx`, `AccountPage.jsx`, `spec.css` | Khoản thu, Căn hộ, Người dân, Thu phí, Biến động, Thống kê |

**Route hiện tại** (`src/App.js`, khối `/app`): `tong-quan` ✅ · `tai-khoan` ✅ · còn lại ⏳.

## 3. Phân công — nhóm Danh mục (mỗi người 1 trang)

| Thành viên | Trang | Route | Đặc tả (UI-FLOW.md) |
|---|---|---|---|
| **TV1** | Khoản thu | `/app/khoan-thu/*` | mục 2.3, 2.3.1 |
| **TV2** | Căn hộ | `/app/can-ho/*` | mục 2.4, 2.4.1, 2.4.2 |
| **TV3** | Người dân | `/app/nguoi-dan/*` | mục 2.5, 2.5.1, 2.5.2 |

Mọi file mới đặt trong `FrontEnd/src/views/spec/` và `import './spec.css'` ở đầu file.

---

## 4. TV1 — Khoản thu `/app/khoan-thu/*`

### File TẠO MỚI

| File | Nội dung |
|---|---|
| `views/spec/FeeTypeListPage.jsx` | Trang danh sách: PageHeader + nút **+ Thêm khoản thu** → `/app/khoan-thu/tao`; ô tìm theo tên; 2 FilterBar (Loại: Tất cả/Phí dịch vụ/Phí quản lý/Đóng góp · Trạng thái: Tất cả/Đang áp dụng/Ngừng áp dụng) — lưu trên URL `?search&type&status&page`; bảng: checkbox, Tên, Loại, Mức thu, Chu kỳ, Trạng thái (badge), nút **Xem** → `/app/khoan-thu/:id`; tick nhiều → thanh bulk **Ngừng áp dụng** (dialog xác nhận); phân trang |
| `views/spec/FeeTypeFormPage.jsx` | Trang tạo/sửa: nút **← Quay lại**; form Tên*, Loại* (đổi loại → hiện gợi ý mức tham khảo: DV 2.500–16.500 đ/m², QL ≥ 7.000 đ/m², Đóng góp tự nguyện), Mức thu (**ẩn khi loại = Đóng góp**), Ngày bắt đầu/kết thúc (*bắt buộc với Đóng góp*), Mô tả; nút **Lưu**/**Huỷ** |
| `views/spec/FeeTypeDetailPage.jsx` | Chi tiết (chế độ xem): khối *Thông tin chung* (Loại, Mức thu, Chu kỳ/Thời gian, Bắt buộc, Trạng thái, Mô tả) + nút **Sửa** (chuyển form) + link *Xem danh sách thu* → `/app/thu-phi?khoanThu=:id` |

### API dùng (`services/apiConfig.js` — base `/api`, tự gắn JWT)

| Việc | Call |
|---|---|
| Danh sách + lọc | `GET /fee-types?search&type&status&page&size` → `Page` (đọc `.content`, `.totalElements`) |
| Tạo | `POST /fee-types` `{name,type,rate,unit,startDate,endDate,description}` |
| Chi tiết | `GET /fee-types/{id}` |
| Sửa / ngừng | `PUT /fee-types/{id}` |
| Bulk ngừng | `DELETE /fee-types/{id}` từng cái (hoặc `POST /fee-types/bulk-delete` nếu BE có) |

Enum: `type` = `SERVICE|MANAGEMENT|DONATION|ELECTRICITY|PARKING_MOTORBIKE`; `status` = `ACTIVE|INACTIVE`.

### File SỬA

`src/App.js` — thay dòng `khoan-thu` placeholder:

```jsx
import FeeTypeListPage from './views/spec/FeeTypeListPage';
import FeeTypeFormPage from './views/spec/FeeTypeFormPage';
import FeeTypeDetailPage from './views/spec/FeeTypeDetailPage';
// ...
<Route path="khoan-thu" element={<FeeTypeListPage />} />
<Route path="khoan-thu/tao" element={<FeeTypeFormPage />} />
<Route path="khoan-thu/:id" element={<FeeTypeDetailPage />} />
```

---

## 5. TV2 — Căn hộ `/app/can-ho/*`

### File TẠO MỚI

| File | Nội dung |
|---|---|
| `views/spec/ApartmentListPage.jsx` | PageHeader + nút **+ Thêm căn hộ** → `/app/can-ho/tao`; ô tìm theo số căn hộ/chủ hộ; FilterBar (Tất cả/Đang ở/Trống); bảng: checkbox, Số căn hộ, Tầng, Diện tích, Chủ hộ, Số người, Trạng thái, **Xem** → `/app/can-ho/:id`; bulk *Chuyển sang Trống*; phân trang |
| `views/spec/ApartmentFormPage.jsx` | Form: Số căn hộ*, Tầng* (1–30), Diện tích (m²)*, Trạng thái; **Lưu** → về `/app/can-ho` |
| `views/spec/ApartmentDetailPage.jsx` | Chi tiết **4 khối**: (1) *Thông tin căn hộ* 4 cột + nút **Sửa** (form inline); (2) *Nhân khẩu* — bảng người dân + **+ Thêm người dân** → `/app/nguoi-dan/tao?returnTo=/app/can-ho/:id`; (3) *Khoản thu gần đây* — 5 dòng + *Xem tất cả* → `/app/thu-phi?apartmentId=:id`; (4) *Phương tiện* — danh sách + thêm/xoá; link cuối *Xem lịch sử biến động* → `/app/bien-dong?apartmentId=:id` |

### API dùng

| Việc | Call |
|---|---|
| Danh sách + lọc | `GET /apartments?search&status&page&size` |
| Chi tiết | `GET /apartments/{id}` (có `residentCount`, `headName`, `status`) |
| Tạo / sửa | `POST /apartments` / `PUT /apartments/{id}` `{apartmentNumber,floor,area,status}` |
| Nhân khẩu | `GET /apartments/{id}/residents` |
| Khoản thu gần đây | `GET /fee-records?apartmentId={id}&size=5` |
| Phương tiện | `GET /apartments/{id}/vehicles` · `POST /apartments/{id}/vehicles {type,plate}` · `DELETE /vehicles/{id}` |

Enum `status`: `OCCUPIED` (Đang ở) / `EMPTY` (Trống). Xe `type`: `MOTORBIKE|CAR`.

### File SỬA

`src/App.js` — thay dòng `can-ho` placeholder:

```jsx
import ApartmentListPage from './views/spec/ApartmentListPage';
import ApartmentFormPage from './views/spec/ApartmentFormPage';
import ApartmentDetailPage from './views/spec/ApartmentDetailPage';
// ...
<Route path="can-ho" element={<ApartmentListPage />} />
<Route path="can-ho/tao" element={<ApartmentFormPage />} />
<Route path="can-ho/:id" element={<ApartmentDetailPage />} />
```

---

## 6. TV3 — Người dân `/app/nguoi-dan/*`

### File TẠO MỚI

| File | Nội dung |
|---|---|
| `views/spec/ResidentListPage.jsx` | PageHeader + nút **+ Thêm người dân** → `/app/nguoi-dan/tao`; ô tìm theo tên/CCCD; FilterBar (Tất cả/Đang ở/Tạm vắng/Tạm trú/Đã chuyển đi); bảng: checkbox, Họ tên, CCCD, Căn hộ, Quan hệ, Tình trạng cư trú, **Xem** → `/app/nguoi-dan/:id`; bulk *Chuyển sang Đã chuyển đi*; phân trang |
| `views/spec/ResidentFormPage.jsx` | Form 2 cột: Họ tên*, CCCD*, Ngày sinh, SĐT, Căn hộ* (select — load `GET /apartments?size=100`), Quan hệ với chủ hộ* (select), Ngày chuyển vào; **Lưu** → về `/app/nguoi-dan` hoặc `returnTo` trên URL |
| `views/spec/ResidentDetailPage.jsx` | Chi tiết: khối *Thông tin cá nhân & cư trú* + nút **Sửa**; khối *Lịch sử biến động* (timeline: loại, ngày, ghi chú); nút **+ Ghi nhận biến động** (dialog) |

### API dùng

| Việc | Call |
|---|---|
| Danh sách + lọc | `GET /residents?search&status&page&size` |
| Chi tiết | `GET /residents/{id}` |
| Tạo | `POST /residents` `{fullName,idCard,dob,phone,apartmentId,relationship,moveInDate}` — BE tự tạo sự kiện MOVE_IN |
| Sửa | `PUT /residents/{id}` |
| Lịch sử biến động | `GET /residents/{id}/events` |
| Ghi nhận biến động | `POST /residency-events {residentId,type,eventDate,fromDate,toDate,note}` |

Enum `status`: `LIVING`/`TEMP_ABSENT`/`TEMP_RESIDING`/`MOVED_OUT`; `relationship`: `HEAD|SPOUSE|CHILD|PARENT|OTHER`; event `type`: `MOVE_IN|MOVE_OUT|TEMP_RESIDENCE|TEMP_ABSENCE|RETURN`.

### File SỬA

`src/App.js` — thay dòng `nguoi-dan` placeholder:

```jsx
import ResidentListPage from './views/spec/ResidentListPage';
import ResidentFormPage from './views/spec/ResidentFormPage';
import ResidentDetailPage from './views/spec/ResidentDetailPage';
// ...
<Route path="nguoi-dan" element={<ResidentListPage />} />
<Route path="nguoi-dan/tao" element={<ResidentFormPage />} />
<Route path="nguoi-dan/:id" element={<ResidentDetailPage />} />
```

---

## 7. Quy ước chung (bắt buộc)

- **CSS:** chỉ dùng class có sẵn trong `views/spec/spec.css` (`sp-*`, card/table/form/badge/button); không viết CSS mới khi đã có. Trang bọc trong `<div className="spec-root">` — `SpecLayout` render sẵn phần layout, page chỉ viết phần nội dung (`PageHeader`, bảng…).
- **API:** import `api from 'services/apiConfig'` — tự gắn JWT, tự redirect `/dang-nhap` khi 401. **Không** dùng `fetch`/axios trực tiếp.
- **Phân trang:** response `Page` → `.content`, `.totalElements`; mặc định `size=10`; filter/search đưa lên query string (`useSearchParams`) để back/refresh giữ trạng thái.
- **Lỗi:** đọc `err.response?.data?.message` (toast) và `err.response?.data?.errors.{field}` (hiện dưới ô nhập) — backend trả đúng format này.
- **Định dạng:** ngày `YYYY-MM-DD`, kỳ thu `YYYY-MM`, tiền `x.toLocaleString('vi-VN') + ' đ'` (xem hàm `fmtVnd` trong `DashboardPage.jsx`).
- **Mẫu code tham khảo:** `DashboardPage.jsx` (list card + fetch), `AccountPage.jsx` (form + validation + toast + errors từng field).
- **Tên branch:** `feat/ui-khoan-thu`, `feat/ui-can-ho`, `feat/ui-nguoi-dan` → PR vào `main`.
- Không sửa `SpecLayout.jsx`, `App.js` phần route của người khác; chỉ đổi route thuộc trang mình phụ trách.
