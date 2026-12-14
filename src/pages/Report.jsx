import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase';
import { useApp } from '../AppContext';
import { useKpiData, KpiTable } from './Kpi';
import { kpiShort } from '../components/Fields';
import { CURRENT_FY, currentQuarter, fmt, fyOf, qOf, QUARTER_LABEL, quarterRange, thDate, thMonth, UNIT_LABEL, daysUntil } from '../util';
import { exportSheets } from '../exporter';

const inQ = (d, fy, q) => d && fyOf(d) === fy && qOf(d) === q;

export default function Report() {
  const cq = currentQuarter();
  const [fy, setFy] = useState(cq.fy || CURRENT_FY);
  const [q, setQ] = useState(cq.q || 1);
  const [unit, setUnit] = useState('both');
  const { results } = useKpiData(fy);
  const { lookups, canWrite } = useApp();
  const [d, setD] = useState(null);
  const [narr, setNarr] = useState({});

  useEffect(() => {
    (async () => {
      const t = ['comm_works', 'comm_projects', 'comm_requests', 'comm_reach', 'intl_agreements', 'intl_activities', 'intl_exchanges', 'intl_foreign_students', 'intl_tasks'];
      const res = await Promise.all(t.map((x) => supabase.from(x).select('*')));
      setD(Object.fromEntries(t.map((x, i) => [x, res[i].data || []])));
      const { data } = await supabase.from('quarter_reports').select('*').eq('fiscal_year', fy).eq('quarter', q);
      const m = {}; for (const r of data || []) m[r.unit] = r;
      setNarr({ comm: m.comm || { unit: 'comm', fiscal_year: fy, quarter: q }, intl: m.intl || { unit: 'intl', fiscal_year: fy, quarter: q } });
    })();
  }, [fy, q]);

  const range = quarterRange(fy, q);
  const staffName = (id) => lookups.staff.find((s) => s.id === id)?.full_name || '';
  const S = useMemo(() => {
    if (!d) return null;
    const works = d.comm_works.filter((r) => inQ(r.work_date, fy, q));
    const byType = {}; for (const w of works) byType[w.work_type || 'ไม่ระบุ'] = (byType[w.work_type || 'ไม่ระบุ'] || 0) + 1;
    const byCh = {}; for (const w of works) for (const c of w.channels || []) byCh[c] = (byCh[c] || 0) + 1;
    const projects = d.comm_projects.filter((p) => p.status !== 'เสร็จสิ้น' || inQ(p.due_date, fy, q));
    const reqs = d.comm_requests.filter((r) => inQ(r.request_date, fy, q));
    const reach = d.comm_reach.filter((r) => inQ(r.month, fy, q));
    const acts = d.intl_activities.filter((r) => inQ(r.activity_date, fy, q));
    const ex = d.intl_exchanges.filter((r) => inQ(r.start_date, fy, q));
    const agrSigned = d.intl_agreements.filter((r) => inQ(r.signed_date, fy, q));
    const agrActive = d.intl_agreements.filter((r) => r.status === 'ลงนามแล้ว/มีผล');
    const agrNeg = d.intl_agreements.filter((r) => ['กำลังเจรจา', 'รอลงนาม'].includes(r.status));
    const agrExp = d.intl_agreements.filter((r) => r.expiry_date && r.status === 'ลงนามแล้ว/มีผล' && daysUntil(r.expiry_date) <= 180);
    const fs = d.intl_foreign_students.filter((r) => r.status === 'กำลังศึกษา');
    const fsNew = d.intl_foreign_students.filter((r) => inQ(r.enroll_date, fy, q));
    const tasksOpen = d.intl_tasks.filter((t) => t.status !== 'เสร็จสิ้น');
    return { works, byType, byCh, projects, reqs, reach, acts, ex, agrSigned, agrActive, agrNeg, agrExp, fs, fsNew, tasksOpen };
  }, [d, fy, q]);

  async function saveNarr(u) {
    const r = narr[u];
    const body = { unit: u, fiscal_year: fy, quarter: q, highlights: r.highlights, problems: r.problems, next_plan: r.next_plan, status: r.status || 'ร่าง' };
    const { data, error } = await supabase.from('quarter_reports').upsert(body, { onConflict: 'unit,fiscal_year,quarter' }).select().single();
    if (error) return alert(error.message);
    setNarr({ ...narr, [u]: data }); alert('บันทึกบทสรุปแล้ว');
  }

  function doExport() {
    const sheets = [];
    for (const u of units) {
      const rows = (results || []).filter((k) => k.unit === u);
      sheets.push({
        name: `KPI ${u === 'comm' ? 'สื่อสารองค์กร' : 'วิเทศสัมพันธ์'}`,
        aoa: [[`รายงานตัวชี้วัด ${UNIT_LABEL[u]} ${QUARTER_LABEL[q]} ปีงบประมาณ ${fy}`], [],
          ['ตัวชี้วัด', 'ระดับ', 'เป้าหมาย', 'Q1', 'Q2', 'Q3', 'Q4', `สะสมถึง Q${q}`, 'ร้อยละความสำเร็จ'],
          ...rows.map((k) => {
            const cum = [1, 2, 3, 4].filter((x) => x <= q).reduce((a, x) => a + k.q[x], 0);
            return [`${kpiShort(k)} ${k.title}`, k.level, k.target ?? k.target_text ?? '', k.q[1], k.q[2], k.q[3], k.q[4], cum, k.target ? Math.round((cum / k.target) * 1000) / 10 : ''];
          }), [],
          ['ผลการดำเนินงานเด่น', narr[u]?.highlights || ''], ['ปัญหา/อุปสรรค', narr[u]?.problems || ''], ['แผนไตรมาสถัดไป', narr[u]?.next_plan || '']],
      });
    }
    if (units.includes('comm')) {
      sheets.push({ name: 'งานประจำ', rows: S.works.map((w) => ({ วันที่: thDate(w.work_date), งาน: w.title, ประเภท: w.work_type, ช่องทาง: (w.channels || []).join(', '), ภาษา: w.language, ผู้รับผิดชอบ: staffName(w.assignee_id), สถานะ: w.status, ลิงก์: w.link })) });
      sheets.push({ name: 'โครงการพิเศษ', rows: S.projects.map((p) => ({ โครงการ: p.name, กำหนดส่ง: thDate(p.due_date), ความคืบหน้า: `${p.progress}%`, สถานะ: p.status, ผู้รับผิดชอบ: staffName(p.assignee_id) })) });
      sheets.push({ name: 'คำขอใช้บริการ', rows: S.reqs.map((r) => ({ วันที่: thDate(r.request_date), หน่วยงาน: r.requester_unit, รายละเอียด: r.detail, สถานะ: r.status })) });
      sheets.push({ name: 'ยอดเข้าถึง', rows: S.reach.map((r) => ({ เดือน: thMonth(r.month), ช่องทาง: r.channel, โพสต์: r.posts, Reach: r.reach, วิว: r.views, Engagement: r.engagement, ผู้ติดตาม: r.followers })) });
    }
    if (units.includes('intl')) {
      sheets.push({ name: 'กิจกรรมต่างประเทศ', rows: S.acts.map((a) => ({ วันที่: thDate(a.activity_date), กิจกรรม: a.title, ประเภท: a.activity_type, สถาบัน: a.institution, ประเทศ: a.country, สถานะ: a.status })) });
      sheets.push({ name: 'การแลกเปลี่ยน', rows: S.ex.map((e) => ({ วันที่เริ่ม: thDate(e.start_date), ชื่อ: e.person_name, ประเภท: e.person_type, ทิศทาง: e.direction, สถาบัน: e.institution, ประเทศ: e.country })) });
      sheets.push({ name: 'ทะเบียน MOU', rows: d.intl_agreements.map((a) => ({ สถาบัน: a.institution, ประเทศ: a.country, ประเภท: a.agreement_type, วันลงนาม: thDate(a.signed_date), วันหมดอายุ: thDate(a.expiry_date), สถานะ: a.status, 'Top 500': a.top500 ? 'ใช่' : '' })) });
    }
    exportSheets(`รายงานไตรมาส${q}_ปีงบ${fy}.xlsx`, sheets);
  }

  const units = unit === 'both' ? ['comm', 'intl'] : [unit];
  return (
    <div className="report">
      <div className="page-head noprint">
        <h2>รายงานผลการดำเนินงานรายไตรมาส</h2>
        <div className="row">
          <select value={fy} onChange={(e) => setFy(Number(e.target.value))}>{[CURRENT_FY - 1, CURRENT_FY, CURRENT_FY + 1].map((y) => <option key={y} value={y}>ปีงบ {y}</option>)}</select>
          <select value={q} onChange={(e) => setQ(Number(e.target.value))}>{[1, 2, 3, 4].map((x) => <option key={x} value={x}>{QUARTER_LABEL[x]}</option>)}</select>
          <select value={unit} onChange={(e) => setUnit(e.target.value)}><option value="both">ทั้งสองฝ่าย</option><option value="comm">ฝ่ายสื่อสารองค์กร</option><option value="intl">ฝ่ายวิเทศสัมพันธ์</option></select>
          <button className="btn ghost" onClick={() => window.print()} disabled={!S}>🖨 พิมพ์ / PDF</button>
          <button className="btn" onClick={doExport} disabled={!S || !results}>⬇ Excel</button>
        </div>
      </div>
      <div className="print-title">
        <h1>รายงานผลการดำเนินงาน {unit === 'both' ? 'ฝ่ายสื่อสารองค์กรและฝ่ายวิเทศสัมพันธ์' : UNIT_LABEL[unit]}</h1>
        <p>คณะวิทยาศาสตร์การกีฬา มหาวิทยาลัยบูรพา · {QUARTER_LABEL[q]} ปีงบประมาณ {fy} ({thDate(range.start)} – {thDate(range.end)})</p>
      </div>
      {!S || !results ? <p className="muted">กำลังโหลด…</p> : units.map((u) => (
        <section key={u} className="card report-sec">
          <h3>{UNIT_LABEL[u]}</h3>
          <h4>1. ผลการดำเนินงานตามตัวชี้วัด (สะสมถึงไตรมาส {q})</h4>
          <KpiTable rows={results.filter((k) => k.unit === u)} upto={q} />
          <h4>2. สรุปผลงานในไตรมาส</h4>
          {u === 'comm' ? <CommSummary S={S} staffName={staffName} /> : <IntlSummary S={S} />}
          <h4>3. บทสรุปของฝ่าย</h4>
          <Narrative r={narr[u] || {}} editable={canWrite(u)} onChange={(r) => setNarr({ ...narr, [u]: r })} onSave={() => saveNarr(u)} />
        </section>))}
    </div>
  );
}

