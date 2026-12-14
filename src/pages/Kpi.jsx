import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase';
import { useApp } from '../AppContext';
import { computeKpis, CURRENT_FY, fmt, QUARTER_LABEL, STATUS_BADGE, thDate, UNIT_LABEL, quarterEnded } from '../util';
import { kpiShort } from '../components/Fields';

const SRC_LABEL = {
  comm_works: 'งานประจำ', comm_projects: 'โครงการพิเศษ', intl_agreements: 'ข้อตกลง',
  intl_activities: 'กิจกรรมต่างประเทศ', intl_exchanges: 'การแลกเปลี่ยน', intl_foreign_students: 'ผู้เรียนต่างชาติ',
};

export function useKpiData(fy) {
  const { lookups } = useApp();
  const [raw, setRaw] = useState(null);
  const load = useCallback(async () => {
    const [ev, en] = await Promise.all([
      supabase.from('kpi_evidence').select('*'),
      supabase.from('kpi_entries').select('*').eq('fiscal_year', fy),
    ]);
    setRaw({ evidence: ev.data || [], entries: en.data || [] });
  }, [fy]);
  useEffect(() => { load(); }, [load]);
  const results = useMemo(() => raw ? computeKpis(lookups.kpis.filter((k) => k.active && k.fiscal_year === fy), raw.evidence, raw.entries, fy) : null, [raw, lookups.kpis, fy]);
  return { results, reload: load };
}

export function KpiTable({ rows, upto = 4, onOpen }) {
  return (
    <div className="tablewrap"><table className="kpi-table">
      <thead><tr>
        <th>ตัวชี้วัด</th><th>ระดับ</th><th className="num">เป้าหมาย</th>
        {[1, 2, 3, 4].map((q) => <th key={q} className={`num ${q > upto ? 'dim' : ''}`}>Q{q}</th>)}
        <th className="num">สะสม</th><th>ความก้าวหน้า</th><th>สถานะ</th>
      </tr></thead>
      <tbody>{rows.map((k) => {
        const cum = [1, 2, 3, 4].filter((q) => q <= upto).reduce((a, q) => a + k.q[q], 0);
        const pct = k.target ? Math.min(100, (cum / k.target) * 100) : null;
        const st = k.target != null ? (cum >= k.target ? 'done' : cum > 0 ? 'progress' : 'none') : (cum > 0 ? 'progress' : 'none');
        return (
          <tr key={k.id} onClick={() => onOpen?.(k)} className={onOpen ? 'click' : ''}>
            <td><b>{kpiShort(k)}</b> {k.title}<div className="muted small">{k.indicator}</div></td>
            <td>{k.level}</td>
            <td className="num">{k.target != null ? `${fmt(k.target)} ${k.unit_label || ''}` : <span className="muted">{k.target_text || 'ยังไม่กำหนด'}</span>}
              {k.quarterly_min ? <div className="muted small">≥{k.quarterly_min}/ไตรมาส</div> : null}</td>
            {[1, 2, 3, 4].map((q) => (
              <td key={q} className={`num ${q > upto ? 'dim' : ''} ${k.missedQuarters.includes(q) && q <= upto ? 'miss' : ''}`}>{fmt(k.q[q])}</td>))}
            <td className="num"><b>{fmt(cum)}</b>{k.denominator ? <div className="muted small">{fmt((cum / k.denominator) * 100)}% ของ {fmt(k.denominator)}</div> : null}</td>
            <td style={{ minWidth: 120 }}>{pct != null ? <div className="bar"><div style={{ width: `${pct}%` }} className={st} /><span>{fmt(pct)}%</span></div> : <span className="muted small">{k.target_text || '–'}</span>}</td>
            <td><span className={`badge st-${STATUS_BADGE[st][1]}`}>{STATUS_BADGE[st][0]}</span></td>
          </tr>);
      })}</tbody>
    </table></div>
  );
}

export default function KpiPage({ unit }) {
  const [fy, setFy] = useState(CURRENT_FY);
  const { results, reload } = useKpiData(fy);
  const [open, setOpen] = useState(null);
  const rows = (results || []).filter((k) => k.unit === unit);
  const cur = open && rows.find((r) => r.id === open);
  return (
    <div>
      <div className="page-head">
        <h2>ตัวชี้วัด {UNIT_LABEL[unit]}</h2>
        <select value={fy} onChange={(e) => setFy(Number(e.target.value))}>
          {[CURRENT_FY - 1, CURRENT_FY, CURRENT_FY + 1].map((y) => <option key={y} value={y}>ปีงบประมาณ {y}</option>)}
        </select>
      </div>
      <p className="muted">ผลแต่ละไตรมาส = จำนวนรายการที่ติดแท็กตัวชี้วัดและมีสถานะนับผลได้ + ค่าที่บันทึกเพิ่มเอง · ช่องสีแดง = ไตรมาสที่ผ่านไปแล้วแต่ยังไม่ถึงขั้นต่ำ · คลิกที่ตัวชี้วัดเพื่อดูหลักฐานหรือบันทึกผลเพิ่ม</p>
      <div className="card">{results ? <KpiTable rows={rows} onOpen={(k) => setOpen(k.id)} /> : <p className="pad muted">กำลังโหลด…</p>}</div>
      {cur && <KpiDetail k={cur} fy={fy} onClose={() => setOpen(null)} onChanged={reload} />}
    </div>
  );
}

