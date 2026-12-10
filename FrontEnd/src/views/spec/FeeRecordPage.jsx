import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from 'services/apiConfig';
import {
  PageHeader, Toolbar, ChipFilter, Table, Pagination, BulkBar,
  Modal, Field, Toast, useToast, Alert, Badge, LinkBtn,
} from './components';
import {
  FEE_TYPE_LABELS, BILL_STATUS_LABELS, fmtVnd, fmtDate, fmtPeriod, periodOptions, currentPeriod,
} from './labels';
import './spec.css';

const SIZE = 10;
const MANUAL_TYPES = ['ELECTRICITY', 'WATER', 'INTERNET'];

const billBadge = (s) =>
  s === 'PAID' ? <Badge tone="ok">Đã thu</Badge> : <Badge tone="warn">Chưa thu</Badge>;

/* ============================ LIST PAGE ============================ */
export function FeeRecordPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ content: [], totalElements: 0 });
  const [feeTypes, setFeeTypes] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [aptInfo, setAptInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(() => new Set());
  const [detail, setDetail] = useState(null);       // record dang xem
  const [genOpen, setGenOpen] = useState(false);
  const [contribOpen, setContribOpen] = useState(false);
  const [bulkPaidDate, setBulkPaidDate] = useState('');
  const [toast, showToast] = useToast();

  const search = searchParams.get('search') || '';
  const feeTypeId = searchParams.get('khoanThu') || '';
  const period = searchParams.get('period') || '';
  const status = searchParams.get('status') || '';
  const apartmentId = searchParams.get('apartmentId') || '';
  const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  // Danh muc phu tro
  useEffect(() => {
    api.get('/fee-types?size=100').then((r) => setFeeTypes(r.data.content || [])).catch(() => {});
    api.get('/apartments?size=100').then((r) => setApartments(r.data.content || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!apartmentId) { setAptInfo(null); return; }
    api.get(`/apartments/${apartmentId}`).then((r) => setAptInfo(r.data)).catch(() => setAptInfo(null));
  }, [apartmentId]);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), size: String(SIZE) });
    if (search) params.set('search', search);
    if (feeTypeId) params.set('feeTypeId', feeTypeId);
    if (period) params.set('period', period);
    if (status) params.set('status', status);
    if (apartmentId) params.set('apartmentId', apartmentId);
    api.get(`/fee-records?${params}`)
      .then((r) => { setData(r.data); setError(''); })
      .catch(() => setError('Không tải được danh sách thu phí.'))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [search, feeTypeId, period, status, apartmentId, page]);

  const toggle = (id) => setSelected((s) => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const toggleAll = (checked) =>
    setSelected(checked ? new Set(data.content.filter(r => r.status === 'UNPAID').map((r) => r.id)) : new Set());

  const openDetail = async (id) => {
    try {
      const r = await api.get(`/fee-records/${id}`);
      setDetail(r.data);
    } catch { showToast('Không tải được bản ghi.', true); }
  };

  const collectBulk = async () => {
    if (!selected.size) return;
    try {
      const r = await api.post('/fee-records/collect-bulk', {
        ids: [...selected],
        paidDate: bulkPaidDate || null,
      });
      showToast(`Đã thu ${r.data.success} bản ghi${r.data.skipped ? `, bỏ qua ${r.data.skipped}` : ''}.`);
      setSelected(new Set());
      load();
    } catch (e) {
      showToast(e.response?.data?.message || 'Thu phí thất bại.', true);
    }
  };

  const columns = [
    { key: 'apartmentNumber', label: 'Căn hộ', render: (r) => <strong>{r.apartmentNumber}</strong> },
    { key: 'headName', label: 'Chủ hộ', render: (r) => r.headName || '—' },
    { key: 'feeTypeName', label: 'Khoản thu', render: (r) => (
      <span>{r.feeTypeName}{r.contribution && <Badge tone="info"> Đóng góp</Badge>}</span>
    ) },
    { key: 'period', label: 'Kỳ', render: (r) => fmtPeriod(r.period) },
    { key: 'amount', label: 'Số tiền', render: (r) => r.amount != null ? fmtVnd(r.amount) : <span className="sp-muted">Chưa nhập</span> },
    { key: 'status', label: 'Trạng thái', render: (r) => billBadge(r.status) },
    {
      key: 'actions', label: '', width: 150,
      render: (r) => (
        <span style={{ display: 'inline-flex', gap: 8 }}>
          <LinkBtn onClick={() => openDetail(r.id)}>Xem</LinkBtn>
          {r.status === 'UNPAID' && r.amount != null && (
            <LinkBtn onClick={async () => {
              try {
                await api.post(`/fee-records/${r.id}/collect`, { paidDate: new Date().toISOString().slice(0, 10) });
                showToast('Đã ghi nhận thu phí.');
                load();
              } catch (e) { showToast(e.response?.data?.message || 'Thu thất bại.', true); }
            }}>Thu</LinkBtn>
          )}
        </span>
      ),
    },
  ];

  const desc = apartmentId && aptInfo
    ? `Các khoản thu của căn hộ ${aptInfo.apartmentNumber}.`
    : 'Theo dõi và ghi nhận các khoản thu phí của cư dân.';

  return (
    <>
      <PageHeader title="Thu phí" desc={desc}>
        <button type="button" className="sp-btn secondary" onClick={() => setGenOpen(true)}>Lập danh sách thu</button>
        <button type="button" className="sp-btn" onClick={() => setContribOpen(true)}>Ghi nhận đóng góp</button>
      </PageHeader>

      <Toolbar search={search} onSearch={(v) => setParam('search', v)}
        searchPlaceholder="Tìm theo căn hộ / chủ hộ…">
        <select className="sp-input" style={{ width: 'auto', height: 38 }} value={feeTypeId}
          onChange={(e) => setParam('khoanThu', e.target.value)}>
          <option value="">Tất cả khoản thu</option>
          {feeTypes.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <select className="sp-input" style={{ width: 'auto', height: 38 }} value={period}
          onChange={(e) => setParam('period', e.target.value)}>
          <option value="">Tất cả kỳ</option>
          {periodOptions(18).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChipFilter
          options={[
            { value: 'UNPAID', label: 'Chưa thu' },
            { value: 'PAID', label: 'Đã thu' },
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
        empty={loading ? 'Đang tải…' : 'Không có bản ghi thu phí nào.'}
      />
      <Pagination page={page} size={SIZE} total={data.totalElements || 0}
        onPage={(p) => setParam('page', p === 0 ? '' : String(p))} />

      <BulkBar count={selected.size} onClear={() => setSelected(new Set())}>
        <input type="date" className="sp-input" style={{ width: 'auto', height: 34 }}
          value={bulkPaidDate} onChange={(e) => setBulkPaidDate(e.target.value)} title="Ngày thu" />
        <button type="button" className="sp-btn sp-btn-sm" onClick={collectBulk}>Thu phí đã chọn</button>
      </BulkBar>

      {/* Dialog chi tiet ban ghi */}
      <FeeRecordDetailDialog
        record={detail}
        onClose={() => setDetail(null)}
        onChanged={() => { setDetail(null); load(); }}
        showToast={showToast}
      />

      {/* Dialog lap danh sach thu */}
      <GenerateDialog
        open={genOpen}
        onClose={() => setGenOpen(false)}
        feeTypes={feeTypes}
        defaultPeriod={period || currentPeriod()}
        fixedApartmentId={apartmentId || null}
        onDone={() => { setGenOpen(false); load(); }}
        showToast={showToast}
      />

      {/* Dialog dong gop */}
      <ContributionDialog
        open={contribOpen}
        onClose={() => setContribOpen(false)}
        feeTypes={feeTypes}
        apartments={apartments}
        fixedApartmentId={apartmentId || null}
        onDone={() => { setContribOpen(false); load(); }}
        showToast={showToast}
      />

      <Toast toast={toast} />
    </>
  );
}

/* ============================ DETAIL DIALOG ============================ */
function FeeRecordDetailDialog({ record, onClose, onChanged, showToast }) {
  const [paidDate, setPaidDate] = useState('');
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (record) {
      setPaidDate(new Date().toISOString().slice(0, 10));
      setNote('');
      setAmount(record.amount != null ? String(record.amount) : '');
      setErr('');
    }
  }, [record]);

  if (!record) return null;
  const isManual = MANUAL_TYPES.includes(record.feeTypeType);
  const needAmount = record.amount == null;

  const saveAmount = async () => {
    setBusy(true); setErr('');
    try {
      await api.put(`/fee-records/${record.id}/amount`, { amount: Number(amount), note: note || null });
      showToast('Đã lưu số tiền.');
      onChanged();
    } catch (e) {
      setErr(e.response?.data?.message || 'Không thể lưu số tiền.');
    } finally { setBusy(false); }
  };

  const collect = async () => {
    setBusy(true); setErr('');
    try {
      await api.post(`/fee-records/${record.id}/collect`, { paidDate, note: note || null });
      showToast('Đã ghi nhận thu phí.');
      onChanged();
    } catch (e) {
      setErr(e.response?.data?.message || 'Thu phí thất bại.');
    } finally { setBusy(false); }
  };

  const uncollect = async () => {
    setBusy(true); setErr('');
    try {
      await api.post(`/fee-records/${record.id}/uncollect`);
      showToast('Đã hủy thu.');
      onChanged();
    } catch (e) {
      setErr(e.response?.data?.message || 'Không thể hủy thu.');
    } finally { setBusy(false); }
  };

  return (
    <Modal open={!!record} onClose={onClose} title="Thông tin thu phí" wide
      footer={
        <>
          <button type="button" className="sp-btn secondary" onClick={onClose}>Đóng</button>
          {record.status === 'UNPAID' && (
            <button type="button" className="sp-btn" disabled={busy || (needAmount && record.amount == null && !amount)} onClick={collect}>
              Thu phí
            </button>
          )}
          {record.status === 'PAID' && !record.contribution && (
            <button type="button" className="sp-btn secondary" disabled={busy} onClick={uncollect}>
              Huỷ thu
            </button>
          )}
        </>
      }>
      <div className="sp-form-grid">
        <Field label="Căn hộ"><div className="sp-static">{record.apartmentNumber}</div></Field>
        <Field label="Chủ hộ"><div className="sp-static">{record.headName || '—'}</div></Field>
        <Field label="Khoản thu"><div className="sp-static">{record.feeTypeName}</div></Field>
        <Field label="Kỳ"><div className="sp-static">{fmtPeriod(record.period)}</div></Field>
        <Field label="Trạng thái"><div className="sp-static">{BILL_STATUS_LABELS[record.status]}</div></Field>
        <Field label="Ngày thu"><div className="sp-static">{fmtDate(record.paidDate)}</div></Field>
        {record.collectedByName && <Field label="Người thu"><div className="sp-static">{record.collectedByName}</div></Field>}
        {record.note && <Field label="Ghi chú" span={2}><div className="sp-static">{record.note}</div></Field>}
      </div>

      {record.status === 'UNPAID' && needAmount && (
        <>
          <hr className="sp-divider" />
          <Alert tone="info">
            {isManual ? 'Khoản này nhập số tiền theo chỉ số thực tế (điện/nước/internet).' : 'Bản ghi chưa có số tiền — vui lòng nhập trước khi thu.'}
          </Alert>
          <div className="sp-inline-form">
            <Field label="Số tiền (đ)" required>
              <input className="sp-input" type="number" min="1" value={amount}
                onChange={(e) => setAmount(e.target.value)} placeholder="VD: 450000" />
            </Field>
            <button type="button" className="sp-btn secondary" disabled={busy || !amount} onClick={saveAmount}>
              Lưu số tiền
            </button>
          </div>
        </>
      )}

      {record.status === 'UNPAID' && (
        <>
          <hr className="sp-divider" />
          <div className="sp-inline-form">
            <Field label="Ngày thu" required>
              <input className="sp-input" type="date" value={paidDate} onChange={(e) => setPaidDate(e.target.value)} />
            </Field>
            <Field label="Ghi chú">
              <input className="sp-input" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
        </>
      )}
      {err && <Alert>{err}</Alert>}
    </Modal>
  );
}

/* ============================ GENERATE DIALOG ============================ */
function GenerateDialog({ open, onClose, feeTypes, defaultPeriod, fixedApartmentId, onDone, showToast }) {
  const [period, setPeriod] = useState(defaultPeriod);
  const [checked, setChecked] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);

  const generatable = useMemo(() => feeTypes.filter((f) =>
    f.status === 'ACTIVE' && f.mandatory !== false && f.type !== 'DONATION'
  ), [feeTypes]);

  useEffect(() => {
    if (open) {
      setPeriod(defaultPeriod);
      setChecked(new Set(generatable.map((f) => f.id)));
      setErr(''); setResult(null);
    }
  }, [open]);

  const toggle = (id) => setChecked((s) => {
    const n = new Set(s);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!period) { setErr('Chọn kỳ thu.'); return; }
    if (!checked.size) { setErr('Chọn ít nhất một khoản thu.'); return; }
    setBusy(true); setErr('');
    try {
      const r = await api.post('/fee-records/generate', { period, feeTypeIds: [...checked] });
      setResult(r.data);
      showToast(r.data.message);
    } catch (e2) {
      setErr(e2.response?.data?.message || 'Tạo danh sách thu thất bại.');
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Lập danh sách thu" wide
      footer={
        <>
          <button type="button" className="sp-btn secondary" onClick={onClose}>Đóng</button>
          {!result && (
            <button type="submit" form="gen-form" className="sp-btn" disabled={busy}>
              {busy ? 'Đang tạo…' : 'Tạo danh sách'}
            </button>
          )}
          {result && <button type="button" className="sp-btn" onClick={onDone}>Xong</button>}
        </>
      }>
      {result ? (
        <Alert tone="success">{result.message} (Tạo mới: {result.created}, Bỏ qua: {result.skipped})</Alert>
      ) : (
        <form id="gen-form" onSubmit={submit}>
          <Field label="Kỳ thu" required>
            <input className="sp-input" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
          </Field>
          <Field label="Khoản thu áp dụng" required>
            <div style={{ display: 'grid', gap: 8, maxHeight: 280, overflowY: 'auto' }}>
              {generatable.map((f) => (
                <label key={f.id} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
                  <input type="checkbox" checked={checked.has(f.id)} onChange={() => toggle(f.id)} />
                  <span>{f.name} <span className="sp-muted">({FEE_TYPE_LABELS[f.type]})</span></span>
                </label>
              ))}
              {generatable.length === 0 && <span className="sp-muted">Không có khoản thu hợp lệ.</span>}
            </div>
          </Field>
          {fixedApartmentId && <Alert tone="info">Danh sách sẽ được tạo cho tất cả căn hộ đang ở (không chỉ căn hộ đang xem).</Alert>}
          {err && <Alert>{err}</Alert>}
        </form>
      )}
    </Modal>
  );
}

/* ============================ CONTRIBUTION DIALOG ============================ */
function ContributionDialog({ open, onClose, feeTypes, apartments, fixedApartmentId, onDone, showToast }) {
  const [form, setForm] = useState({ apartmentId: '', feeTypeId: '', amount: '', paidDate: '', note: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const donations = useMemo(() => feeTypes.filter((f) => f.type === 'DONATION' && f.status === 'ACTIVE'), [feeTypes]);

  useEffect(() => {
    if (open) {
      setForm({
        apartmentId: fixedApartmentId || '',
        feeTypeId: donations[0]?.id ? String(donations[0].id) : '',
        amount: '', paidDate: new Date().toISOString().slice(0, 10), note: '',
      });
      setErrors({}); setFormError('');
    }
  }, [open]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const errs = {};
    if (!form.apartmentId) errs.apartmentId = 'Chọn căn hộ.';
    if (!form.feeTypeId) errs.feeTypeId = 'Chọn khoản đóng góp.';
    if (!form.amount || Number(form.amount) <= 0) errs.amount = 'Số tiền phải lớn hơn 0.';
    if (!form.paidDate) errs.paidDate = 'Chọn ngày thu.';
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    setBusy(true);
    try {
      await api.post('/fee-records/contributions', {
        apartmentId: Number(form.apartmentId),
        feeTypeId: Number(form.feeTypeId),
        amount: Number(form.amount),
        paidDate: form.paidDate,
        note: form.note || null,
      });
      showToast('Đã ghi nhận đóng góp.');
      onDone();
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFormError(data?.message || 'Không thể ghi nhận đóng góp.');
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Ghi nhận đóng góp"
      footer={
        <>
          <button type="button" className="sp-btn secondary" onClick={onClose}>Huỷ</button>
          <button type="submit" form="contrib-form" className="sp-btn" disabled={busy}>
            {busy ? 'Đang lưu…' : 'Ghi nhận'}
          </button>
        </>
      }>
      <form id="contrib-form" onSubmit={submit}>
        <div className="sp-form-grid">
          <Field label="Căn hộ" required error={errors.apartmentId}>
            <select className="sp-input" value={form.apartmentId} onChange={(e) => set('apartmentId', e.target.value)} disabled={!!fixedApartmentId}>
              <option value="">— Chọn căn hộ —</option>
              {apartments.map((a) => <option key={a.id} value={a.id}>{a.apartmentNumber}</option>)}
            </select>
          </Field>
          <Field label="Khoản đóng góp" required error={errors.feeTypeId}>
            <select className="sp-input" value={form.feeTypeId} onChange={(e) => set('feeTypeId', e.target.value)}>
              <option value="">— Chọn khoản —</option>
              {donations.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </Field>
          <Field label="Số tiền (đ)" required error={errors.amount}>
            <input className="sp-input" type="number" min="1" step="1000" value={form.amount}
              onChange={(e) => set('amount', e.target.value)} placeholder="VD: 500000" />
          </Field>
          <Field label="Ngày thu" required error={errors.paidDate}>
            <input className="sp-input" type="date" value={form.paidDate} onChange={(e) => set('paidDate', e.target.value)} />
          </Field>
          <Field label="Ghi chú" span={2}>
            <input className="sp-input" value={form.note} onChange={(e) => set('note', e.target.value)} />
          </Field>
        </div>
        {formError && <Alert>{formError}</Alert>}
      </form>
    </Modal>
  );
}
