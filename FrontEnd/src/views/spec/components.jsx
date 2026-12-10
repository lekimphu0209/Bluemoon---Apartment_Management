import React, { useEffect, useRef, useState } from 'react';
import './spec.css';

/* ---------- Page header ---------- */
export function PageHeader({ title, desc, children }) {
  return (
    <div className="sp-header sp-header-row">
      <div>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {children && <div className="sp-header-actions">{children}</div>}
    </div>
  );
}

/* ---------- Toast ---------- */
export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const show = (msg, err = false) => setToast({ msg, err });
  return [toast, show];
}

export function Toast({ toast }) {
  if (!toast) return null;
  return <div className={`sp-toast${toast.err ? ' err' : ''}`}>{toast.msg}</div>;
}

/* ---------- Alert ---------- */
export function Alert({ tone = 'danger', children }) {
  if (!children) return null;
  return <div className={`sp-alert ${tone}`}>{children}</div>;
}

/* ---------- Badge ---------- */
const BADGE_TONES = {
  ok: 'ok',
  warn: 'warn',
  danger: 'danger',
  info: 'info',
  muted: 'muted',
};
export function Badge({ tone = 'muted', children }) {
  return <span className={`sp-badge ${BADGE_TONES[tone] || 'muted'}`}>{children}</span>;
}

/* ---------- Toolbar: search + chip filters ---------- */
export function Toolbar({ search, onSearch, searchPlaceholder = 'Tìm kiếm…', children }) {
  return (
    <div className="sp-toolbar">
      <input
        className="sp-input sp-search"
        placeholder={searchPlaceholder}
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <div className="sp-chips">{children}</div>
    </div>
  );
}

export function ChipFilter({ options, value, onChange, allLabel = 'Tất cả' }) {
  const items = [{ value: '', label: allLabel }, ...options];
  return (
    <div className="sp-chip-group">
      {items.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`sp-chip${value === o.value ? ' active' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Table ---------- */
export function Table({ columns, data, selectable, selected, onToggle, onToggleAll, empty }) {
  const sel = selected || new Set();
  const allChecked =
    selectable && data.length > 0 && data.every((r) => sel.has(r.id));
  return (
    <div className="sp-table-wrap">
      <table className="sp-table">
        <thead>
          <tr>
            {selectable && (
              <th className="sp-col-check">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={(e) => onToggleAll(e.target.checked)}
                />
              </th>
            )}
            {columns.map((c) => (
              <th key={c.key} style={c.width ? { width: c.width } : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length + (selectable ? 1 : 0)} className="sp-td-empty">
                {empty || 'Không có dữ liệu.'}
              </td>
            </tr>
          )}
          {data.map((row) => (
            <tr key={row.id} className={selectable && sel.has(row.id) ? 'selected' : ''}>
              {selectable && (
                <td className="sp-col-check">
                  <input
                    type="checkbox"
                    checked={sel.has(row.id)}
                    onChange={() => onToggle(row.id)}
                  />
                </td>
              )}
              {columns.map((c) => (
                <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Pagination ---------- */
export function Pagination({ page, size, total, onPage }) {
  const totalPages = Math.max(1, Math.ceil(total / size));
  const from = total === 0 ? 0 : page * size + 1;
  const to = Math.min(total, (page + 1) * size);
  return (
    <div className="sp-pagination">
      <span className="sp-page-info">
        {from}–{to} / {total}
      </span>
      <div className="sp-page-btns">
        <button
          type="button"
          className="sp-btn secondary sp-btn-sm"
          disabled={page <= 0}
          onClick={() => onPage(page - 1)}
        >
          ← Trước
        </button>
        <span className="sp-page-num">
          {page + 1} / {totalPages}
        </span>
        <button
          type="button"
          className="sp-btn secondary sp-btn-sm"
          disabled={page >= totalPages - 1}
          onClick={() => onPage(page + 1)}
        >
          Sau →
        </button>
      </div>
    </div>
  );
}

/* ---------- Bulk action bar ---------- */
export function BulkBar({ count, children, onClear }) {
  if (!count) return null;
  return (
    <div className="sp-bulkbar">
      <span className="sp-bulk-count">Đã chọn {count} dòng</span>
      <div className="sp-bulk-actions">{children}</div>
      <button type="button" className="sp-link-btn" onClick={onClear}>
        Bỏ chọn
      </button>
    </div>
  );
}

/* ---------- Modal / Dialog ---------- */
export function Modal({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="sp-modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`sp-modal${wide ? ' wide' : ''}`} role="dialog" aria-modal="true" ref={ref}>
        <div className="sp-modal-head">
          <h3>{title}</h3>
          <button type="button" className="sp-modal-x" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        <div className="sp-modal-body">{children}</div>
        {footer && <div className="sp-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Confirm dialog ---------- */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Xác nhận', danger }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="sp-btn secondary" onClick={onClose}>
            Huỷ
          </button>
          <button
            type="button"
            className={`sp-btn${danger ? ' sp-btn-danger' : ''}`}
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p className="sp-confirm-msg">{message}</p>
    </Modal>
  );
}

/* ---------- Form field ---------- */
export function Field({ label, required, error, children, span }) {
  return (
    <label className={`sp-field${span ? ` span-${span}` : ''}`}>
      <span>
        {label}
        {required && <span className="req"> *</span>}
      </span>
      {children}
      {error && <span className="sp-field-error">{error}</span>}
    </label>
  );
}

/* ---------- Detail section ---------- */
export function Section({ title, desc, children, actions }) {
  return (
    <section className="sp-card sp-card-p">
      <div className="sp-section-head">
        <div>
          <h2>{title}</h2>
          {desc && <p>{desc}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/* ---------- Key-value grid ---------- */
export function KvGrid({ items }) {
  return (
    <dl className="sp-kv">
      {items.map((it) => (
        <div key={it.label} className="sp-kv-item">
          <dt>{it.label}</dt>
          <dd>{it.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- Link button ---------- */
export function LinkBtn({ onClick, children, danger }) {
  return (
    <button type="button" className={`sp-link-btn${danger ? ' danger' : ''}`} onClick={onClick}>
      {children}
    </button>
  );
}

/* ---------- Back link ---------- */
export function BackLink({ to, children = '← Quay lại' }) {
  return (
    <a className="sp-back" href={to} onClick={(e) => {
      e.preventDefault();
      window.history.back();
    }}>
      {children}
    </a>
  );
}
