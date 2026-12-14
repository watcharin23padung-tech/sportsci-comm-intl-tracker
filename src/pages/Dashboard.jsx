import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useApp } from '../AppContext';
import { useKpiData } from './Kpi';
import { kpiShort } from '../components/Fields';
import { currentQuarter, CURRENT_FY, daysUntil, fmt, fyOf, qOf, QUARTER_LABEL, STATUS_BADGE, thDate, UNIT_LABEL } from '../util';

export default function Dashboard() {
  const cq = currentQuarter();
  const fy = cq.fy || CURRENT_FY;
  const { results } = useKpiData(fy);
  const { lookups, profile } = useApp();
  const [d, setD] = useState(null);
  useEffect(() => {
    (async () => {
      const t = ['comm_works', 'comm_projects', 'comm_requests', 'intl_agreements', 'intl_activities', 'intl_exchanges', 'intl_tasks'];
      const r = await Promise.all(t.map((x) => supabase.from(x).select('*')));
      setD(Object.fromEntries(t.map((x, i) => [x, r[i].data || []])));
    })();
  }, []);
  if (!d) return <p className="muted">กำลังโหลด…</p>;
  const inCQ = (s) => s && fyOf(s) === fy && qOf(s) === cq.q;
  const staffName = (id) => lookups.staff.find((s) => s.id === id)?.full_name || '';

  const alerts = [];
  for (const a of d.intl_agreements) {
    if (a.status === 'ลงนามแล้ว/มีผล' && a.expiry_date) {
      const n = daysUntil(a.expiry_date);
      if (n < 0) alerts.push({ tone: 'bad', text: `ข้อตกลงกับ ${a.institution} หมดอายุแล้ว (${thDate(a.expiry_date)}) — ปรับสถานะหรือดำเนินการต่ออายุ`, to: '/intl/agreements' });
      else if (n <= 180) alerts.push({ tone: n <= 60 ? 'bad' : 'warn', text: `ข้อตกลงกับ ${a.institution} จะหมดอายุในอีก ${n} วัน (${thDate(a.expiry_date)})`, to: '/intl/agreements' });
    }
  }
  const dueList = [
    ...d.intl_tasks.filter((t) => t.status !== 'เสร็จสิ้น' && t.due_date).map((t) => ({ ...t, kind: 'วิเทศฯ', name: t.title, to: '/intl/tasks' })),
    ...d.comm_projects.filter((p) => p.status !== 'เสร็จสิ้น' && p.due_date).map((p) => ({ ...p, kind: 'สื่อสารฯ', name: p.name, to: '/comm/projects' })),
    ...d.comm_requests.filter((r) => !['เสร็จสิ้น', 'ปฏิเสธ/ยกเลิก'].includes(r.status) && r.needed_date).map((r) => ({ ...r, kind: 'คำขอ', name: `${r.requester_unit}: ${r.detail}`, due_date: r.needed_date, to: '/comm/requests' })),
  ].sort((a, b) => a.due_date.localeCompare(b.due_date));
  for (const t of dueList) if (daysUntil(t.due_date) < 0) alerts.push({ tone: 'bad', text: `เลยกำหนด: ${t.name} (${thDate(t.due_date)})`, to: t.to });
  for (const k of results || []) for (const q of k.missedQuarters) alerts.push({ tone: 'warn', text: `${kpiShort(k)} ไตรมาส ${q} ยังไม่ถึงขั้นต่ำ ${k.quarterly_min} ${k.unit_label || ''}`, to: `/${k.unit}/kpi` });

  const upcoming = dueList.filter((t) => { const n = daysUntil(t.due_date); return n >= 0 && n <= 30; });
  const worksQ = d.comm_works.filter((w) => inCQ(w.work_date));
  const actsQ = d.intl_activities.filter((a) => inCQ(a.activity_date));
  const exQ = d.intl_exchanges.filter((a) => inCQ(a.start_date));

  return (
    <div>
      <div className="page-head"><h2>ภาพรวม · {QUARTER_LABEL[cq.q]} ปีงบประมาณ {fy}</h2>
        <span className="muted">สวัสดี {profile?.full_name}</span></div>
      <div className="stats big">
        <div className="stat"><b>{worksQ.length}</b><span>งานสื่อสารองค์กรไตรมาสนี้</span></div>
        <div className="stat"><b>{d.comm_projects.filter((p) => p.status !== 'เสร็จสิ้น').length}</b><span>โครงการพิเศษที่ยังดำเนินการ</span></div>
        <div className="stat"><b>{d.comm_requests.filter((r) => ['รับเรื่อง', 'กำลังดำเนินการ'].includes(r.status)).length}</b><span>คำขอใช้บริการค้าง</span></div>
        <div className="stat"><b>{actsQ.length}</b><span>กิจกรรมต่างประเทศไตรมาสนี้</span></div>
        <div className="stat"><b>{exQ.length}</b><span>การแลกเปลี่ยนไตรมาสนี้</span></div>
        <div className="stat"><b>{d.intl_agreements.filter((a) => a.status === 'ลงนามแล้ว/มีผล').length}</b><span>ข้อตกลงที่มีผล</span></div>
      </div>

      {alerts.length > 0 && <div className="card"><h3>⚠ สิ่งที่ต้องติดตาม</h3>
        {alerts.map((a, i) => <Link key={i} to={a.to} className={`alert ${a.tone}`}>{a.text}</Link>)}</div>}

      <div className="two">
        {['comm', 'intl'].map((u) => (
          <div className="card" key={u}>
            <div className="row"><h3>ตัวชี้วัด{UNIT_LABEL[u]}</h3><span className="grow" /><Link to={`/${u}/kpi`}>ดูทั้งหมด →</Link></div>
            {(results || []).filter((k) => k.unit === u).map((k) => (
              <div key={k.id} className="kpi-line">
                <div className="t"><b>{kpiShort(k)}</b> {k.title}</div>
                <div className="v">
                  {k.pct != null ? <div className="bar"><div style={{ width: `${k.pct}%` }} className={k.status} /><span>{fmt(k.total)}/{fmt(k.target)}</span></div>
                    : <span className="muted small">{fmt(k.total)} {k.unit_label} · {k.target_text || 'ไม่มีค่าเป้าหมาย'}</span>}
                  <span className={`badge st-${STATUS_BADGE[k.status][1]}`}>{STATUS_BADGE[k.status][0]}</span>
                </div>
              </div>))}
          </div>))}
      </div>

      <div className="two">
        <div className="card"><h3>กำหนดส่งใน 30 วัน</h3>
          {upcoming.length ? upcoming.map((t) => <Link key={t.kind + t.id} to={t.to} className="kv link"><span><span className="chip">{t.kind}</span> {t.name}</span><b>{thDate(t.due_date)}</b></Link>)
            : <p className="muted">ไม่มี</p>}</div>
        <div className="card"><h3>งานล่าสุด</h3>
          {[...d.comm_works].sort((a, b) => (b.work_date || '').localeCompare(a.work_date || '')).slice(0, 6).map((w) => (
            <div key={w.id} className="kv"><span>{w.title} <span className="muted small">{staffName(w.assignee_id)}</span></span><b>{thDate(w.work_date)}</b></div>))}
          {[...d.intl_activities].sort((a, b) => (b.activity_date || '').localeCompare(a.activity_date || '')).slice(0, 4).map((a) => (
            <div key={a.id} className="kv"><span>🌏 {a.title}</span><b>{thDate(a.activity_date)}</b></div>))}
        </div>
      </div>
    </div>
  );
}