function KpiDetail({ k, fy, onClose, onChanged }) {
  const { canWrite, refreshLookups } = useApp();
  const w = canWrite(k.unit);
  const [entry, setEntry] = useState({ quarter: 1, value: 1, note: '', link: '' });
  const [def, setDef] = useState({ target: k.target, target_text: k.target_text, quarterly_min: k.quarterly_min, denominator: k.denominator, unit_label: k.unit_label, title: k.title, indicator: k.indicator });
  async function addEntry() {
    const { error } = await supabase.from('kpi_entries').insert({ kpi_id: k.id, fiscal_year: fy, ...entry, value: Number(entry.value) });
    if (error) return alert(error.message);
    setEntry({ quarter: entry.quarter, value: 1, note: '', link: '' }); onChanged();
  }
  async function delEntry(id) { if (!confirm('ลบรายการนี้?')) return; await supabase.from('kpi_entries').delete().eq('id', id); onChanged(); }
  async function saveDef() {
    const body = { ...def };
    for (const x of ['target', 'quarterly_min', 'denominator']) body[x] = body[x] === '' || body[x] == null ? null : Number(body[x]);
    const { error } = await supabase.from('kpis').update(body).eq('id', k.id);
    if (error) return alert(error.message);
    await refreshLookups(); onChanged(); alert('บันทึกการตั้งค่าแล้ว');
  }
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal wide">
        <div className="modal-head"><h3>{kpiShort(k)} {k.title}</h3><button className="x" onClick={onClose}>✕</button></div>
        <p className="muted">{k.indicator}</p>
        <div className="quarters">
          {[1, 2, 3, 4].map((q) => (
            <div key={q} className={`qbox ${k.missedQuarters.includes(q) ? 'miss' : ''}`}>
              <div className="qhead"><b>{QUARTER_LABEL[q]}</b><span className="big">{fmt(k.q[q])}</span></div>
              {k.auto[q].map((e) => <div key={e.id} className="ev">• {thDate(e.d)} — {e.title} <span className="muted">({SRC_LABEL[e.src]})</span></div>)}
              {k.manual[q].map((m) => <div key={m.id} className="ev manual">✎ +{fmt(m.value)} {m.note}
                {m.link && <a href={m.link} target="_blank" rel="noreferrer"> ↗</a>}
                {w && <button className="x sm" onClick={() => delEntry(m.id)}>✕</button>}</div>)}
              {!k.auto[q].length && !k.manual[q].length && <div className="muted small">{quarterEnded(fy, q) ? 'ไม่มีผล' : '—'}</div>}
            </div>))}
        </div>
        {w && <>
          <h4>บันทึกผลเพิ่มเติม (กรณีไม่มีรายการในระบบ หรือเป็นตัวเลขจากหน่วยงานอื่น)</h4>
          <div className="row">
            <select value={entry.quarter} onChange={(e) => setEntry({ ...entry, quarter: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((q) => <option key={q} value={q}>ไตรมาส {q}</option>)}</select>
            <input type="number" style={{ width: 90 }} value={entry.value} onChange={(e) => setEntry({ ...entry, value: e.target.value })} />
            <input placeholder="รายละเอียด/หลักฐาน" className="grow" value={entry.note} onChange={(e) => setEntry({ ...entry, note: e.target.value })} />
            <input placeholder="ลิงก์ (ถ้ามี)" value={entry.link} onChange={(e) => setEntry({ ...entry, link: e.target.value })} />
            <button className="btn" onClick={addEntry}>เพิ่ม</button>
          </div>
          <details className="settings"><summary>ตั้งค่าตัวชี้วัด (เป้าหมาย / ตัวหาร)</summary>
            <div className="grid">
              <label className="field wide"><span>ชื่อตัวชี้วัด</span><input value={def.title || ''} onChange={(e) => setDef({ ...def, title: e.target.value })} /></label>
              <label className="field wide"><span>เกณฑ์/คำอธิบาย</span><input value={def.indicator || ''} onChange={(e) => setDef({ ...def, indicator: e.target.value })} /></label>
              <label className="field"><span>ค่าเป้าหมายทั้งปี (ตัวเลข)</span><input type="number" value={def.target ?? ''} onChange={(e) => setDef({ ...def, target: e.target.value })} /></label>
              <label className="field"><span>หน่วยนับ</span><input value={def.unit_label || ''} onChange={(e) => setDef({ ...def, unit_label: e.target.value })} /></label>
              <label className="field"><span>เป้าหมายแบบข้อความ</span><input value={def.target_text || ''} onChange={(e) => setDef({ ...def, target_text: e.target.value })} /></label>
              <label className="field"><span>ขั้นต่ำต่อไตรมาส</span><input type="number" value={def.quarterly_min ?? ''} onChange={(e) => setDef({ ...def, quarterly_min: e.target.value })} /></label>
              <label className="field"><span>ตัวหาร {k.denominator_label ? `(${k.denominator_label})` : ''} — ใส่เพื่อคำนวณร้อยละ</span><input type="number" value={def.denominator ?? ''} onChange={(e) => setDef({ ...def, denominator: e.target.value })} /></label>
            </div>
            <button className="btn" onClick={saveDef}>บันทึกการตั้งค่า</button>
          </details>
        </>}
      </div>
    </div>
  );
}
