import { useState } from 'react';
import { supabase } from '../supabase';
import { useApp } from '../AppContext';
import { thDate, thMonth, fmt, UNIT_LABEL } from '../util';

export function kpiShort(k) {
  return `${k.unit === 'comm' ? 'สส.' : 'วท.'}${k.seq}${k.code ? ' ' + k.code : ''}`;
}

export function openFile(path) {
  supabase.storage.from('attachments').createSignedUrl(path, 600).then(({ data, error }) => {
    if (error) alert('เปิดไฟล์ไม่ได้: ' + error.message); else window.open(data.signedUrl, '_blank');
  });
}

/** Read-only cell renderer */
export function Cell({ f, v }) {
  const { lookups } = useApp();
  if (!f) return null;
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return <span className="muted">–</span>;
  switch (f.type) {
    case 'date': return thDate(v);
    case 'month': return thMonth(v);
    case 'bool': return v ? '✓' : '';
    case 'number': return fmt(v);
    case 'progress':
      return <div className="bar sm"><div style={{ width: `${v}%` }} /><span>{v}%</span></div>;
    case 'multi': return <div className="chips">{v.map((x) => <span key={x} className="chip">{x}</span>)}</div>;
    case 'staff': return lookups.staff.find((s) => s.id === v)?.full_name || '–';
    case 'agreement': return lookups.agreements.find((s) => s.id === v)?.institution || '–';
    case 'activity': return lookups.activities.find((s) => s.id === v)?.title || '–';
    case 'pairs': return f.options.find(([a]) => a === v)?.[1] || v;
    case 'kpis':
      return <div className="chips">{v.map((id) => {
        const k = lookups.kpis.find((x) => x.id === id);
        return k ? <span key={id} className={`chip kpi ${k.unit}`} title={k.title}>{kpiShort(k)}</span> : null;
      })}</div>;
    case 'link':
      return <a href={v} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>เปิดลิงก์ ↗</a>;
    case 'files': return `📎 ${v.length}`;
    case 'select': if (f.k === 'status') return <span className={`badge st-${statusTone(v)}`}>{v}</span>; return v;
    default: return String(v);
  }
}
export function statusTone(v) {
  if (['เสร็จสิ้น', 'เผยแพร่แล้ว', 'ลงนามแล้ว/มีผล', 'สำเร็จการศึกษา'].includes(v)) return 'ok';
  if (['ยกเลิก', 'ปฏิเสธ/ยกเลิก', 'หมดอายุ', 'พ้นสภาพ', 'ระงับ'].includes(v)) return 'bad';
  if (['วางแผน', 'ยังไม่เริ่ม', 'รับเรื่อง', 'กำลังเจรจา'].includes(v)) return 'muted';
  return 'warn';
}

