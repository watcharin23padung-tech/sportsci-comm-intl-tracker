import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase';
import { useApp } from '../AppContext';
import { Cell, Input } from './Fields';
import { suggestKpis } from '../config';
import { CURRENT_FY, fyOf, qOf, todayISO } from '../util';
import { exportSheets } from '../exporter';

const LOOKUP_TABLES = ['staff', 'intl_agreements', 'intl_activities', 'kpis'];

export function useRows(table, order) {
  const [rows, setRows] = useState(null);
  const load = useCallback(async () => {
    let q = supabase.from(table).select('*');
    if (order) q = q.order(order[0], { ascending: order[1], nullsFirst: false });
    const { data, error } = await q;
    if (error) console.error(error);
    setRows(data || []);
  }, [table, order?.[0], order?.[1]]);
  useEffect(() => { load(); }, [load]);
  return [rows, load];
}

export default function DataTable({ cfg, extraFilter, rowClass }) {
  const { canWrite, refreshLookups, lookups, profile } = useApp();
  const [rows, load] = useRows(cfg.table, cfg.order);
  const [edit, setEdit] = useState(null);
  const [search, setSearch] = useState('');
  const [fy, setFy] = useState(cfg.dateField ? String(CURRENT_FY) : '');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const writable = cfg.unit === 'admin' ? profile?.role === 'admin' : canWrite(cfg.unit);
  const fmap = useMemo(() => Object.fromEntries(cfg.fields.map((f) => [f.k, f])), [cfg]);

  const filtered = useMemo(() => (rows || []).filter((r) => {
    if (extraFilter && !extraFilter(r)) return false;
    if (cfg.dateField && fy) { const d = r[cfg.dateField]; if (d && String(fyOf(d)) !== fy) return false; }
    if (cfg.dateField && q) { const d = r[cfg.dateField]; if (!d || String(qOf(d)) !== q) return false; }
    if (status && r[cfg.statusField] !== status) return false;
    if (search) {
      const s = search.toLowerCase();
      const hay = cfg.fields.filter((f) => ['text', 'textarea', 'select', 'multi'].includes(f.type))
        .map((f) => [].concat(r[f.k] ?? '').join(' ')).join(' ').toLowerCase();
      if (!hay.includes(s)) return false;
    }
    return true;
  }), [rows, fy, q, status, search, cfg, extraFilter]);

  async function save(rec) {
    for (const f of cfg.fields) if (f.required && (rec[f.k] == null || rec[f.k] === '')) return alert(`กรุณากรอก "${f.label}"`);
    const body = {};
    for (const f of cfg.fields) body[f.k] = rec[f.k] === '' ? null : rec[f.k];
    if (fmap.kpi_ids && !rec.id && !(body.kpi_ids || []).length) body.kpi_ids = suggestKpis(cfg.table, body, lookups.kpis);
    const res = rec.id
      ? await supabase.from(cfg.table).update(body).eq('id', rec.id)
      : await supabase.from(cfg.table).insert(body);
    if (res.error) return alert('บันทึกไม่สำเร็จ: ' + res.error.message);
    setEdit(null); await load();
    if (LOOKUP_TABLES.includes(cfg.table)) refreshLookups();
  }
  async function remove(rec) {
    if (!confirm('ลบรายการนี้? การลบไม่สามารถย้อนกลับได้')) return;
    const { error } = await supabase.from(cfg.table).delete().eq('id', rec.id);
    if (error) return alert('ลบไม่สำเร็จ: ' + error.message);
    setEdit(null); await load();
    if (LOOKUP_TABLES.includes(cfg.table)) refreshLookups();
  }
  function doExport() {
    const data = filtered.map((r) => Object.fromEntries(cfg.fields.filter((f) => f.type !== 'files').map((f) => [f.label, plain(f, r[f.k], lookups)])));
    exportSheets(`${cfg.title}.xlsx`, [{ name: cfg.title.slice(0, 30), rows: data }]);
  }

  return (
    <div className="card">
      <div className="toolbar">
        <input className="search" placeholder="ค้นหา…" value={search} onChange={(e) => setSearch(e.target.value)} />
        {cfg.dateField && <>
          <select value={fy} onChange={(e) => setFy(e.target.value)}>
            <option value="">ทุกปีงบประมาณ</option>
            {[CURRENT_FY - 1, CURRENT_FY, CURRENT_FY + 1].map((y) => <option key={y} value={y}>ปีงบ {y}</option>)}
          </select>
          <select value={q} onChange={(e) => setQ(e.target.value)}>
            <option value="">ทุกไตรมาส</option>{[1, 2, 3, 4].map((x) => <option key={x} value={x}>ไตรมาส {x}</option>)}
          </select></>}
        {cfg.statusField && <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">ทุกสถานะ</option>{cfg.statusOptions.map((o) => <option key={o}>{o}</option>)}</select>}
        <span className="grow" />
        <span className="muted">{filtered.length} รายการ</span>
        <button className="btn ghost" onClick={doExport}>⬇ Excel</button>
        {writable && <button className="btn" onClick={() => setEdit({ ...cfg.defaults, ...(cfg.dateField ? { [cfg.dateField]: cfg.dateField === 'month' ? todayISO().slice(0, 8) + '01' : todayISO() } : {}) })}>+ เพิ่ม</button>}
      </div>
      {rows === null ? <p className="muted pad">กำลังโหลด…</p> : (
        <div className="tablewrap"><table>
          <thead><tr>{cfg.columns.map((c) => <th key={c}>{fmap[c].label}</th>)}</tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} onClick={() => setEdit(r)} className={rowClass ? rowClass(r) : ''}>
                {cfg.columns.map((c) => <td key={c} className={`c-${fmap[c].type}`}><Cell f={fmap[c]} v={r[c]} /></td>)}
              </tr>))}
            {!filtered.length && <tr><td colSpan={cfg.columns.length} className="muted center">ยังไม่มีข้อมูล</td></tr>}
          </tbody>
        </table></div>)}
      {edit && <EditModal cfg={cfg} rec={edit} writable={writable} onClose={() => setEdit(null)} onSave={save} onDelete={remove} />}
    </div>
  );
}

