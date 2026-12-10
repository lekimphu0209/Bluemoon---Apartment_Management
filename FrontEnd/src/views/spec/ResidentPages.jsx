import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from 'services/apiConfig';
import {
  PageHeader, Toolbar, ChipFilter, Table, Pagination, BulkBar,
  ConfirmDialog, Field, Section, KvGrid, LinkBtn, Toast, useToast, Alert, Badge,
  Modal,
} from './components';
import {
  RESIDENT_STATUS_LABELS, RESIDENT_STATUS_OPTIONS, RELATIONSHIP_LABELS, RELATIONSHIP_OPTIONS,
  EVENT_TYPE_LABELS, EVENT_TYPE_OPTIONS, APARTMENT_STATUS_LABELS,
  fmtDate,
} from './labels';
import './spec.css';

const SIZE = 10;

export const resStatusBadge = (s) => {
  const tone = { LIVING: 'ok', TEMP_RESIDENCE: 'warn', TEMP_ABSENCE: 'warn', MOVED_OUT: 'muted' }[s] || 'muted';
  return <Badge tone={tone}>{RESIDENT_STATUS_LABELS[s] || s}</Badge>;
};

export const eventBadge = (t) => {
  const tone = { MOVE_IN: 'ok', MOVE_OUT: 'danger', TEMP_RESIDENCE: 'warn', TEMP_ABSENCE: 'warn', INFO_CHANGE: 'info' }[t] || 'muted';
  return <Badge tone={tone}>{EVENT_TYPE_LABELS[t] || t}</Badge>;
};

/* ============================ LIST ============================ */
export function ResidentListPage() {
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
  const apartmentId = searchParams.get('apartmentId') || '';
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
      if (apartmentId) params.set('apartmentId', apartmentId);
      api.get(`/residents?${params}`)
        .then((r) => { setData(r.data); setError(''); })
        .catch(() => setError('Không tải được danh sách người dân.'))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [search, status, apartmentId, page]);

  const toggle = (id) => setSelected((s) => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const toggleAll = (checked) =>
    setSelected(checked ? new Set(data.content.map((r) => r.id)) : new Set());

  const doBulkDelete = async () => {
    try {
      const r = await api.post('/residents/bulk-delete', { ids: [...selected] });
      setBulkResult(r.data);
      setSelected(new Set());
      const params = new URLSearchParams({ page: '0', size: String(SIZE) });
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (apartmentId) params.set('apartmentId', apartmentId);
      const list = await api.get(`/residents?${params}`);
      setData(list.data);
    } catch (e) {
      showToast(e.response?.data?.message || 'Xóa thất bại.', true);
    }
  };

  const columns = [
    { key: 'fullName', label: 'Họ tên', render: (r) => <strong>{r.fullName}</strong> },
    { key: 'idCard', label: 'CCCD', render: (r) => r.idCard || '—' },
    { key: 'apartmentNumber', label: 'Căn hộ', render: (r) => r.apartmentNumber || '—' },
    { key: 'relationship', label: 'Quan hệ', render: (r) => RELATIONSHIP_LABELS[r.relationship] || r.relationship },
    { key: 'status', label: 'Tình trạng cư trú', render: (r) => resStatusBadge(r.status) },
    {
      key: 'actions', label: '', width: 90,
      render: (r) => <LinkBtn onClick={() => navigate(`/app/nguoi-dan/${r.id}`)}>Xem</LinkBtn>,
    },
  ];

  return (
    <>
      <PageHeader title="Người dân" desc="Quản lý nhân khẩu và tình trạng cư trú.">
        <Link to="/app/nguoi-dan/tao" className="sp-btn">+ Thêm người dân</Link>
      </PageHeader>

      <Toolbar search={search} onSearch={(v) => setParam('search', v)}
        searchPlaceholder="Tìm theo tên / CCCD / SĐT…">
        <ChipFilter options={RESIDENT_STATUS_OPTIONS} value={status} onChange={(v) => setParam('status', v)} />
      </Toolbar>

      {error && <Alert>{error}</Alert>}

      <Table
        columns={columns}
        data={loading ? [] : data.content}
        selectable
        selected={selected}
        onToggle={toggle}
        onToggleAll={toggleAll}
        empty={loading ? 'Đang tải…' : 'Không có người dân nào.'}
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
        title="Xóa người dân"
        message={`Xóa ${selected.size} người dân đã chọn? Người dân đã có lịch sử cư trú hoặc là chủ hộ còn thành viên sẽ không xóa được — hãy ghi nhận Chuyển đi thay thế.`}
        confirmLabel="Xóa"
        danger
      />

      <ConfirmDialog
        open={!!bulkResult}
        onClose={() => setBulkResult(null)}
        onConfirm={() => setBulkResult(null)}
        title="Kết quả xóa"
        message={`Đã xóa ${bulkResult?.success || 0} người dân.${bulkResult?.failed ? ` ${bulkResult.failed} người không xóa được.` : ''}`}
        confirmLabel="Đóng"
      />
      <Toast toast={toast} />
    </>
  );
}

