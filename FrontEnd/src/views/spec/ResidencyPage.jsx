import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from 'services/apiConfig';
import {
  PageHeader, Toolbar, ChipFilter, Table, Pagination,
  ConfirmDialog, Toast, useToast, Alert, Badge, LinkBtn,
} from './components';
import { EventDialog, eventBadge } from './ResidentPages';
import { EVENT_TYPE_OPTIONS, EVENT_TYPE_LABELS, fmtDate } from './labels';
import './spec.css';

const SIZE = 10;

export default function ResidencyPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState({ content: [], totalElements: 0 });
  const [apartments, setApartments] = useState([]);
  const [aptInfo, setAptInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [eventOpen, setEventOpen] = useState(false);
  const [editing, setEditing] = useState(null);   // event dang sua
  const [deleting, setDeleting] = useState(null);  // event dang xoa
  const [toast, showToast] = useToast();

  const search = searchParams.get('search') || '';
  const type = searchParams.get('type') || '';
  const apartmentId = searchParams.get('apartmentId') || '';
  const fromDate = searchParams.get('from') || '';
  const toDate = searchParams.get('to') || '';
  const page = Math.max(0, parseInt(searchParams.get('page') || '0', 10) || 0);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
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
    if (type) params.set('type', type);
    if (apartmentId) params.set('apartmentId', apartmentId);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);
    api.get(`/residency-events?${params}`)
      .then((r) => { setData(r.data); setError(''); })
      .catch(() => setError('Không tải được danh sách biến động.'))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [search, type, apartmentId, fromDate, toDate, page]);

  const doDelete = async () => {
    try {
      await api.delete(`/residency-events/${deleting.id}`);
      showToast('Đã xóa biến động.');
      setDeleting(null);
      load();
    } catch (e) {
      showToast(e.response?.data?.message || 'Không thể xóa biến động.', true);
      setDeleting(null);
    }
  };

  const columns = [
    { key: 'eventDate', label: 'Ngày', render: (r) => fmtDate(r.eventDate) },
    { key: 'residentName', label: 'Người dân', render: (r) => <strong>{r.residentName}</strong> },
    { key: 'apartmentNumber', label: 'Căn hộ', render: (r) => r.apartmentNumber },
    {
      key: 'type', label: 'Loại',
      render: (r) => (
        <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
          {eventBadge(r.type)}
          {r.fromDate && <span className="sp-muted">{fmtDate(r.fromDate)}→{fmtDate(r.toDate)}</span>}
        </span>
      ),
    },
    {
      key: 'note', label: 'Ghi chú',
      render: (r) => (
        <span>
          {r.destination && <span className="sp-muted">Đến: {r.destination} </span>}
          {r.note || ''}
          {!r.destination && !r.note && '—'}
        </span>
      ),
    },
    {
      key: 'actions', label: '', width: 110,
      render: (r) => r.latest ? (
        <span style={{ display: 'inline-flex', gap: 8 }}>
          <LinkBtn onClick={() => setEditing(r)}>Sửa</LinkBtn>
          <LinkBtn danger onClick={() => setDeleting(r)}>Xoá</LinkBtn>
        </span>
      ) : <span className="sp-muted">—</span>,
    },
  ];

  const desc = apartmentId && aptInfo
    ? `Biến động cư trú của căn hộ ${aptInfo.apartmentNumber}.`
    : 'Theo dõi biến động nhân khẩu: chuyển vào/đi, tạm trú, tạm vắng.';

  return (
    <>
      <PageHeader title="Biến động" desc={desc}>
        <button type="button" className="sp-btn" onClick={() => setEventOpen(true)}>+ Ghi nhận biến động</button>
      </PageHeader>

      <Toolbar search={search} onSearch={(v) => setParam('search', v)}
        searchPlaceholder="Tìm theo tên người dân…">
        <select className="sp-input" style={{ width: 'auto', height: 38 }} value={apartmentId}
          onChange={(e) => setParam('apartmentId', e.target.value)}>
          <option value="">Tất cả căn hộ</option>
          {apartments.map((a) => <option key={a.id} value={a.id}>{a.apartmentNumber}</option>)}
        </select>
        <ChipFilter options={EVENT_TYPE_OPTIONS} value={type} onChange={(v) => setParam('type', v)} />
        <input type="date" className="sp-input" style={{ width: 'auto', height: 38 }}
          value={fromDate} onChange={(e) => setParam('from', e.target.value)} title="Từ ngày" />
        <span className="sp-muted">→</span>
        <input type="date" className="sp-input" style={{ width: 'auto', height: 38 }}
          value={toDate} onChange={(e) => setParam('to', e.target.value)} title="Đến ngày" />
      </Toolbar>

      {error && <Alert>{error}</Alert>}

      <Table
        columns={columns}
        data={loading ? [] : data.content}
        empty={loading ? 'Đang tải…' : 'Không có biến động nào.'}
      />
      <Pagination page={page} size={SIZE} total={data.totalElements || 0}
        onPage={(p) => setParam('page', p === 0 ? '' : String(p))} />

      {/* Tao moi */}
      <EventDialog open={eventOpen} onClose={() => setEventOpen(false)}
        onSaved={() => { setEventOpen(false); load(); showToast('Đã ghi nhận biến động.'); }} />

      {/* Sua: dung lai EventDialog voi du lieu co san */}
      <EventDialog
        open={!!editing}
        onClose={() => setEditing(null)}
        fixedResident={editing ? { id: editing.residentId, fullName: editing.residentName, apartmentId: editing.apartmentId } : null}
        initial={editing}
        onSaved={() => { setEditing(null); load(); showToast('Đã cập nhật biến động.'); }}
      />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        title="Xóa biến động"
        message={`Xóa sự kiện "${deleting ? EVENT_TYPE_LABELS[deleting.type] : ''}" của ${deleting?.residentName}? Trạng thái cư trú sẽ được tính lại.`}
        confirmLabel="Xóa"
        danger
      />
      <Toast toast={toast} />
    </>
  );
}
