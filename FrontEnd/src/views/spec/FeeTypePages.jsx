import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from 'services/apiConfig';
import {
  PageHeader, Toolbar, ChipFilter, Table, Pagination, BulkBar,
  Modal, ConfirmDialog, Field, Section, KvGrid, LinkBtn, Toast, useToast, Alert, Badge,
} from './components';
import {
  FEE_TYPE_LABELS, FEE_TYPE_OPTIONS, FEE_TYPE_STATUS_LABELS, CALC_METHOD_LABELS,
  fmtVnd, fmtDate,
} from './labels';
import './spec.css';

const SIZE = 10;

const typeBadgeTone = (t) =>
  ({ SERVICE: 'info', MANAGEMENT: 'info', DONATION: 'warn', PARKING_MOTORBIKE: 'muted', PARKING_CAR: 'muted', ELECTRICITY: 'warn', WATER: 'warn', INTERNET: 'warn' }[t] || 'muted');

const statusBadge = (s) => (s === 'ACTIVE' ? <Badge tone="ok">Đang áp dụng</Badge> : <Badge tone="muted">Ngừng áp dụng</Badge>);

const rateLabel = (f) => {
  if (f.calcMethod === 'PER_AREA') return `${fmtVnd(f.rate)} /m²/tháng`;
  if (f.calcMethod === 'PER_VEHICLE') return `${fmtVnd(f.rate)} /xe/tháng`;
  if (f.calcMethod === 'VOLUNTARY') return f.suggestedAmount ? `Gợi ý ${fmtVnd(f.suggestedAmount)}` : 'Tự nguyện';
  return 'Nhập theo kỳ';
};

const cycleLabel = (f) => {
  if (f.calcMethod === 'VOLUNTARY') return 'Tự nguyện';
  if (f.calcMethod === 'MANUAL_PER_APARTMENT') return 'Theo kỳ';
  return 'Hàng tháng';
};