/* ============================ FORM ============================ */
export function ResidentFormPage() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');
  const [toast, showToast] = useToast();
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [apartments, setApartments] = useState([]);

  const [form, setForm] = useState({
    fullName: '', birthDate: '', gender: '', idCard: '', phone: '', email: '',
    apartmentId: '', relationship: 'OTHER',
  });

  useEffect(() => {
    api.get('/apartments?size=100')
      .then((r) => setApartments(r.data.content || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/residents/${id}`)
      .then((r) => {
        const d = r.data;
        setForm({
          fullName: d.fullName || '', birthDate: d.birthDate || '', gender: d.gender || '',
          idCard: d.idCard || '', phone: d.phone || '', email: d.email || '',
          apartmentId: d.apartmentId || '', relationship: d.relationship || 'OTHER',
        });
      })
      .catch(() => setFormError('Không tải được hồ sơ.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const backTo = returnTo || '/app/nguoi-dan';

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ và tên.';
    if (!form.idCard.trim()) errs.idCard = 'Vui lòng nhập CCCD.';
    if (!isEdit && !form.apartmentId) errs.apartmentId = 'Vui lòng chọn căn hộ.';
    if (!form.relationship) errs.relationship = 'Vui lòng chọn quan hệ.';
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) errs.email = 'Email không đúng định dạng.';
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    const payload = {
      fullName: form.fullName.trim(),
      birthDate: form.birthDate || null,
      gender: form.gender || null,
      idCard: form.idCard.trim(),
      phone: form.phone || null,
      email: form.email || null,
      relationship: form.relationship,
      ...(isEdit ? {} : { apartmentId: Number(form.apartmentId) }),
    };

    setSaving(true);
    try {
      if (isEdit) await api.put(`/residents/${id}`, payload);
      else await api.post('/residents', payload);
      showToast(isEdit ? 'Đã cập nhật hồ sơ.' : 'Đã thêm người dân mới.');
      setTimeout(() => navigate(backTo), 600);
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(data?.message || 'Không thể lưu hồ sơ.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="sp-empty"><div className="t">Đang tải…</div></div>;

  return (
    <>
      <Link to={backTo} className="sp-back">← Quay lại</Link>
      <PageHeader title={isEdit ? 'Sửa hồ sơ người dân' : 'Thêm người dân'}
        desc={isEdit ? 'Cập nhật thông tin cá nhân và quan hệ.' : 'Khai báo nhân khẩu mới (tự ghi nhận Chuyển vào).'} />

      <form onSubmit={submit} className="sp-card sp-card-p" style={{ maxWidth: 860 }}>
        <div className="sp-form-grid">
          <Field label="Họ và tên" required error={errors.fullName}>
            <input className="sp-input" value={form.fullName} onChange={(e) => set('fullName', e.target.value)} />
          </Field>
          <Field label="CCCD" required error={errors.idCard}>
            <input className="sp-input" value={form.idCard} onChange={(e) => set('idCard', e.target.value)} />
          </Field>
          <Field label="Ngày sinh" error={errors.birthDate}>
            <input className="sp-input" type="date" value={form.birthDate} onChange={(e) => set('birthDate', e.target.value)} />
          </Field>
          <Field label="Giới tính">
            <select className="sp-input" value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="">—</option>
              <option value="Nam">Nam</option>
              <option value="Nữ">Nữ</option>
            </select>
          </Field>
          <Field label="Số điện thoại" error={errors.phone}>
            <input className="sp-input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input className="sp-input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
          </Field>
          <Field label="Căn hộ" required={!isEdit} error={errors.apartmentId}>
            {isEdit ? (
              <div className="sp-static">{form.apartmentNumber || apartments.find(a => a.id === Number(form.apartmentId))?.apartmentNumber || '—'}</div>
            ) : (
              <select className="sp-input" value={form.apartmentId} onChange={(e) => set('apartmentId', e.target.value)}>
                <option value="">— Chọn căn hộ —</option>
                {apartments.map((a) => (
                  <option key={a.id} value={a.id}>{a.apartmentNumber} (Tầng {a.floor})</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Quan hệ với chủ hộ" required error={errors.relationship}>
            <select className="sp-input" value={form.relationship} onChange={(e) => set('relationship', e.target.value)}>
              {RELATIONSHIP_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
        </div>
        {formError && <Alert>{formError}</Alert>}
        <div className="sp-form-actions">
          <button type="button" className="sp-btn secondary" onClick={() => navigate(backTo)}>Huỷ</button>
          <button type="submit" className="sp-btn" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu'}</button>
        </div>
      </form>
      <Toast toast={toast} />
    </>
  );
}

/* ============================ DETAIL ============================ */
export function ResidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [resident, setResident] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [toast, showToast] = useToast();

  const load = () => {
    Promise.all([api.get(`/residents/${id}`), api.get(`/residents/${id}/events`)])
      .then(([r, e]) => { setResident(r.data); setEvents(e.data); })
      .catch(() => setError('Không tìm thấy người dân.'));
  };
  useEffect(load, [id]);

  const onEventSaved = () => { setEventOpen(false); load(); showToast('Đã ghi nhận biến động.'); };

  if (error) return <><Alert>{error}</Alert><Link to="/app/nguoi-dan" className="sp-back">← Quay lại</Link></>;
  if (!resident) return <div className="sp-empty"><div className="t">Đang tải…</div></div>;

  if (editing) return <ResidentFormPage key={`edit-${id}`} />;

  return (
    <>
      <Link to="/app/nguoi-dan" className="sp-back">← Quay lại danh sách</Link>
      <PageHeader title={resident.fullName} desc="Hồ sơ cá nhân và lịch sử biến động cư trú.">
        <button type="button" className="sp-btn" onClick={() => setEventOpen(true)}>+ Ghi nhận biến động</button>
        <button type="button" className="sp-btn secondary" onClick={() => setEditing(true)}>Sửa</button>
      </PageHeader>

      <div className="sp-detail">
        <Section title="Thông tin cá nhân & cư trú">
          <KvGrid items={[
            { label: 'Họ và tên', value: resident.fullName },
            { label: 'CCCD', value: resident.idCard || '—' },
            { label: 'Ngày sinh', value: fmtDate(resident.birthDate) },
            { label: 'Giới tính', value: resident.gender || '—' },
            { label: 'Số điện thoại', value: resident.phone || '—' },
            { label: 'Email', value: resident.email || '—' },
            { label: 'Căn hộ', value: resident.apartmentNumber ? (
              <LinkBtn onClick={() => navigate(`/app/can-ho/${resident.apartmentId}`)}>{resident.apartmentNumber}</LinkBtn>
            ) : '—' },
            { label: 'Quan hệ', value: RELATIONSHIP_LABELS[resident.relationship] || resident.relationship },
            { label: 'Tình trạng cư trú', value: resStatusBadge(resident.status) },
          ]} />
        </Section>

        <Section title="Lịch sử biến động" desc="Các sự kiện cư trú được ghi nhận của người này.">
          {events.length === 0 ? (
            <div className="sp-empty-inline">Chưa có biến động nào.</div>
          ) : (
            <ul className="sp-timeline">
              {events.map((ev) => (
                <li key={ev.id}>
                  <div className="sp-tl-type">{EVENT_TYPE_LABELS[ev.type] || ev.type}</div>
                  <div className="sp-tl-meta">
                    {fmtDate(ev.eventDate)}
                    {ev.fromDate && ` • ${fmtDate(ev.fromDate)} → ${fmtDate(ev.toDate)}`}
                    {ev.destination && ` • Đến: ${ev.destination}`}
                    {ev.createdByName && ` • bởi ${ev.createdByName}`}
                  </div>
                  {ev.note && <div className="sp-tl-note">{ev.note}</div>}
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <EventDialog
        open={eventOpen}
        onClose={() => setEventOpen(false)}
        fixedResident={{ id: resident.id, fullName: resident.fullName, apartmentId: resident.apartmentId }}
        onSaved={onEventSaved}
      />
      <Toast toast={toast} />
    </>
  );
}

/* ============================ EVENT DIALOG (dung chung) ============================ */
export function EventDialog({ open, onClose, fixedResident, initial, onSaved }) {
  const isEdit = !!initial;
  const [form, setForm] = useState({
    type: 'MOVE_IN', residentId: '', apartmentId: '', eventDate: '',
    fromDate: '', toDate: '', destination: '', note: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [residents, setResidents] = useState([]);
  const [apartments, setApartments] = useState([]);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        type: initial.type || 'MOVE_IN',
        residentId: String(initial.residentId || ''),
        apartmentId: initial.apartmentId ? String(initial.apartmentId) : '',
        eventDate: initial.eventDate || '',
        fromDate: initial.fromDate || '', toDate: initial.toDate || '',
        destination: initial.destination || '', note: initial.note || '',
      });
    } else {
      setForm({
        type: 'MOVE_IN',
        residentId: fixedResident ? String(fixedResident.id) : '',
        apartmentId: fixedResident?.apartmentId ? String(fixedResident.apartmentId) : '',
        eventDate: new Date().toISOString().slice(0, 10),
        fromDate: '', toDate: '', destination: '', note: '',
      });
    }
    setErrors({}); setFormError('');
    if (!fixedResident && !initial) {
      api.get('/residents?size=200').then((r) => setResidents(r.data.content || [])).catch(() => {});
      api.get('/apartments?size=100').then((r) => setApartments(r.data.content || [])).catch(() => {});
    }
  }, [open, fixedResident, initial]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const needRange = ['TEMP_RESIDENCE', 'TEMP_ABSENCE'].includes(form.type);
  const needDest = form.type === 'MOVE_OUT';
  const needNote = form.type === 'INFO_CHANGE';

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const errs = {};
    if (!fixedResident && !form.residentId) errs.residentId = 'Vui lòng chọn người dân.';
    if (!form.eventDate) errs.eventDate = 'Vui lòng chọn ngày xảy ra.';
    if (needRange) {
      if (!form.fromDate) errs.fromDate = 'Vui lòng chọn Từ ngày.';
      if (!form.toDate) errs.toDate = 'Vui lòng chọn Đến ngày.';
      if (form.fromDate && form.toDate && form.toDate < form.fromDate) errs.toDate = 'Đến ngày phải sau hoặc bằng Từ ngày.';
    }
    if (needDest && !form.destination.trim()) errs.destination = 'Vui lòng nhập nơi chuyển đến.';
    if (needNote && !form.note.trim()) errs.note = 'Vui lòng nhập nội dung thay đổi.';
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    const payload = {
      type: form.type,
      residentId: Number(form.residentId),
      apartmentId: form.apartmentId ? Number(form.apartmentId) : null,
      eventDate: form.eventDate,
      fromDate: needRange ? form.fromDate : null,
      toDate: needRange ? form.toDate : null,
      destination: needDest ? form.destination.trim() : null,
      note: form.note.trim() || null,
    };
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/residency-events/${initial.id}`, {
          type: form.type,
          residentId: Number(form.residentId),
          eventDate: form.eventDate,
          fromDate: needRange ? form.fromDate : null,
          toDate: needRange ? form.toDate : null,
          destination: needDest ? form.destination.trim() : null,
          note: form.note.trim() || null,
        });
      } else {
        await api.post('/residency-events', payload);
      }
      onSaved?.();
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(data?.message || 'Không thể ghi nhận biến động.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? 'Chỉnh sửa biến động' : 'Ghi nhận biến động'}
      footer={
        <>
          <button type="button" className="sp-btn secondary" onClick={onClose}>Huỷ</button>
          <button type="submit" form="event-form" className="sp-btn" disabled={saving}>
            {saving ? 'Đang lưu…' : 'Ghi nhận'}
          </button>
        </>
      }>
      <form id="event-form" onSubmit={submit}>
        <div className="sp-form-grid">
          {!fixedResident && (
            <Field label="Người dân" required error={errors.residentId} span={2}>
              <select className="sp-input" value={form.residentId} onChange={(e) => set('residentId', e.target.value)}>
                <option value="">— Chọn người dân —</option>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>{r.fullName} ({r.apartmentNumber || '—'})</option>
                ))}
              </select>
            </Field>
          )}
          {fixedResident && (
            <Field label="Người dân" span={2}>
              <div className="sp-static">{fixedResident.fullName}</div>
            </Field>
          )}
          <Field label="Loại biến động" required error={errors.type}>
            <select className="sp-input" value={form.type} disabled={isEdit}
              onChange={(e) => set('type', e.target.value)}>
              {EVENT_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {isEdit && <span className="sp-muted">Không thể đổi loại sự kiện.</span>}
          </Field>
          <Field label="Ngày xảy ra" required error={errors.eventDate}>
            <input className="sp-input" type="date" value={form.eventDate} onChange={(e) => set('eventDate', e.target.value)} />
          </Field>
          {form.type === 'MOVE_IN' && !fixedResident && !isEdit && (
            <Field label="Căn hộ (nếu chuyển đến căn khác)">
              <select className="sp-input" value={form.apartmentId} onChange={(e) => set('apartmentId', e.target.value)}>
                <option value="">— Căn hộ hiện tại —</option>
                {apartments.map((a) => (
                  <option key={a.id} value={a.id}>{a.apartmentNumber}</option>
                ))}
              </select>
            </Field>
          )}
          {needRange && (
            <>
              <Field label="Từ ngày" required error={errors.fromDate}>
                <input className="sp-input" type="date" value={form.fromDate} onChange={(e) => set('fromDate', e.target.value)} />
              </Field>
              <Field label="Đến ngày" required error={errors.toDate}>
                <input className="sp-input" type="date" value={form.toDate} onChange={(e) => set('toDate', e.target.value)} />
              </Field>
            </>
          )}
          {needDest && (
            <Field label="Nơi chuyển đến" required error={errors.destination} span={2}>
              <input className="sp-input" value={form.destination} onChange={(e) => set('destination', e.target.value)}
                placeholder="VD: Về quê, chuyển trọ…" />
            </Field>
          )}
          <Field label={needNote ? 'Nội dung thay đổi' : 'Ghi chú'} required={needNote} error={errors.note} span={2}>
            <input className="sp-input" value={form.note} onChange={(e) => set('note', e.target.value)} />
          </Field>
        </div>
        {formError && <Alert>{formError}</Alert>}
      </form>
    </Modal>
  );
}
