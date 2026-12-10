import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from 'services/apiConfig';
import {
  PageHeader, Toolbar, ChipFilter, Table, Pagination, BulkBar,
  ConfirmDialog, Field, Section, KvGrid, LinkBtn, Toast, useToast, Alert, Badge,
} from './components';
import {
  APARTMENT_STATUS_LABELS, RESIDENT_STATUS_LABELS, RELATIONSHIP_LABELS,
  BILL_STATUS_LABELS, VEHICLE_TYPE_LABELS, VEHICLE_TYPE_OPTIONS, VEHICLE_STATUS_LABELS,
  FEE_TYPE_LABELS, fmtVnd, fmtDate, fmtPeriod,
} from './labels';
import './spec.css';

const SIZE = 10;

const aptStatusBadge = (s) =>
  s === 'OCCUPIED' ? <Badge tone="ok">Đang ở</Badge> : <Badge tone="muted">Trống</Badge>;

const resStatusBadge = (s) => {
  const tone = { LIVING: 'ok', TEMP_RESIDENCE: 'warn', TEMP_ABSENCE: 'warn', MOVED_OUT: 'muted' }[s] || 'muted';
  return <Badge tone={tone}>{RESIDENT_STATUS_LABELS[s] || s}</Badge>;
};

const billStatusBadge = (s) =>
  s === 'PAID' ? <Badge tone="ok">Đã thu</Badge> : <Badge tone="warn">Chưa thu</Badge>;

/* ============================ LIST ============================ */
export function ApartmentListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState({ content: [], totalElements: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [toast, showToast] = useToast();

  const search = searchParams.get('search') || '';
  const status = searchParams.get('status') || '';
  const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), size: String(SIZE) });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      api.get(`/apartments?${params}`)
        .then((r) => { setData(r.data); setError(''); })
        .catch(() => setError('Không tải được danh sách căn hộ.'))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search, status, page]);

  const toggle = (id) => setSelected((s) => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const toggleAll = (checked) =>
    setSelected(checked ? new Set(data.content.map((r) => r.id)) : new Set());

  const doBulkDelete = async () => {
    try {
      const r = await api.post('/apartments/bulk-delete', { ids: [...selected] });
      setBulkResult(r.data);
      setSelected(new Set());
      const params = new URLSearchParams({ page: '0', size: String(SIZE) });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      const list = await api.get(`/apartments?${params}`);
      setData(list.data);
    } catch (e) {
      showToast(e.response?.data?.message || 'Xóa thất bại.', true);
    }
  };

  const columns = [
    { key: 'apartmentNumber', label: 'Số căn hộ', render: (r) => <strong>{r.apartmentNumber}</strong> },
    { key: 'floor', label: 'Tầng', render: (r) => `Tầng ${r.floor}` },
    { key: 'area', label: 'Diện tích', render: (r) => `${r.area} m²` },
    { key: 'headName', label: 'Chủ hộ', render: (r) => r.headName || '—' },
    { key: 'residentCount', label: 'Số người', render: (r) => r.residentCount ?? 0 },
    { key: 'status', label: 'Trạng thái', render: (r) => aptStatusBadge(r.status) },
    {
      key: 'actions', label: '', width: 90,
      render: (r) => <LinkBtn onClick={() => navigate(`/app/can-ho/${r.id}`)}>Xem</LinkBtn>,
    },
  ];

  return (
    <>
      <PageHeader title="Căn hộ" desc="Quản lý thông tin và tình trạng các căn hộ.">
        <Link to="/app/can-ho/tao" className="sp-btn">+ Thêm căn hộ</Link>
      </PageHeader>

      <Toolbar search={search} onSearch={(v) => setParam('search', v)}
        searchPlaceholder="Tìm theo số căn hộ / chủ hộ…">
        <ChipFilter
          options={[
            { value: 'OCCUPIED', label: 'Đang ở' },
            { value: 'EMPTY', label: 'Trống' },
          ]}
          value={status}
          onChange={(v) => setParam('status', v)}
        />
      </Toolbar>

      {error && <Alert>{error}</Alert>}

      <Table
        columns={columns}
        data={loading ? [] : data.content}
        selectable
        selected={selected}
        onToggle={toggle}
        onToggleAll={toggleAll}
        empty={loading ? 'Đang tải…' : 'Không có căn hộ nào.'}
      />
      <Pagination page={page} size={SIZE} total={data.totalElements || 0}
        onPage={(p) => setParam('page', p === 0 ? '' : String(p))} />

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <button type="button" className="sp-btn sp-btn-danger sp-btn-sm" onClick={() => setConfirmOpen(true)}>
          Xóa đã chọn
        </button>
      </BulkBar>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={doBulkDelete}
        title="Xóa căn hộ"
        message={`Xóa ${selected.size} căn hộ đã chọn? Căn hộ đang có người ở hoặc đã có bản ghi thu phí sẽ không xóa được.`}
        confirmLabel="Xóa"
        danger
      />

      <ModalResult result={bulkResult} onClose={() => setBulkResult(null)} />
      <Toast toast={toast} />
    </>
  );
}