/* ============================ LIST ============================ */
export function FeeTypeListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);
  const [toast, showToast] = useToast();

  const search = searchParams.get('search') || '';
  const type = searchParams.get('type') || '';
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
      if (type) params.set('type', type);
      if (status) params.set('status', status);
      api.get(`/fee-types?${params}`)
        .then((r) => { setData(r.data); setError(''); })
        .catch(() => setError('Không tải được danh sách khoản thu.'))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search, type, status, page]);

  const toggle = (id) => setSelected((s) => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const toggleAll = (checked) =>
    setSelected(checked ? new Set(data.content.map((r) => r.id)) : new Set());

  const doBulkDelete = async () => {
    try {
      const r = await api.post('/fee-types/bulk-delete', { ids: [...selected] });
      setBulkResult(r.data);
      setSelected(new Set());
      // reload
      const params = new URLSearchParams({ page: '0', size: String(SIZE) });
      if (search) params.set('search', search);
      if (type) params.set('type', type);
      if (status) params.set('status', status);
      const list = await api.get(`/fee-types?${params}`);
      setData(list.data);
    } catch (e) {
      showToast(e.response?.data?.message || 'Xóa thất bại.', true);
    }
  };

  const columns = [
    { key: 'name', label: 'Tên', render: (r) => <strong>{r.name}</strong> },
    { key: 'type', label: 'Loại', render: (r) => <Badge tone={typeBadgeTone(r.type)}>{FEE_TYPE_LABELS[r.type] || r.type}</Badge> },
    { key: 'rate', label: 'Mức thu', render: (r) => rateLabel(r) },
    { key: 'cycle', label: 'Chu kỳ', render: (r) => cycleLabel(r) },
    { key: 'status', label: 'Trạng thái', render: (r) => statusBadge(r.status) },
    {
      key: 'actions', label: '', width: 90,
      render: (r) => <LinkBtn onClick={() => navigate(`/app/khoan-thu/${r.id}`)}>Xem</LinkBtn>,
    },
  ];

  return (
    <>
      <PageHeader title="Khoản thu" desc="Quản lý các khoản thu và đóng góp của chung cư.">
        <Link to="/app/khoan-thu/tao" className="sp-btn">+ Thêm khoản thu</Link>
      </PageHeader>

      <Toolbar
        search={search}
        onSearch={(v) => setParam('search', v)}
        searchPlaceholder="Tìm theo tên khoản thu…"
      >
        <ChipFilter
          options={FEE_TYPE_OPTIONS}
          value={type}
          onChange={(v) => setParam('type', v)}
        />
        <ChipFilter
          options={[
            { value: 'ACTIVE', label: 'Đang áp dụng' },
            { value: 'INACTIVE', label: 'Ngừng áp dụng' },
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
        empty={loading ? 'Đang tải…' : 'Không có khoản thu nào.'}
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
        title="Xóa khoản thu"
        message={`Bạn có chắc muốn xóa ${selected.size} khoản thu đã chọn? Các bản ghi Chưa thu liên quan sẽ bị xóa theo; khoản thu đã có bản ghi Đã thu sẽ được giữ lại và báo lỗi.`}
        confirmLabel="Xóa"
        danger
      />

      <Modal open={!!bulkResult} onClose={() => setBulkResult(null)} title="Kết quả xóa">
        {bulkResult && (
          <div>
            <Alert tone="success">Đã xóa {bulkResult.success} khoản thu.</Alert>
            {bulkResult.failed > 0 && (
              <>
                <Alert>{bulkResult.failed} khoản thu không xóa được:</Alert>
                <ul className="sp-confirm-msg" style={{ paddingLeft: 18 }}>
                  {bulkResult.failures.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              </>
            )}
          </div>
        )}
      </Modal>

      <Toast toast={toast} />
    </>
  );
}

/* ============================ FORM (create/edit) ============================ */
const RATE_HINTS = {
  SERVICE: 'Gợi ý 2.500 – 16.500 đ/m²/tháng',
  MANAGEMENT: 'Tối thiểu 7.000 đ/m²/tháng',
  PARKING_MOTORBIKE: 'Ví dụ: 70.000 đ/xe/tháng',
  PARKING_CAR: 'Ví dụ: 1.200.000 đ/xe/tháng',
};

export function FeeTypeFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [toast, showToast] = useToast();
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    name: '', type: 'SERVICE', rate: '', suggestedAmount: '',
    startDate: '', endDate: '', mandatory: true, status: 'ACTIVE', description: '',
  });

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/fee-types/${id}`)
      .then((r) => {
        const d = r.data;
        setForm({
          name: d.name || '', type: d.type || 'SERVICE',
          rate: d.rate ?? '', suggestedAmount: d.suggestedAmount ?? '',
          startDate: d.startDate || '', endDate: d.endDate || '',
          mandatory: d.mandatory !== false, status: d.status || 'ACTIVE',
          description: d.description || '',
        });
      })
      .catch(() => setFormError('Không tải được khoản thu.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const needsRate = ['SERVICE', 'MANAGEMENT', 'PARKING_MOTORBIKE', 'PARKING_CAR'].includes(form.type);
  const isDonation = form.type === 'DONATION';
  const isManual = ['ELECTRICITY', 'WATER', 'INTERNET'].includes(form.type);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const errs = {};
    if (!form.name.trim()) errs.name = 'Vui lòng nhập tên khoản thu.';
    if (needsRate && (!form.rate || Number(form.rate) <= 0)) errs.rate = 'Mức thu phải lớn hơn 0.';
    if (isDonation) {
      if (!form.startDate) errs.startDate = 'Vui lòng chọn ngày bắt đầu.';
      if (!form.endDate) errs.endDate = 'Vui lòng chọn ngày kết thúc.';
      if (form.startDate && form.endDate && form.endDate < form.startDate)
        errs.endDate = 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.';
    }
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    const payload = {
      name: form.name.trim(),
      type: form.type,
      rate: needsRate && form.rate !== '' ? Number(form.rate) : null,
      suggestedAmount: form.suggestedAmount !== '' ? Number(form.suggestedAmount) : null,
      startDate: form.startDate || null,
      endDate: form.endDate || null,
      mandatory: form.mandatory,
      status: form.status,
      description: form.description || null,
    };

    setSaving(true);
    try {
      if (isEdit) await api.put(`/fee-types/${id}`, payload);
      else await api.post('/fee-types', payload);
      showToast(isEdit ? 'Đã cập nhật khoản thu.' : 'Đã tạo khoản thu mới.');
      setTimeout(() => navigate('/app/khoan-thu'), 600);
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(data?.message || 'Không thể lưu khoản thu.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="sp-empty"><div className="t">Đang tải…</div></div>;

  return (
    <>
      <Link to="/app/khoan-thu" className="sp-back">← Quay lại danh sách</Link>
      <PageHeader
        title={isEdit ? 'Sửa khoản thu' : 'Thêm khoản thu'}
        desc={isEdit ? 'Cập nhật thông tin khoản thu.' : 'Khai báo một khoản thu mới cho chung cư.'}
      />

      <form onSubmit={submit} className="sp-card sp-card-p" style={{ maxWidth: 860 }}>
        <div className="sp-form-grid">
          <Field label="Tên khoản thu" required error={errors.name} span={2}>
            <input className="sp-input" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </Field>
          <Field label="Loại khoản thu" required error={errors.type}>
            <select className="sp-input" value={form.type} disabled={isEdit}
              onChange={(e) => set('type', e.target.value)}>
              {FEE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {isEdit && <span className="sp-muted">Không thể đổi loại sau khi tạo.</span>}
          </Field>

          {needsRate && (
            <Field label="Mức thu" required error={errors.rate}>
              <input className="sp-input" type="number" min="0" step="1000"
                placeholder="VD: 7000" value={form.rate}
                onChange={(e) => set('rate', e.target.value)} />
              {RATE_HINTS[form.type] && <span className="sp-muted">{RATE_HINTS[form.type]}</span>}
            </Field>
          )}

          {(isDonation || isManual) && (
            <Field label="Mức gợi ý (đ)" error={errors.suggestedAmount}>
              <input className="sp-input" type="number" min="0" step="1000"
                placeholder="Không bắt buộc" value={form.suggestedAmount}
                onChange={(e) => set('suggestedAmount', e.target.value)} />
            </Field>
          )}

          <Field label="Ngày bắt đầu" required={isDonation} error={errors.startDate}>
            <input className="sp-input" type="date" value={form.startDate}
              onChange={(e) => set('startDate', e.target.value)} />
          </Field>
          <Field label="Ngày kết thúc" required={isDonation} error={errors.endDate}>
            <input className="sp-input" type="date" value={form.endDate}
              onChange={(e) => set('endDate', e.target.value)} />
          </Field>

          <Field label="Trạng thái">
            <select className="sp-input" value={form.status} onChange={(e) => set('status', e.target.value)}>
              <option value="ACTIVE">Đang áp dụng</option>
              <option value="INACTIVE">Ngừng áp dụng</option>
            </select>
          </Field>
          <Field label="Bắt buộc">
            <select className="sp-input" value={form.mandatory ? '1' : '0'}
              onChange={(e) => set('mandatory', e.target.value === '1')}>
              <option value="1">Bắt buộc</option>
              <option value="0">Không bắt buộc</option>
            </select>
          </Field>

          <Field label="Mô tả" span={2}>
            <textarea className="sp-input" rows={3} style={{ height: 'auto', padding: '10px 12px' }}
              value={form.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
        </div>

        {formError && <Alert>{formError}</Alert>}

        <div className="sp-form-actions">
          <button type="button" className="sp-btn secondary" onClick={() => navigate('/app/khoan-thu')}>
            Huỷ
          </button>
          <button type="submit" className="sp-btn" disabled={saving}>
            {saving ? 'Đang lưu…' : 'Lưu'}
          </button>
        </div>
      </form>

      <Toast toast={toast} />
    </>
  );
}

/* ============================ DETAIL ============================ */
export function FeeTypeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, showToast] = useToast();

  const load = () => {
    api.get(`/fee-types/${id}`)
      .then((r) => setData(r.data))
      .catch(() => setError('Không tìm thấy khoản thu.'));
  };
  useEffect(load, [id]);

  const doDelete = async () => {
    try {
      await api.delete(`/fee-types/${id}`);
      showToast('Đã xóa khoản thu.');
      setTimeout(() => navigate('/app/khoan-thu'), 600);
    } catch (e) {
      showToast(e.response?.data?.message || 'Không thể xóa khoản thu.', true);
    }
  };

  if (error) return <><Alert>{error}</Alert><Link to="/app/khoan-thu" className="sp-back">← Quay lại</Link></>;
  if (!data) return <div className="sp-empty"><div className="t">Đang tải…</div></div>;

  if (editing) {
    return <FeeTypeFormPage key={`edit-${id}`} />;
  }

  return (
    <>
      <Link to="/app/khoan-thu" className="sp-back">← Quay lại danh sách</Link>
      <PageHeader title={data.name} desc="Thông tin khoản thu.">
        <Link to={`/app/thu-phi?khoanThu=${id}`} className="sp-btn secondary">Xem danh sách thu</Link>
        <button type="button" className="sp-btn" onClick={() => setEditing(true)}>Sửa</button>
        <button type="button" className="sp-btn sp-btn-danger" onClick={() => setConfirmDelete(true)}>Xóa</button>
      </PageHeader>

      <div className="sp-detail">
        <Section title="Thông tin chung">
          <KvGrid items={[
            { label: 'Tên khoản thu', value: data.name },
            { label: 'Loại', value: <Badge tone={typeBadgeTone(data.type)}>{FEE_TYPE_LABELS[data.type]}</Badge> },
            { label: 'Cách tính', value: CALC_METHOD_LABELS[data.calcMethod] || data.calcMethod },
            { label: 'Mức thu', value: rateLabel(data) },
            { label: 'Mức gợi ý', value: data.suggestedAmount ? fmtVnd(data.suggestedAmount) : '—' },
            { label: 'Bắt buộc', value: data.mandatory ? 'Bắt buộc' : 'Không bắt buộc' },
            { label: 'Trạng thái', value: statusBadge(data.status) },
            { label: 'Ngày áp dụng', value: data.startDate || data.endDate ? `${fmtDate(data.startDate)} → ${fmtDate(data.endDate)}` : 'Không giới hạn' },
            { label: 'Mô tả', value: data.description || '—' },
            { label: 'Bản ghi chưa thu', value: data.unpaidRecordCount ?? 0 },
          ]} />
        </Section>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={doDelete}
        title="Xóa khoản thu"
        message={`Xóa khoản thu "${data.name}"? Các bản ghi Chưa thu liên quan sẽ bị xóa theo. Nếu đã có bản ghi Đã thu, hệ thống sẽ từ chối.`}
        confirmLabel="Xóa"
        danger
      />
      <Toast toast={toast} />
    </>
  );
}
