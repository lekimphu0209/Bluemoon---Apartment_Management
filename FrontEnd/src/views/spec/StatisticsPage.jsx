import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from 'services/apiConfig';
import {
  PageHeader, Table, Modal, Field, Toast, useToast, Alert, Badge,
} from './components';
import { FEE_TYPE_OPTIONS, fmtVnd, fmtPeriod, periodOptions } from './labels';
import './spec.css';

export default function StatisticsPage() {
  const [fromPeriod, setFromPeriod] = useState('');
  const [toPeriod, setToPeriod] = useState('');
  const [type, setType] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('csv');
  const [toast, showToast] = useToast();

  const periods = periodOptions(24);

  const load = (from, to, t) => {
    if (!from || !to) { setError('Chọn Từ kỳ và Đến kỳ.'); return; }
    if (from > to) { setError('Từ kỳ phải trước hoặc bằng Đến kỳ.'); return; }
    setLoading(true); setError('');
    const params = new URLSearchParams({ fromPeriod: from, toPeriod: to });
    if (t) params.set('type', t);
    api.get(`/statistics/fees?${params}`)
      .then((r) => setData(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Không tải được thống kê.'))
      .finally(() => setLoading(false));
  };

  // Mac dinh: 3 ky gan nhat
  useEffect(() => {
    const opts = periodOptions(3);
    const to = opts[0].value;
    const from = opts[opts.length - 1].value;
    setFromPeriod(from); setToPeriod(to);
    load(from, to, '');
  }, []);

  const apply = () => load(fromPeriod, toPeriod, type);

  const exportCsv = () => {
    if (!data) return;
    const header = ['Khoản thu', 'Số hộ phải đóng', 'Đã đóng', 'Chưa đóng', 'Tiền đã thu', 'Tiền chưa thu'];
    const lines = [header.join(',')];
    data.rows.forEach((r) => {
      lines.push([
        `"${r.feeTypeName}"`, r.expected, r.paid, r.unpaid,
        r.paidAmount ?? 0, r.unpaidAmount ?? 0,
      ].join(','));
    });
    lines.push(['TỔNG', data.total.expected, data.total.paid, data.total.unpaid,
      data.total.paidAmount ?? 0, data.total.unpaidAmount ?? 0].join(','));
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thong-ke-${fromPeriod}_${toPeriod}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setExportOpen(false);
    showToast('Đã xuất báo cáo CSV.');
  };

  const t = data?.total;

  return (
    <>
      <PageHeader title="Thống kê" desc="Tổng hợp tình hình thu phí theo khoản thu và kỳ.">
        <button type="button" className="sp-btn secondary" onClick={() => setExportOpen(true)} disabled={!data}>
          Xuất báo cáo
        </button>
      </PageHeader>

      <div className="sp-card sp-card-p" style={{ marginBottom: 20 }}>
        <div className="sp-inline-form">
          <Field label="Từ kỳ">
            <select className="sp-input" value={fromPeriod} onChange={(e) => setFromPeriod(e.target.value)}>
              {periods.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Đến kỳ">
            <select className="sp-input" value={toPeriod} onChange={(e) => setToPeriod(e.target.value)}>
              {periods.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <Field label="Khoản thu">
            <select className="sp-input" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Tất cả loại</option>
              {FEE_TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </Field>
          <button type="button" className="sp-btn" onClick={apply} disabled={loading}>
            {loading ? 'Đang tải…' : 'Áp dụng'}
          </button>
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      {t && (
        <div className="sp-stat-cards">
          <div className="sp-card sp-stat-card">
            <div className="lbl">Phải thu</div>
            <div className="val">{fmtVnd(t.paidAmount + t.unpaidAmount)}</div>
            <div className="sub">{t.expected} lượt thu</div>
          </div>
          <div className="sp-card sp-stat-card">
            <div className="lbl">Đã thu</div>
            <div className="val" style={{ color: 'var(--ok)' }}>{fmtVnd(t.paidAmount)}</div>
            <div className="sub">{t.paid} lượt</div>
          </div>
          <div className="sp-card sp-stat-card">
            <div className="lbl">Chưa thu</div>
            <div className="val" style={{ color: 'var(--warning)' }}>{fmtVnd(t.unpaidAmount)}</div>
            <div className="sub">{t.unpaid} lượt</div>
          </div>
        </div>
      )}

      <Table
        columns={[
          { key: 'feeTypeName', label: 'Khoản thu', render: (r) => <strong>{r.feeTypeName}</strong> },
          { key: 'expected', label: 'Số hộ phải đóng', render: (r) => r.expected },
          { key: 'paid', label: 'Đã đóng', render: (r) => r.paid },
          { key: 'unpaid', label: 'Chưa đóng', render: (r) => r.unpaid },
          { key: 'paidAmount', label: 'Tiền đã thu', render: (r) => fmtVnd(r.paidAmount) },
          { key: 'unpaidAmount', label: 'Tiền chưa thu', render: (r) => fmtVnd(r.unpaidAmount) },
          {
            key: 'a', label: '', width: 110,
            render: (r) => (
              <Link className="sp-link-btn" to={`/app/thu-phi?khoanThu=${r.feeTypeId}&period=${fromPeriod}`}>Xem chi tiết</Link>
            ),
          },
        ]}
        data={data?.rows || []}
        empty={loading ? 'Đang tải…' : 'Không có dữ liệu trong khoảng kỳ đã chọn.'}
      />

      {/* Xuat bao cao */}
      <Modal open={exportOpen} onClose={() => setExportOpen(false)} title="Xuất báo cáo"
        footer={
          <>
            <button type="button" className="sp-btn secondary" onClick={() => setExportOpen(false)}>Huỷ</button>
            <button type="button" className="sp-btn" onClick={exportCsv}>Tải xuống CSV</button>
          </>
        }>
        <div className="sp-form-grid">
          <Field label="Khoảng kỳ">
            <div className="sp-static">{fmtPeriod(fromPeriod)} → {fmtPeriod(toPeriod)}</div>
          </Field>
          <Field label="Định dạng">
            <select className="sp-input" value={exportFormat} onChange={(e) => setExportFormat(e.target.value)}>
              <option value="csv">CSV (Excel)</option>
            </select>
          </Field>
        </div>
        <p className="sp-muted" style={{ marginTop: 12 }}>
          Báo cáo gồm {data?.rows?.length || 0} khoản thu trong khoảng {fmtPeriod(fromPeriod)} – {fmtPeriod(toPeriod)}.
        </p>
      </Modal>

      <Toast toast={toast} />
    </>
  );
}