function Stat({ n, label }) { return <div className="stat"><b>{fmt(n)}</b><span>{label}</span></div>; }

function CommSummary({ S, staffName }) {
  const sum = (k) => S.reach.reduce((a, r) => a + (r[k] || 0), 0);
  return <>
    <div className="stats">
      <Stat n={S.works.length} label="งานประจำ" />
      <Stat n={S.works.filter((w) => ['เสร็จสิ้น', 'เผยแพร่แล้ว'].includes(w.status)).length} label="เสร็จ/เผยแพร่แล้ว" />
      <Stat n={S.works.filter((w) => w.language !== 'TH').length} label="สื่อภาษาอังกฤษ" />
      <Stat n={S.reqs.length} label="คำขอใช้บริการ" />
      <Stat n={sum('reach')} label="Reach รวม" />
      <Stat n={sum('views')} label="ยอดวิวรวม" />
    </div>
    <div className="two">
      <div><b>แยกตามประเภทงาน</b>{Object.entries(S.byType).map(([k, v]) => <div key={k} className="kv"><span>{k}</span><b>{v}</b></div>)}{!S.works.length && <p className="muted">–</p>}</div>
      <div><b>แยกตามช่องทาง</b>{Object.entries(S.byCh).map(([k, v]) => <div key={k} className="kv"><span>{k}</span><b>{v}</b></div>)}</div>
    </div>
    <b>โครงการพิเศษ</b>
    <table className="mini"><tbody>{S.projects.map((p) => <tr key={p.id}><td>{p.name}</td><td>{thDate(p.due_date)}</td><td>{p.progress}%</td><td>{p.status}</td><td>{staffName(p.assignee_id)}</td></tr>)}</tbody></table>
    <details open={S.works.length <= 15}><summary><b>รายการงานในไตรมาส ({S.works.length})</b></summary>
      <table className="mini"><tbody>{S.works.map((w) => <tr key={w.id}><td>{thDate(w.work_date)}</td><td>{w.title}</td><td>{w.work_type}</td><td>{(w.channels || []).join(', ')}</td><td>{w.status}</td></tr>)}</tbody></table>
    </details>
  </>;
}

