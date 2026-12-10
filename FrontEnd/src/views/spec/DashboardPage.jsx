import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from 'services/apiConfig';
import { SpecUserContext } from './SpecLayout';
import { EVENT_TYPE_LABELS, FEE_TYPE_LABELS, fmtVnd, fmtDate, fmtPeriod } from './labels';
import './spec.css';

const eventBadge = (t) =>
  t === 'MOVE_IN' ? 'ok' : t === 'MOVE_OUT' ? 'danger' : t === 'TEMP_ABSENCE' ? 'warn' : 'info';

export default function DashboardPage() {
  const { user } = useContext(SpecUserContext);
  const [stats, setStats] = useState(null);
  const [recentPaid, setRecentPaid] = useState([]);
  const [recentEvents, setRecentEvents] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/dashboard/stats')
      .then((res) => setStats(res.data))
      .catch(() => setError('Không tải được dữ liệu thống kê.'));
    api.get('/fee-records?status=PAID&size=30')
      .then((res) => {
        const rows = (res.data.content || [])
          .slice()
          .sort((a, b) => String(b.paidDate || b.createdAt).localeCompare(String(a.paidDate || a.createdAt)));
        setRecentPaid(rows.slice(0, 6));
      })
      .catch(() => {});
    api.get('/residency-events?size=30')
      .then((res) => {
        const rows = (res.data.content || [])
          .slice()
          .sort((a, b) => String(b.eventDate || b.createdAt).localeCompare(String(a.eventDate || a.createdAt)));
        setRecentEvents(rows.slice(0, 6));
      })
      .catch(() => {});
  }, []);

  const cards = useMemo(() => {
    if (!stats) return [];
    return [
      { value: stats.apartmentCount, label: 'Tổng căn hộ', note: `${stats.occupiedCount} có người · ${stats.occupancyRate}%`, to: '/app/can-ho' },
      { value: `${stats.occupancyRate}%`, label: 'Tỷ lệ lấp đầy', note: 'Căn hộ có cư dân', to: '/app/can-ho?status=OCCUPIED' },
      { value: stats.residentCount, label: 'Người dân', note: `~${stats.avgResidentsPerApt} người/căn`, to: '/app/nguoi-dan' },
      { value: fmtVnd(stats.unpaidAmount), label: 'Chưa thu', note: `${stats.unpaidCount} phiếu`, to: '/app/thu-phi?status=UNPAID' },
      { value: fmtVnd(stats.paidAmount), label: 'Đã thu', note: `${stats.collectionRate}% tỷ lệ thu`, to: '/app/thu-phi?status=PAID' },
    ];
  }, [stats]);

  const periods = useMemo(() => {
    if (!stats || !stats.revenueByPeriod) return [];
    return stats.revenueByPeriod.slice(-6);
  }, [stats]);
  const maxPeriod = useMemo(() => {
    if (!periods.length) return 1;
    return Math.max(...periods.map((p) => Number(p.paidAmount) + Number(p.unpaidAmount)), 1);
  }, [periods]);

  const topTypes = useMemo(() => (stats?.topFeeTypes || []).slice(0, 6), [stats]);
  const maxTop = useMemo(() => (topTypes.length ? Number(topTypes[0].amount) : 1), [topTypes]);

  const quickActions = [
    { label: '+ Lập danh sách thu', to: '/app/thu-phi', primary: true },
    { label: '+ Thêm người dân', to: '/app/nguoi-dan/tao' },
    { label: '+ Thêm căn hộ', to: '/app/can-ho/tao' },
    { label: '+ Khoản thu', to: '/app/khoan-thu/tao' },
  ];

  return (
    <>
      <div className="sp-header-row" style={{ marginBottom: 24 }}>
        <div className="sp-header" style={{ marginBottom: 0 }}>
          <h1>Xin chào, {user?.fullName || user?.name || '—'}</h1>
          <p>Tình hình chung cư hôm nay.</p>
        </div>
        <div className="sp-header-actions">
          {quickActions.map((a) => (
            <Link key={a.label} to={a.to} className={`sp-btn ${a.primary ? '' : 'secondary'} sp-btn-sm`}>{a.label}</Link>
          ))}
        </div>
      </div>

      {error && <div className="sp-alert danger">{error}</div>}

      <div className="sp-dash-stats">
        {cards.map((it) => (
          <Link key={it.label} to={it.to} className="sp-stat">
            <div className="v" style={{ fontSize: String(it.value).length > 10 ? 20 : 30 }}>{it.value}</div>
            <div className="l">{it.label}</div>
            <div className="n">{it.note}</div>
          </Link>
        ))}
      </div>

      <div className="sp-dash-mid">
        <div className="sp-card sp-card-p">
          <div className="sp-section-head">
            <div>
              <h2>Doanh thu theo kỳ</h2>
              <p>Đã thu vs chưa thu 6 kỳ gần nhất</p>
            </div>
            <Link to="/app/thong-ke" className="sp-link-btn">Thống kê</Link>
          </div>
          {periods.length === 0 ? (
            <div className="sp-empty-inline">Chưa có dữ liệu.</div>
          ) : (
            <div className="sp-chart">
              {periods.map((p) => {
                const total = Number(p.paidAmount) + Number(p.unpaidAmount);
                const paidPct = total > 0 ? (Number(p.paidAmount) / total) * 100 : 0;
                return (
                  <div key={p.period} className="sp-chart-col" title={`${fmtPeriod(p.period)}: ${fmtVnd(p.paidAmount)} đã thu / ${fmtVnd(p.unpaidAmount)} chưa thu`}>
                    <div className="sp-chart-bar">
                      <div className="sp-chart-paid" style={{ height: `${(Number(p.paidAmount) / maxPeriod) * 100}%` }} />
                      <div className="sp-chart-unpaid" style={{ height: `${(Number(p.unpaidAmount) / maxPeriod) * 100}%` }} />
                    </div>
                    <div className="sp-chart-label">{p.period.slice(5, 7)}/{p.period.slice(2, 4)}</div>
                    <div className="sp-chart-pct">{Math.round(paidPct)}%</div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="sp-chart-legend">
            <span><i className="dot paid" /> Đã thu</span>
            <span><i className="dot unpaid" /> Chưa thu</span>
          </div>
        </div>

        <div className="sp-card sp-card-p">
          <div className="sp-section-head">
            <div>
              <h2>Top khoản thu</h2>
              <p>Theo số tiền đã thu</p>
            </div>
          </div>
          {topTypes.length === 0 ? (
            <div className="sp-empty-inline">Chưa có dữ liệu.</div>
          ) : (
            <div className="sp-toplist">
              {topTypes.map((t, i) => (
                <div key={t.type} className="sp-top-row">
                  <div className="sp-top-rank">{i + 1}</div>
                  <div className="sp-top-main">
                    <div className="sp-top-name">{FEE_TYPE_LABELS[t.type] || t.name}</div>
                    <div className="sp-top-bar"><div style={{ width: `${(Number(t.amount) / maxTop) * 100}%` }} /></div>
                  </div>
                  <div className="sp-top-amt">{fmtVnd(t.amount)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="sp-dash-grid">
        <div className="sp-card sp-card-p">
          <div className="sp-section-head">
            <div>
              <h2>Thu phí gần đây</h2>
              <p>Các khoản đã thu mới nhất</p>
            </div>
            <Link to="/app/thu-phi?status=PAID" className="sp-link-btn">Xem tất cả</Link>
          </div>
          {recentPaid.length === 0 ? (
            <div className="sp-empty-inline">Chưa có khoản thu nào.</div>
          ) : (
            <div className="sp-feed">
              {recentPaid.map((r) => (
                <div key={r.id} className="sp-feed-row">
                  <div className="sp-feed-ico ok">$</div>
                  <div className="sp-feed-main">
                    <div className="sp-feed-title">{r.feeTypeName} · {r.apartmentNumber}</div>
                    <div className="sp-feed-sub">{fmtPeriod(r.period)} · {fmtDate(r.paidDate)} · {r.collectedByName || '—'}</div>
                  </div>
                  <div className="sp-feed-amt">{fmtVnd(r.amount)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sp-card sp-card-p">
          <div className="sp-section-head">
            <div>
              <h2>Biến động gần đây</h2>
              <p>Nhân khẩu, tạm trú, tạm vắng</p>
            </div>
            <Link to="/app/bien-dong" className="sp-link-btn">Xem tất cả</Link>
          </div>
          {recentEvents.length === 0 ? (
            <div className="sp-empty-inline">Chưa có biến động nào.</div>
          ) : (
            <div className="sp-feed">
              {recentEvents.map((e) => (
                <div key={e.id} className="sp-feed-row">
                  <div className={`sp-feed-ico ${eventBadge(e.type)}`}>{(EVENT_TYPE_LABELS[e.type] || '•').slice(0, 1)}</div>
                  <div className="sp-feed-main">
                    <div className="sp-feed-title">{e.residentName} · {e.apartmentNumber}</div>
                    <div className="sp-feed-sub">{EVENT_TYPE_LABELS[e.type] || e.type} · {fmtDate(e.eventDate)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
