export const CURRENT_FY = 2570;
export const QUARTER_LABEL = {
  1: 'ไตรมาส 1 (ต.ค.–ธ.ค.)',
  2: 'ไตรมาส 2 (ม.ค.–มี.ค.)',
  3: 'ไตรมาส 3 (เม.ย.–มิ.ย.)',
  4: 'ไตรมาส 4 (ก.ค.–ก.ย.)',
};
export const UNIT_LABEL = { comm: 'ฝ่ายสื่อสารองค์กร', intl: 'ฝ่ายวิเทศสัมพันธ์' };
export const ROLE_LABEL = {
  admin: 'หัวหน้าฝ่าย (ผู้ดูแลระบบ)', comm: 'เจ้าหน้าที่สื่อสารองค์กร', intl: 'เจ้าหน้าที่วิเทศสัมพันธ์',
  viewer: 'ผู้บริหาร/ดูอย่างเดียว', pending: 'รออนุมัติ', none: 'ไม่มีบัญชีเข้าระบบ',
};

export function parts(s) {
  if (!s) return null;
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  return { y, m, d };
}
export function fyOf(s) { const p = parts(s); if (!p) return null; return p.m >= 10 ? p.y + 544 : p.y + 543; }
export function qOf(s) { const p = parts(s); if (!p) return null; return p.m >= 10 ? 1 : p.m <= 3 ? 2 : p.m <= 6 ? 3 : 4; }

export function todayISO() {
  const t = new Date(); const z = (n) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${z(t.getMonth() + 1)}-${z(t.getDate())}`;
}
export function currentQuarter() { return { fy: fyOf(todayISO()), q: qOf(todayISO()) }; }

export function quarterRange(fy, q) {
  const y = fy - 544; // CE year in which the fiscal year starts (Oct)
  const starts = [[y, 10], [y + 1, 1], [y + 1, 4], [y + 1, 7]];
  const [sy, sm] = starts[q - 1];
  const em = sm + 2;
  const last = new Date(sy, em, 0).getDate();
  const z = (n) => String(n).padStart(2, '0');
  return { start: `${sy}-${z(sm)}-01`, end: `${sy}-${z(em)}-${z(last)}` };
}
export function quarterEnded(fy, q) { return quarterRange(fy, q).end < todayISO(); }

const TH_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export function thDate(s) {
  const p = parts(s); if (!p) return '–';
  return `${p.d} ${TH_MONTHS[p.m - 1]} ${String(p.y + 543).slice(2)}`;
}
export function thMonth(s) { const p = parts(s); if (!p) return '–'; return `${TH_MONTHS[p.m - 1]} ${p.y + 543}`; }
export function daysUntil(s) {
  const p = parts(s); if (!p) return null;
  const a = new Date(p.y, p.m - 1, p.d); const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((a - t) / 86400000);
}
export const fmt = (n) => (n == null || isNaN(n) ? '–' : Number(n).toLocaleString('th-TH', { maximumFractionDigits: 2 }));

/** Compute per-KPI quarterly results = auto (tagged, counted records) + manual entries */
export function computeKpis(kpis, evidence, entries, fy) {
  return kpis.map((k) => {
    const q = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const auto = { 1: [], 2: [], 3: [], 4: [] };
    const manual = { 1: [], 2: [], 3: [], 4: [] };
    for (const e of evidence) {
      if (!e.counted || !e.d || !(e.kpi_ids || []).includes(k.id)) continue;
      if (fyOf(e.d) !== fy) continue;
      const qq = qOf(e.d); q[qq] += 1; auto[qq].push(e);
    }
    for (const m of entries) {
      if (m.kpi_id !== k.id || m.fiscal_year !== fy) continue;
      q[m.quarter] += Number(m.value || 0); manual[m.quarter].push(m);
    }
    const total = q[1] + q[2] + q[3] + q[4];
    const pct = k.target ? Math.min(100, (total / k.target) * 100) : null;
    const ratio = k.denominator ? (total / k.denominator) * 100 : null;
    let status = 'none';
    if (k.target != null) status = total >= k.target ? 'done' : total > 0 ? 'progress' : 'none';
    else status = total > 0 ? 'progress' : 'none';
    const missedQuarters = k.quarterly_min
      ? [1, 2, 3, 4].filter((x) => quarterEnded(fy, x) && q[x] < k.quarterly_min)
      : [];
    return { ...k, q, auto, manual, total, pct, ratio, status, missedQuarters };
  });
}
export const STATUS_BADGE = {
  done: ['บรรลุเป้าหมาย', 'ok'],
  progress: ['กำลังดำเนินการ', 'warn'],
  none: ['ยังไม่มีผล', 'muted'],
};