function ModalResult({ result, onClose }) {
  if (!result) return null;
  return (
    <ConfirmDialog
      open={!!result}
      onClose={onClose}
      onConfirm={onClose}
      title="Kết quả xóa"
      message={`Đã xóa ${result.success} căn hộ.${result.failed > 0 ? ` ${result.failed} căn hộ không xóa được.` : ''}`}
      confirmLabel="Đóng"
    />
  );
}

/* ============================ FORM ============================ */
export function ApartmentFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [toast, showToast] = useToast();
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({ apartmentNumber: '', floor: '', area: '' });

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/apartments/${id}`)
      .then((r) => {
        const d = r.data;
        setForm({
          apartmentNumber: d.apartmentNumber || '',
          floor: d.floor ?? '',
          area: d.area ?? '',
        });
      })
      .catch(() => setFormError('Không tải được căn hộ.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const errs = {};
    if (!form.apartmentNumber.trim()) errs.apartmentNumber = 'Vui lòng nhập số căn hộ.';
    if (!form.floor || form.floor < 1 || form.floor > 30) errs.floor = 'Tầng phải từ 1 đến 30.';
    if (!form.area || Number(form.area) <= 0) errs.area = 'Diện tích phải lớn hơn 0.';
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    const payload = {
      apartmentNumber: form.apartmentNumber.trim(),
      floor: Number(form.floor),
      area: Number(form.area),
    };
    setSaving(true);
    try {
      if (isEdit) await api.put(`/apartments/${id}`, payload);
      else await api.post('/apartments', payload);
      showToast(isEdit ? 'Đã cập nhật căn hộ.' : 'Đã tạo căn hộ mới.');
      setTimeout(() => navigate('/app/can-ho'), 600);
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(data?.message || 'Không thể lưu căn hộ.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="sp-empty"><div className="t">Đang tải…</div></div>;

  return (
    <>
      <Link to="/app/can-ho" className="sp-back">← Quay lại danh sách</Link>
      <PageHeader title={isEdit ? 'Sửa căn hộ' : 'Thêm căn hộ'}
        desc={isEdit ? 'Cập nhật thông tin căn hộ.' : 'Khai báo căn hộ mới.'} />

      <form onSubmit={submit} className="sp-card sp-card-p" style={{ maxWidth: 720 }}>
        <div className="sp-form-grid">
          <Field label="Số căn hộ" required error={errors.apartmentNumber}>
            <input className="sp-input" placeholder="VD: A0101" value={form.apartmentNumber}
              onChange={(e) => setForm({ ...form, apartmentNumber: e.target.value })} />
          </Field>
          <Field label="Tầng" required error={errors.floor}>
            <input className="sp-input" type="number" min="1" max="30" value={form.floor}
              onChange={(e) => setForm({ ...form, floor: e.target.value })} />
          </Field>
          <Field label="Diện tích (m²)" required error={errors.area}>
            <input className="sp-input" type="number" min="0" step="0.1" value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })} />
          </Field>
        </div>
        {formError && <Alert>{formError}</Alert>}
        <div className="sp-form-actions">
          <button type="button" className="sp-btn secondary" onClick={() => navigate('/app/can-ho')}>Huỷ</button>
          <button type="submit" className="sp-btn" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu'}</button>
        </div>
      </form>
      <Toast toast={toast} />
    </>
  );
}

/* ============================ DETAIL ============================ */
export function ApartmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [apt, setApt] = useState(null);
  const [residents, setResidents] = useState([]);
  const [feeRecords, setFeeRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ apartmentNumber: '', floor: '', area: '' });
  const [saving, setSaving] = useState(false);
  const [vehForm, setVehForm] = useState({ type: 'MOTORBIKE', plate: '' });
  const [vehError, setVehError] = useState('');
  const [toast, showToast] = useToast();

  const load = () => {
    Promise.all([
      api.get(`/apartments/${id}`),
      api.get(`/apartments/${id}/residents`),
      api.get(`/apartments/${id}/fee-records`),
      api.get(`/apartments/${id}/vehicles`),
    ]).then(([a, r, f, v]) => {
      setApt(a.data); setResidents(r.data); setFeeRecords(f.data); setVehicles(v.data);
    }).catch(() => setError('Không tải được thông tin căn hộ.'));
  };
  useEffect(load, [id]);

  const startEdit = () => {
    setEditForm({
      apartmentNumber: apt.apartmentNumber, floor: apt.floor, area: apt.area,
    });
    setEditing(true);
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/apartments/${id}`, {
        apartmentNumber: editForm.apartmentNumber.trim(),
        floor: Number(editForm.floor),
        area: Number(editForm.area),
      });
      showToast('Đã cập nhật căn hộ.');
      setEditing(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || 'Không thể cập nhật.', true);
    } finally {
      setSaving(false);
    }
  };

  const addVehicle = async (e) => {
    e.preventDefault();
    setVehError('');
    try {
      await api.post(`/apartments/${id}/vehicles`, vehForm);
      setVehForm({ type: 'MOTORBIKE', plate: '' });
      showToast('Đã thêm phương tiện.');
      load();
    } catch (err) {
      const d = err.response?.data;
      setVehError(d?.errors?.plate || d?.message || 'Không thể thêm phương tiện.');
    }
  };

  const deleteVehicle = async (vid) => {
    try {
      await api.delete(`/vehicles/${vid}`);
      showToast('Đã xóa phương tiện.');
      load();
    } catch (e) {
      showToast(e.response?.data?.message || 'Không thể xóa.', true);
    }
  };

  if (error) return <><Alert>{error}</Alert><Link to="/app/can-ho" className="sp-back">← Quay lại</Link></>;
  if (!apt) return <div className="sp-empty"><div className="t">Đang tải…</div></div>;

  return (
    <>
      <Link to="/app/can-ho" className="sp-back">← Quay lại danh sách</Link>
      <PageHeader title={`Căn hộ ${apt.apartmentNumber}`} desc="Thông tin căn hộ, nhân khẩu, khoản thu và phương tiện.">
        {!editing && <button type="button" className="sp-btn" onClick={startEdit}>Sửa</button>}
      </PageHeader>

      <div className="sp-detail">
        {/* Khoi 1: Thong tin can ho */}
        <Section title="Thông tin căn hộ">
          {editing ? (
            <form onSubmit={saveEdit}>
              <div className="sp-form-grid">
                <Field label="Số căn hộ" required>
                  <input className="sp-input" value={editForm.apartmentNumber}
                    onChange={(e) => setEditForm({ ...editForm, apartmentNumber: e.target.value })} />
                </Field>
                <Field label="Tầng" required>
                  <input className="sp-input" type="number" min="1" max="30" value={editForm.floor}
                    onChange={(e) => setEditForm({ ...editForm, floor: e.target.value })} />
                </Field>
                <Field label="Diện tích (m²)" required>
                  <input className="sp-input" type="number" min="0" step="0.1" value={editForm.area}
                    onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} />
                </Field>
              </div>
              <div className="sp-form-actions">
                <button type="button" className="sp-btn secondary" onClick={() => setEditing(false)}>Huỷ</button>
                <button type="submit" className="sp-btn" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu'}</button>
              </div>
            </form>
          ) : (
            <KvGrid items={[
              { label: 'Số căn hộ', value: apt.apartmentNumber },
              { label: 'Tầng', value: `Tầng ${apt.floor}` },
              { label: 'Diện tích', value: `${apt.area} m²` },
              { label: 'Trạng thái', value: aptStatusBadge(apt.status) },
            ]} />
          )}
        </Section>

        {/* Khoi 2: Nhan khau */}
        <Section title="Nhân khẩu" desc={`${residents.length} người đang ở / tạm trú.`}
          actions={<Link to={`/app/nguoi-dan/tao?returnTo=/app/can-ho/${id}`} className="sp-btn secondary sp-btn-sm">+ Thêm người dân</Link>}>
          {residents.length === 0 ? (
            <div className="sp-empty-inline">Căn hộ chưa có nhân khẩu.</div>
          ) : (
            <Table
              columns={[
                { key: 'fullName', label: 'Họ tên', render: (r) => <strong>{r.fullName}</strong> },
                { key: 'relationship', label: 'Quan hệ', render: (r) => RELATIONSHIP_LABELS[r.relationship] || r.relationship },
                { key: 'status', label: 'Tình trạng', render: (r) => resStatusBadge(r.status) },
                { key: 'phone', label: 'SĐT', render: (r) => r.phone || '—' },
                { key: 'a', label: '', width: 80, render: (r) => <LinkBtn onClick={() => navigate(`/app/nguoi-dan/${r.id}`)}>Xem</LinkBtn> },
              ]}
              data={residents}
            />
          )}
        </Section>

        {/* Khoi 3: Khoan thu gan day */}
        <Section title="Khoản thu gần đây"
          actions={<Link to={`/app/thu-phi?apartmentId=${id}`} className="sp-link-btn">Xem tất cả →</Link>}>
          {feeRecords.length === 0 ? (
            <div className="sp-empty-inline">Chưa có khoản thu nào.</div>
          ) : (
            <Table
              columns={[
                { key: 'feeTypeName', label: 'Khoản thu' },
                { key: 'period', label: 'Kỳ', render: (r) => fmtPeriod(r.period) },
                { key: 'amount', label: 'Số tiền', render: (r) => r.amount != null ? fmtVnd(r.amount) : 'Chưa nhập' },
                { key: 'status', label: 'Trạng thái', render: (r) => billStatusBadge(r.status) },
              ]}
              data={feeRecords}
            />
          )}
        </Section>

        {/* Khoi 4: Phuong tien (v2.0) */}
        <Section title="Phương tiện" desc="Xe máy / ô tô đăng ký gửi tại căn hộ.">
          {vehicles.length === 0 ? (
            <div className="sp-empty-inline">Chưa có phương tiện nào.</div>
          ) : (
            <div>
              {vehicles.map((v) => (
                <div key={v.id} className="sp-vehicle-row">
                  <div>
                    <span className="sp-vehicle-plate">{v.plate}</span>{' '}
                    <Badge tone={v.type === 'CAR' ? 'info' : 'muted'}>{VEHICLE_TYPE_LABELS[v.type]}</Badge>{' '}
                    <Badge tone={v.status === 'ACTIVE' ? 'ok' : 'muted'}>{VEHICLE_STATUS_LABELS[v.status]}</Badge>
                  </div>
                  <LinkBtn danger onClick={() => deleteVehicle(v.id)}>Xoá</LinkBtn>
                </div>
              ))}
            </div>
          )}
          <hr className="sp-divider" />
          <form onSubmit={addVehicle} className="sp-inline-form">
            <Field label="Loại xe">
              <select className="sp-input" value={vehForm.type}
                onChange={(e) => setVehForm({ ...vehForm, type: e.target.value })}>
                {VEHICLE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
            <Field label="Biển số" required>
              <input className="sp-input" placeholder="VD: 29A1-12345" value={vehForm.plate}
                onChange={(e) => setVehForm({ ...vehForm, plate: e.target.value })} />
            </Field>
            <button type="submit" className="sp-btn">+ Thêm xe</button>
          </form>
          {vehError && <Alert>{vehError}</Alert>}
        </Section>

        <div>
          <Link to={`/app/bien-dong?apartmentId=${id}`} className="sp-link-btn">
            Xem lịch sử biến động →
          </Link>
        </div>
      </div>

      <Toast toast={toast} />
    </>
  );
}
