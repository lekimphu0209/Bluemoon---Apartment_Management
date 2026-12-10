// Nhan tieng Viet cho cac enum backend (spec UI).

export const FEE_TYPE_LABELS = {
  SERVICE: 'Phí dịch vụ',
  MANAGEMENT: 'Phí quản lý',
  DONATION: 'Đóng góp',
  PARKING_MOTORBIKE: 'Gửi xe máy',
  PARKING_CAR: 'Gửi ô tô',
  ELECTRICITY: 'Tiền điện',
  WATER: 'Tiền nước',
  INTERNET: 'Phí internet',
};

export const FEE_TYPE_OPTIONS = Object.entries(FEE_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const FEE_TYPE_STATUS_LABELS = {
  ACTIVE: 'Đang áp dụng',
  INACTIVE: 'Ngừng áp dụng',
};

export const CALC_METHOD_LABELS = {
  PER_AREA: 'Theo diện tích',
  VOLUNTARY: 'Tự nguyện',
  PER_VEHICLE: 'Theo phương tiện',
  MANUAL_PER_APARTMENT: 'Nhập tay / căn hộ',
};

export const APARTMENT_STATUS_LABELS = {
  OCCUPIED: 'Đang ở',
  EMPTY: 'Trống',
};

export const RESIDENT_STATUS_LABELS = {
  LIVING: 'Đang ở',
  TEMP_RESIDENCE: 'Tạm trú',
  TEMP_ABSENCE: 'Tạm vắng',
  MOVED_OUT: 'Đã chuyển đi',
};

export const RESIDENT_STATUS_OPTIONS = Object.entries(RESIDENT_STATUS_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const EVENT_TYPE_LABELS = {
  MOVE_IN: 'Chuyển vào',
  MOVE_OUT: 'Chuyển đi',
  TEMP_RESIDENCE: 'Tạm trú',
  TEMP_ABSENCE: 'Tạm vắng',
  INFO_CHANGE: 'Cập nhật thông tin',
};

export const EVENT_TYPE_OPTIONS = Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const RELATIONSHIP_LABELS = {
  HEAD: 'Chủ hộ',
  SPOUSE: 'Vợ / chồng',
  CHILD: 'Con cái',
  PARENT: 'Bố / mẹ',
  OTHER: 'Khác',
};

export const RELATIONSHIP_OPTIONS = Object.entries(RELATIONSHIP_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const BILL_STATUS_LABELS = {
  UNPAID: 'Chưa thu',
  PAID: 'Đã thu',
};

export const VEHICLE_TYPE_LABELS = {
  MOTORBIKE: 'Xe máy',
  CAR: 'Ô tô',
};

export const VEHICLE_TYPE_OPTIONS = Object.entries(VEHICLE_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const VEHICLE_STATUS_LABELS = {
  ACTIVE: 'Đang dùng',
  INACTIVE: 'Ngừng',
};

export const fmtVnd = (n) =>
  `${Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 0 })} đ`;

export const fmtDate = (d) => {
  if (!d) return '—';
  const s = String(d);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, day] = s.slice(0, 10).split('-');
    return `${day}/${m}/${y}`;
  }
  return s;
};

export const fmtPeriod = (p) => {
  if (!p || !/^\d{4}-\d{2}$/.test(p)) return p || '—';
  return `Tháng ${p.slice(5, 7)}/${p.slice(0, 4)}`;
};

export const currentPeriod = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}`;
};

export const periodOptions = (count = 12) => {
  const out = [];
  const n = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(n.getFullYear(), n.getMonth() - i, 1);
    const p = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ value: p, label: fmtPeriod(p) });
  }
  return out;
};
