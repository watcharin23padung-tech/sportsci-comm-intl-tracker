import { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useApp } from '../AppContext';
import DataTable from '../components/DataTable';
import { TABLES } from '../config';
import { ROLE_LABEL, thDate } from '../util';

export default function Users() {
  const { profile, lookups } = useApp();
  const [profiles, setProfiles] = useState([]);
  const load = async () => { const { data } = await supabase.from('profiles').select('*').order('created_at'); setProfiles(data || []); };
  useEffect(() => { load(); }, []);
  const isAdmin = profile?.role === 'admin';
  async function setRole(p, role) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', p.id);
    if (error) alert(error.message); else load();
  }
  return (
    <div>
      <div className="page-head"><h2>ผู้ใช้และบุคลากร</h2></div>
      <h3>รายชื่อบุคลากร (ใช้เลือกผู้รับผิดชอบงาน)</h3>
      <p className="muted">ใส่อีเมลของแต่ละคนไว้ล่วงหน้า เมื่อคนนั้นสมัครเข้าระบบด้วยอีเมลเดียวกัน ระบบจะให้สิทธิ์ตามที่กำหนดโดยอัตโนมัติ · เพิ่มนิสิตฝึกงานได้ (เลือกสิทธิ์ "ไม่มีบัญชีเข้าระบบ" หากไม่ต้องการให้เข้าระบบ)</p>
      <DataTable cfg={TABLES.staff} />
      <h3>บัญชีที่สมัครเข้าระบบ</h3>
      <div className="card"><div className="tablewrap"><table>
        <thead><tr><th>อีเมล</th><th>ชื่อ</th><th>เชื่อมกับบุคลากร</th><th>สิทธิ์</th><th>สมัครเมื่อ</th></tr></thead>
        <tbody>{profiles.map((p) => (
          <tr key={p.id} className={p.role === 'pending' ? 'hl' : ''}>
            <td>{p.email}</td><td>{p.full_name}</td>
            <td>{lookups.staff.find((s) => s.id === p.staff_id)?.full_name || <span className="muted">–</span>}</td>
            <td>{isAdmin && p.id !== profile.id ? (
              <select value={p.role} onChange={(e) => setRole(p, e.target.value)}>
                {['pending', 'viewer', 'comm', 'intl', 'admin'].map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>) : ROLE_LABEL[p.role]}</td>
            <td>{thDate(p.created_at)}</td>
          </tr>))}</tbody>
      </table></div></div>
    </div>
  );
}
