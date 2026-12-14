import { useState } from 'react';
import { supabase } from '../supabase';

export default function Login() {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const redirect = window.location.origin;

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg(null);
    let r;
    if (mode === 'in') r = await supabase.auth.signInWithPassword({ email, password: pw });
    else if (mode === 'up') r = await supabase.auth.signUp({ email, password: pw, options: { data: { full_name: name }, emailRedirectTo: redirect } });
    else r = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect + '/?reset=1' });
    setBusy(false);
    if (r.error) return setMsg({ t: 'bad', m: tr(r.error.message) });
    if (mode === 'up') setMsg({ t: 'ok', m: r.data.session ? 'สมัครสำเร็จ' : 'สมัครสำเร็จ กรุณาเปิดอีเมลเพื่อยืนยันตัวตน แล้วกลับมาเข้าสู่ระบบ' });
    if (mode === 'reset') setMsg({ t: 'ok', m: 'ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว' });
  }
  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <div className="brand-big">ระบบติดตามการดำเนินงาน</div>
        <p className="muted">ฝ่ายสื่อสารองค์กร และฝ่ายวิเทศสัมพันธ์<br />คณะวิทยาศาสตร์การกีฬา มหาวิทยาลัยบูรพา</p>
        <div className="tabs">
          <button type="button" className={mode === 'in' ? 'on' : ''} onClick={() => setMode('in')}>เข้าสู่ระบบ</button>
          <button type="button" className={mode === 'up' ? 'on' : ''} onClick={() => setMode('up')}>สมัครใช้งาน</button>
        </div>
        {mode === 'up' && <label className="field"><span>ชื่อ-สกุล</span><input value={name} onChange={(e) => setName(e.target.value)} required /></label>}
        <label className="field"><span>อีเมล</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        {mode !== 'reset' && <label className="field"><span>รหัสผ่าน</span><input type="password" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} required /></label>}
        {msg && <div className={`alert ${msg.t}`}>{msg.m}</div>}
        <button className="btn full" disabled={busy}>{busy ? 'กรุณารอสักครู่…' : mode === 'in' ? 'เข้าสู่ระบบ' : mode === 'up' ? 'สมัครใช้งาน' : 'ส่งลิงก์ตั้งรหัสผ่านใหม่'}</button>
        {mode === 'in' && <a className="small" onClick={() => setMode('reset')}>ลืมรหัสผ่าน?</a>}
      </form>
    </div>
  );
}
function tr(m) {
  if (/Invalid login/i.test(m)) return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
  if (/not confirmed/i.test(m)) return 'ยังไม่ได้ยืนยันอีเมล กรุณาตรวจสอบกล่องจดหมาย';
  if (/already registered/i.test(m)) return 'อีเมลนี้สมัครไว้แล้ว';
  if (/rate limit/i.test(m)) return 'ส่งอีเมลถี่เกินไป กรุณารอสักครู่แล้วลองใหม่';
  return m;
}

export function ResetPassword({ onDone }) {
  const [pw, setPw] = useState('');
  async function save(e) {
    e.preventDefault();
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) alert(error.message); else { alert('ตั้งรหัสผ่านใหม่แล้ว'); onDone(); }
  }
  return <div className="login"><form className="card" onSubmit={save}>
    <h3>ตั้งรหัสผ่านใหม่</h3>
    <label className="field"><span>รหัสผ่านใหม่</span><input type="password" minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
    <button className="btn full">บันทึก</button></form></div>;
}