function plain(f, v, lookups) {
  if (v == null) return '';
  if (Array.isArray(v)) {
    if (f.type === 'kpis') return v.map((id) => { const k = lookups.kpis.find((x) => x.id === id); return k ? `${k.unit === 'comm' ? 'สส.' : 'วท.'}${k.seq}` : ''; }).join(', ');
    return v.join(', ');
  }
  if (f.type === 'staff') return lookups.staff.find((s) => s.id === v)?.full_name || '';
  if (f.type === 'agreement') return lookups.agreements.find((s) => s.id === v)?.institution || '';
  if (f.type === 'activity') return lookups.activities.find((s) => s.id === v)?.title || '';
  if (f.type === 'bool') return v ? 'ใช่' : 'ไม่ใช่';
  if (f.type === 'pairs') return f.options.find(([a]) => a === v)?.[1] || v;
  return v;
}

export function EditModal({ cfg, rec, writable, onClose, onSave, onDelete }) {
  const { lookups } = useApp();
  const [form, setForm] = useState(rec);
  const onChange = (k, v) => setForm((s) => ({ ...s, [k]: v }));
  const sugg = suggestKpis(cfg.table, form, lookups.kpis);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head"><h3>{rec.id ? (writable ? 'แก้ไข' : 'รายละเอียด') : 'เพิ่ม'}{cfg.title}</h3>
          <button className="x" onClick={onClose}>✕</button></div>
        <fieldset disabled={!writable} className="grid">
          {cfg.fields.map((f) => (
            <label key={f.k} className={`field ${f.wide ? 'wide' : ''}`}>
              <span>{f.label}{f.required && <em>*</em>}</span>
              <Input f={f} value={form[f.k]} onChange={onChange} table={cfg.table} suggestions={sugg} />
              {f.hint && <small className="muted">{f.hint}</small>}
            </label>))}
        </fieldset>
        <div className="modal-foot">
          {rec.id && writable && <button className="btn danger ghost" onClick={() => onDelete(rec)}>ลบ</button>}
          <span className="grow" />
          <button className="btn ghost" onClick={onClose}>ปิด</button>
          {writable && <button className="btn" onClick={() => onSave(form)}>บันทึก</button>}
        </div>
      </div>
    </div>
  );
}