/** Editable field */
export function Input({ f, value, onChange, table, suggestions = [] }) {
  const { lookups } = useApp();
  const set = (v) => onChange(f.k, v);
  switch (f.type) {
    case 'textarea': return <textarea rows={3} value={value ?? ''} onChange={(e) => set(e.target.value)} />;
    case 'date': return <input type="date" value={value ?? ''} onChange={(e) => set(e.target.value || null)} />;
    case 'month':
      return <input type="month" value={value ? String(value).slice(0, 7) : ''} onChange={(e) => set(e.target.value ? e.target.value + '-01' : null)} />;
    case 'number': return <input type="number" value={value ?? ''} onChange={(e) => set(e.target.value === '' ? null : Number(e.target.value))} />;
    case 'link': return <input type="url" placeholder="https://" value={value ?? ''} onChange={(e) => set(e.target.value)} />;
    case 'bool': return <label className="check"><input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} /> ใช่</label>;
    case 'progress':
      return <div className="range"><input type="range" min="0" max="100" step="5" value={value ?? 0} onChange={(e) => set(Number(e.target.value))} /><b>{value ?? 0}%</b></div>;
    case 'select':
      return <select value={value ?? ''} onChange={(e) => set(e.target.value || null)}>
        <option value="">— เลือก —</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>;
    case 'pairs':
      return <select value={value ?? ''} onChange={(e) => set(e.target.value)}>
        {f.options.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>;
    case 'multi': {
      const arr = value || [];
      return <div className="chips pick">{f.options.map((o) => (
        <button type="button" key={o} className={`chip ${arr.includes(o) ? 'on' : ''}`}
          onClick={() => set(arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o])}>{o}</button>))}</div>;
    }
    case 'staff':
      return <select value={value ?? ''} onChange={(e) => set(e.target.value || null)}>
        <option value="">— ไม่ระบุ —</option>
        {lookups.staff.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select>;
    case 'agreement':
      return <select value={value ?? ''} onChange={(e) => set(e.target.value || null)}>
        <option value="">— ไม่ระบุ —</option>
        {lookups.agreements.map((s) => <option key={s.id} value={s.id}>{s.institution} ({s.agreement_type})</option>)}</select>;
    case 'activity':
      return <select value={value ?? ''} onChange={(e) => set(e.target.value || null)}>
        <option value="">— ไม่ระบุ —</option>
        {lookups.activities.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select>;
    case 'kpis': {
      const arr = value || [];
      const unit = table.startsWith('comm') ? 'comm' : 'intl';
      const list = lookups.kpis.filter((k) => k.unit === unit && k.active);
      return <div>
        {suggestions.filter((id) => !arr.includes(id)).length > 0 && (
          <div className="suggest">ระบบแนะนำ: {suggestions.filter((id) => !arr.includes(id)).map((id) => {
            const k = lookups.kpis.find((x) => x.id === id);
            return k && <button type="button" key={id} className="chip add" onClick={() => set([...arr, id])}>+ {kpiShort(k)}</button>;
          })}</div>)}
        <div className="kpi-pick">{list.map((k) => (
          <label key={k.id} className={arr.includes(k.id) ? 'on' : ''}>
            <input type="checkbox" checked={arr.includes(k.id)}
              onChange={() => set(arr.includes(k.id) ? arr.filter((x) => x !== k.id) : [...arr, k.id])} />
            <b>{kpiShort(k)}</b> {k.title}
          </label>))}</div>
        <small className="muted">{UNIT_LABEL[unit]} — เลือกตัวชี้วัดที่งานนี้นับเป็นผลงาน</small>
      </div>;
    }
    case 'files': return <Files value={value || []} onChange={set} table={table} />;
    default: return <input type="text" value={value ?? ''} onChange={(e) => set(e.target.value)} />;
  }
}

function Files({ value, onChange, table }) {
  const [busy, setBusy] = useState(false);
  async function upload(e) {
    const files = [...e.target.files]; if (!files.length) return;
    setBusy(true);
    const out = [...value];
    for (const file of files) {
      const safe = file.name.replace(/[^\w.\-ก-๙]/g, '_');
      const path = `${table}/${Date.now()}_${safe}`;
      const { error } = await supabase.storage.from('attachments').upload(path, file);
      if (error) alert('อัปโหลดไม่สำเร็จ: ' + error.message); else out.push({ name: file.name, path });
    }
    onChange(out); setBusy(false); e.target.value = '';
  }
  async function remove(i) {
    const f = value[i];
    if (!confirm(`ลบไฟล์ "${f.name}" ?`)) return;
    await supabase.storage.from('attachments').remove([f.path]);
    onChange(value.filter((_, j) => j !== i));
  }
  return <div className="files">
    {value.map((f, i) => <div key={f.path} className="file">
      <a onClick={() => openFile(f.path)}>📎 {f.name}</a>
      <button type="button" className="x" onClick={() => remove(i)}>✕</button></div>)}
    <label className="btn ghost sm">{busy ? 'กำลังอัปโหลด…' : '+ แนบไฟล์'}<input type="file" multiple hidden onChange={upload} disabled={busy} /></label>
  </div>;
}