function IntlSummary({ S }) {
  return <>
    <div className="stats">
      <Stat n={S.acts.length} label="กิจกรรมต่างประเทศ" />
      <Stat n={S.ex.filter((e) => e.direction === 'Inbound').length} label="แลกเปลี่ยนขาเข้า" />
      <Stat n={S.ex.filter((e) => e.direction === 'Outbound').length} label="แลกเปลี่ยนขาออก" />
      <Stat n={S.agrSigned.length} label="ข้อตกลงที่ลงนามในไตรมาส" />
      <Stat n={S.agrActive.length} label="ข้อตกลงที่มีผลอยู่" />
      <Stat n={S.fs.length} label="ผู้เรียนต่างชาติ (กำลังศึกษา)" />
    </div>
    <b>กิจกรรมต่างประเทศ</b>
    <table className="mini"><tbody>{S.acts.map((a) => <tr key={a.id}><td>{thDate(a.activity_date)}</td><td>{a.title}</td><td>{a.institution}</td><td>{a.country}</td><td>{a.status}</td></tr>)}{!S.acts.length && <tr><td className="muted">–</td></tr>}</tbody></table>
    <b>การแลกเปลี่ยนบุคลากรและนิสิต</b>
    <table className="mini"><tbody>{S.ex.map((e) => <tr key={e.id}><td>{thDate(e.start_date)}</td><td>{e.person_name}</td><td>{e.person_type}</td><td>{e.direction}</td><td>{e.institution}</td></tr>)}{!S.ex.length && <tr><td className="muted">–</td></tr>}</tbody></table>
    <div className="two">
      <div><b>ความร่วมมือที่อยู่ระหว่างดำเนินการ</b>{S.agrNeg.map((a) => <div key={a.id} className="kv"><span>{a.institution} ({a.country || '–'})</span><b>{a.status}</b></div>)}{!S.agrNeg.length && <p className="muted">–</p>}</div>
      <div><b>ข้อตกลงที่จะหมดอายุภายใน 6 เดือน</b>{S.agrExp.map((a) => <div key={a.id} className="kv"><span>{a.institution}</span><b>{thDate(a.expiry_date)}</b></div>)}{!S.agrExp.length && <p className="muted">–</p>}</div>
    </div>
    <b>งานที่ต้องทำต่อ (ยังไม่เสร็จ {S.tasksOpen.length} รายการ)</b>
    <table className="mini"><tbody>{S.tasksOpen.map((t) => <tr key={t.id}><td>{t.title}</td><td>{thDate(t.due_date)}</td><td>{t.status}</td></tr>)}</tbody></table>
  </>;
}

function Narrative({ r, editable, onChange, onSave }) {
  const f = (k, label) => (
    <label className="field wide"><span>{label}</span>
      {editable ? <textarea rows={3} value={r[k] || ''} onChange={(e) => onChange({ ...r, [k]: e.target.value })} />
        : <div className="prose noprint">{r[k] || <span className="muted">–</span>}</div>}
      <div className="print-only prose">{r[k]}</div>
    </label>);
  return <div className="narr">
    {f('highlights', 'ผลการดำเนินงานเด่น')}{f('problems', 'ปัญหา/อุปสรรค และแนวทางแก้ไข')}{f('next_plan', 'แผนการดำเนินงานไตรมาสถัดไป')}
    {editable && <div className="row noprint">
      <select value={r.status || 'ร่าง'} onChange={(e) => onChange({ ...r, status: e.target.value })}>{['ร่าง', 'ส่งแล้ว', 'อนุมัติแล้ว'].map((s) => <option key={s}>{s}</option>)}</select>
      <button className="btn" onClick={onSave}>บันทึกบทสรุป</button></div>}
  </div>;
}
