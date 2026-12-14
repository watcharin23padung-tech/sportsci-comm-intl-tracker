import { useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes, Navigate } from 'react-router-dom';
import { supabase } from './supabase';
import { AppProvider, useApp } from './AppContext';
import DataTable from './components/DataTable';
import { TABLES } from './config';
import Dashboard from './pages/Dashboard';
import KpiPage from './pages/Kpi';
import Report from './pages/Report';
import Users from './pages/Users';
import Login, { ResetPassword } from './pages/Login';
import { daysUntil, ROLE_LABEL } from './util';

function TablePage({ cfg, note, rowClass }) {
  return <div>
    <div className="page-head"><h2>{cfg.title}</h2></div>
    {note && <p className="muted">{note}</p>}
    <DataTable cfg={cfg} rowClass={rowClass} />
  </div>;
}

const agreementRow = (r) => {
  if (r.status !== 'ลงนามแล้ว/มีผล' || !r.expiry_date) return '';
  const n = daysUntil(r.expiry_date);
  return n < 0 ? 'row-bad' : n <= 180 ? 'row-warn' : '';
};

function Shell() {
  const { session, profile, member } = useApp();
  const [menu, setMenu] = useState(false);
  const [reset, setReset] = useState(new URLSearchParams(location.search).has('reset'));
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === 'PASSWORD_RECOVERY') setReset(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="pad muted">กำลังโหลด…</p>;
  if (!session) return <Login />;
  if (reset) return <ResetPassword onDone={() => { setReset(false); history.replaceState(null, '', '/'); }} />;
  if (!profile) return <p className="pad muted">กำลังโหลด…</p>;
  if (!member) return (
    <div className="login"><div className="card">
      <h3>บัญชีของท่านรอการอนุมัติ</h3>
      <p>อีเมล {profile.email} ยังไม่ได้รับสิทธิ์เข้าใช้งาน กรุณาแจ้งหัวหน้าฝ่าย (ผู้ดูแลระบบ) เพื่ออนุมัติในหน้า "ผู้ใช้และบุคลากร"</p>
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>ออกจากระบบ</button>
    </div></div>);

  const L = ({ to, children }) => <NavLink to={to} end onClick={() => setMenu(false)}>{children}</NavLink>;
  return (
    <div className="layout">
      <header className="topbar noprint">
        <button className="burger" onClick={() => setMenu(!menu)}>☰</button>
        <div className="brand">ระบบติดตามการดำเนินงาน<small>คณะวิทยาศาสตร์การกีฬา ม.บูรพา</small></div>
        <span className="grow" />
        <span className="who">{profile.full_name}<small>{ROLE_LABEL[profile.role]}</small></span>
        <button className="btn ghost sm" onClick={() => supabase.auth.signOut()}>ออกจากระบบ</button>
      </header>
      <nav className={`side noprint ${menu ? 'open' : ''}`}>
        <L to="/">🏠 ภาพรวม</L>
        <L to="/report">📑 รายงานรายไตรมาส</L>
        <div className="sec">ฝ่ายสื่อสารองค์กร</div>
        <L to="/comm/kpi">🎯 ตัวชี้วัด</L>
        <L to="/comm/works">📰 งานประจำ</L>
        <L to="/comm/projects">🎬 โครงการพิเศษ</L>
        <L to="/comm/requests">📨 คำขอใช้บริการ</L>
        <L to="/comm/reach">📈 ยอดเข้าถึง</L>
        <div className="sec">ฝ่ายวิเทศสัมพันธ์</div>
        <L to="/intl/kpi">🎯 ตัวชี้วัด</L>
        <L to="/intl/agreements">🤝 ทะเบียน MOU/MOA</L>
        <L to="/intl/activities">🌏 กิจกรรมต่างประเทศ</L>
        <L to="/intl/exchanges">✈️ การแลกเปลี่ยน</L>
        <L to="/intl/students">🎓 ผู้เรียนต่างชาติ</L>
        <L to="/intl/tasks">✅ งานที่ต้องทำต่อ</L>
        <div className="sec">ตั้งค่า</div>
        <L to="/users">👥 ผู้ใช้และบุคลากร</L>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/report" element={<Report />} />
          <Route path="/comm/kpi" element={<KpiPage unit="comm" />} />
          <Route path="/comm/works" element={<TablePage cfg={TABLES.comm_works} note="งานจะถูกนับเป็นผลตัวชี้วัดเมื่อสถานะเป็น “เสร็จสิ้น” หรือ “เผยแพร่แล้ว” และติดแท็กตัวชี้วัดไว้ (ระบบแนะนำแท็กให้อัตโนมัติจากช่องทาง/ประเภทงาน)" />} />
          <Route path="/comm/projects" element={<TablePage cfg={TABLES.comm_projects} />} />
          <Route path="/comm/requests" element={<TablePage cfg={TABLES.comm_requests} />} />
          <Route path="/comm/reach" element={<TablePage cfg={TABLES.comm_reach} note="กรอกยอดของแต่ละช่องทางเดือนละ 1 แถว (ไม่บังคับ)" />} />
          <Route path="/intl/kpi" element={<KpiPage unit="intl" />} />
          <Route path="/intl/agreements" element={<TablePage cfg={TABLES.intl_agreements} rowClass={agreementRow} note="แถวสีเหลือง = จะหมดอายุภายใน 6 เดือน · แถวสีแดง = หมดอายุแล้ว (ระบบแจ้งเตือนในหน้าภาพรวมด้วย)" />} />
          <Route path="/intl/activities" element={<TablePage cfg={TABLES.intl_activities} />} />
          <Route path="/intl/exchanges" element={<TablePage cfg={TABLES.intl_exchanges} />} />
          <Route path="/intl/students" element={<TablePage cfg={TABLES.intl_foreign_students} />} />
          <Route path="/intl/tasks" element={<TablePage cfg={TABLES.intl_tasks} />} />
          <Route path="/users" element={<Users />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return <AppProvider><BrowserRouter><Shell /></BrowserRouter></AppProvider>;
}
