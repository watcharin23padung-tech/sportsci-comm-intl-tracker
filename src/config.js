export const OPT = {
  workTypes: ['ข่าวประชาสัมพันธ์', 'ภาพนิ่ง', 'วิดีโอ', 'กราฟิก/อินโฟกราฟิก', 'ดูแลโสตทัศนูปกรณ์',
    'สื่อสารภายใน (Newsletter/Town Hall)', 'Press Release ผลงานวิจัย', 'Success Story', 'อื่น ๆ'],
  channels: ['FB คณะ', 'FB Fitness', 'เว็บไซต์คณะ', 'LinkedIn มหาวิทยาลัย', 'sustainability.buu.ac.th',
    'YouTube', 'TikTok', 'Instagram', 'LINE', 'สื่อภายใน', 'สื่อภายนอก', 'อื่น ๆ'],
  workStatus: ['วางแผน', 'กำลังดำเนินการ', 'เสร็จสิ้น', 'เผยแพร่แล้ว', 'ยกเลิก'],
  lang: ['TH', 'EN', 'TH/EN'],
  projectStatus: ['วางแผน', 'กำลังดำเนินการ', 'รอตรวจ', 'เสร็จสิ้น', 'ระงับ'],
  reqStatus: ['รับเรื่อง', 'กำลังดำเนินการ', 'เสร็จสิ้น', 'ปฏิเสธ/ยกเลิก'],
  agreementTypes: ['MOU', 'MOA', 'LOI', 'ข้อตกลงอื่น ๆ'],
  agreementStatus: ['กำลังเจรจา', 'รอลงนาม', 'ลงนามแล้ว/มีผล', 'หมดอายุ', 'ยกเลิก'],
  activityTypes: ['ประชุมวิชาการ', 'รับคณะเยือน', 'เดินทางไปต่างประเทศ', 'ลงนามความร่วมมือ',
    'กิจกรรมสนับสนุนอุตสาหกรรม', 'อบรม/สัมมนา', 'อื่น ๆ'],
  activityStatus: ['วางแผน', 'กำลังดำเนินการ', 'เสร็จสิ้น', 'ยกเลิก'],
  personTypes: ['นิสิต', 'อาจารย์', 'Visiting Professor/Scholar', 'บุคลากร'],
  direction: ['Inbound', 'Outbound'],
  levels: ['ปริญญาตรี', 'ปริญญาโท', 'ปริญญาเอก', 'Non-degree'],
  fsStatus: ['กำลังศึกษา', 'สำเร็จการศึกษา', 'พักการศึกษา', 'พ้นสภาพ'],
  taskStatus: ['ยังไม่เริ่ม', 'กำลังดำเนินการ', 'เสร็จสิ้น'],
  reachChannels: ['FB คณะ', 'FB Fitness', 'เว็บไซต์คณะ', 'YouTube', 'TikTok', 'Instagram', 'LINE', 'LinkedIn มหาวิทยาลัย'],
  units: [['comm', 'ฝ่ายสื่อสารองค์กร'], ['intl', 'ฝ่ายวิเทศสัมพันธ์'], ['both', 'ทั้งสองฝ่าย'], ['other', 'อื่น ๆ (เช่น นิสิตฝึกงาน)']],
  roles: [['admin', 'หัวหน้าฝ่าย (ผู้ดูแลระบบ)'], ['comm', 'เจ้าหน้าที่สื่อสารองค์กร'], ['intl', 'เจ้าหน้าที่วิเทศสัมพันธ์'],
    ['viewer', 'ผู้บริหาร/ดูอย่างเดียว'], ['none', 'ไม่มีบัญชีเข้าระบบ']],
};

// Field types: text, textarea, date, month, select, multi, number, bool, staff, kpis, agreement, activity, link, progress, files
export const TABLES = {
  comm_works: {
    table: 'comm_works', unit: 'comm', title: 'งานประจำ', dateField: 'work_date', order: ['work_date', false],
    statusField: 'status', statusOptions: OPT.workStatus,
    fields: [
      { k: 'work_date', label: 'วันที่', type: 'date', required: true },
      { k: 'title', label: 'ชื่องาน/หัวข้อข่าว', type: 'text', required: true, wide: true },
      { k: 'work_type', label: 'ประเภทงาน', type: 'select', options: OPT.workTypes },
      { k: 'language', label: 'ภาษา', type: 'select', options: OPT.lang },
      { k: 'channels', label: 'ช่องทางเผยแพร่', type: 'multi', options: OPT.channels, wide: true },
      { k: 'assignee_id', label: 'ผู้รับผิดชอบ', type: 'staff' },
      { k: 'status', label: 'สถานะ', type: 'select', options: OPT.workStatus },
      { k: 'link', label: 'ลิงก์ผลงาน', type: 'link', wide: true },
      { k: 'kpi_ids', label: 'นับเป็นผลตัวชี้วัด', type: 'kpis', wide: true },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['work_date', 'title', 'work_type', 'channels', 'assignee_id', 'status', 'link', 'kpi_ids'],
    defaults: { status: 'กำลังดำเนินการ', language: 'TH', channels: [] },
  },
  comm_projects: {
    table: 'comm_projects', unit: 'comm', title: 'โครงการพิเศษ', dateField: 'due_date', order: ['due_date', true],
    statusField: 'status', statusOptions: OPT.projectStatus,
    fields: [
      { k: 'name', label: 'ชื่อโครงการ', type: 'text', required: true, wide: true },
      { k: 'description', label: 'รายละเอียด', type: 'textarea', wide: true },
      { k: 'start_date', label: 'วันเริ่ม', type: 'date' },
      { k: 'due_date', label: 'กำหนดส่ง', type: 'date' },
      { k: 'progress', label: 'ความคืบหน้า (%)', type: 'progress' },
      { k: 'status', label: 'สถานะ', type: 'select', options: OPT.projectStatus },
      { k: 'assignee_id', label: 'ผู้รับผิดชอบ', type: 'staff' },
      { k: 'link', label: 'ลิงก์', type: 'link' },
      { k: 'attachments', label: 'ไฟล์แนบ', type: 'files', wide: true },
      { k: 'kpi_ids', label: 'นับเป็นผลตัวชี้วัด (เมื่อเสร็จสิ้น)', type: 'kpis', wide: true },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['name', 'due_date', 'progress', 'assignee_id', 'status', 'attachments', 'kpi_ids'],
    defaults: { status: 'กำลังดำเนินการ', progress: 0, attachments: [] },
  },
  comm_requests: {
    table: 'comm_requests', unit: 'comm', title: 'คำขอใช้บริการ', dateField: 'request_date', order: ['request_date', false],
    statusField: 'status', statusOptions: OPT.reqStatus,
    fields: [
      { k: 'request_date', label: 'วันที่รับเรื่อง', type: 'date', required: true },
      { k: 'requester_unit', label: 'หน่วยงานที่ขอ', type: 'text', required: true },
      { k: 'requester_name', label: 'ผู้ขอ', type: 'text' },
      { k: 'needed_date', label: 'วันที่ต้องใช้', type: 'date' },
      { k: 'detail', label: 'สิ่งที่ขอ', type: 'textarea', required: true, wide: true },
      { k: 'assignee_id', label: 'ผู้รับผิดชอบ', type: 'staff' },
      { k: 'status', label: 'สถานะ', type: 'select', options: OPT.reqStatus },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['request_date', 'requester_unit', 'detail', 'needed_date', 'assignee_id', 'status'],
    defaults: { status: 'รับเรื่อง' },
  },
  comm_reach: {
    table: 'comm_reach', unit: 'comm', title: 'ยอดเข้าถึงรายเดือน', dateField: 'month', order: ['month', false],
    fields: [
      { k: 'month', label: 'เดือน', type: 'month', required: true },
      { k: 'channel', label: 'ช่องทาง', type: 'select', options: OPT.reachChannels, required: true },
      { k: 'posts', label: 'จำนวนโพสต์', type: 'number' },
      { k: 'reach', label: 'การเข้าถึง (Reach)', type: 'number' },
      { k: 'views', label: 'ยอดวิว', type: 'number' },
      { k: 'engagement', label: 'การมีส่วนร่วม (ไลก์/แชร์/คอมเมนต์)', type: 'number' },
      { k: 'followers', label: 'ผู้ติดตาม ณ สิ้นเดือน', type: 'number' },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['month', 'channel', 'posts', 'reach', 'views', 'engagement', 'followers'],
    defaults: {},
  },
  intl_agreements: {
    table: 'intl_agreements', unit: 'intl', title: 'ทะเบียนข้อตกลงความร่วมมือ (MOU/MOA)', dateField: null, order: ['expiry_date', true],
    statusField: 'status', statusOptions: OPT.agreementStatus,
    fields: [
      { k: 'institution', label: 'ชื่อสถาบัน', type: 'text', required: true, wide: true },
      { k: 'country', label: 'ประเทศ', type: 'text' },
      { k: 'agreement_type', label: 'ประเภทข้อตกลง', type: 'select', options: OPT.agreementTypes },
      { k: 'signed_date', label: 'วันลงนาม', type: 'date' },
      { k: 'expiry_date', label: 'วันหมดอายุ', type: 'date' },
      { k: 'status', label: 'สถานะ', type: 'select', options: OPT.agreementStatus },
      { k: 'top500', label: 'มหาวิทยาลัยใน 500 อันดับแรกของโลก', type: 'bool' },
      { k: 'contact', label: 'ผู้ประสานงาน', type: 'text' },
      { k: 'link', label: 'ลิงก์เอกสาร', type: 'link' },
      { k: 'attachments', label: 'ไฟล์แนบ', type: 'files', wide: true },
      { k: 'kpi_ids', label: 'นับเป็นผลตัวชี้วัด (เมื่อลงนามแล้ว)', type: 'kpis', wide: true },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['institution', 'country', 'agreement_type', 'signed_date', 'expiry_date', 'status', 'top500'],
    defaults: { status: 'กำลังเจรจา', agreement_type: 'MOU', top500: false, attachments: [] },
  },
  intl_activities: {
    table: 'intl_activities', unit: 'intl', title: 'กิจกรรมต่างประเทศ', dateField: 'activity_date', order: ['activity_date', false],
    statusField: 'status', statusOptions: OPT.activityStatus,
    fields: [
      { k: 'title', label: 'ชื่อกิจกรรม', type: 'text', required: true, wide: true },
      { k: 'activity_type', label: 'ประเภท', type: 'select', options: OPT.activityTypes },
      { k: 'status', label: 'สถานะ', type: 'select', options: OPT.activityStatus },
      { k: 'activity_date', label: 'วันเริ่ม', type: 'date', required: true },
      { k: 'end_date', label: 'วันสิ้นสุด', type: 'date' },
      { k: 'institution', label: 'สถาบันคู่ร่วม', type: 'text' },
      { k: 'country', label: 'ประเทศ', type: 'text' },
      { k: 'agreement_id', label: 'ภายใต้ข้อตกลง', type: 'agreement' },
      { k: 'participants', label: 'ผู้เข้าร่วม', type: 'text' },
      { k: 'top500', label: 'ร่วมกับมหาวิทยาลัย Top 500 โลก', type: 'bool' },
      { k: 'logo_presented', label: 'มีการนำเสนอตราสัญลักษณ์คณะ/มหาวิทยาลัย', type: 'bool' },
      { k: 'industry_support', label: 'เป็นการสนับสนุนอุตสาหกรรม (ที่ปรึกษา/ช่วยเหลือ)', type: 'bool' },
      { k: 'link', label: 'ลิงก์', type: 'link' },
      { k: 'attachments', label: 'ไฟล์แนบ', type: 'files', wide: true },
      { k: 'kpi_ids', label: 'นับเป็นผลตัวชี้วัด', type: 'kpis', wide: true },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['activity_date', 'title', 'activity_type', 'institution', 'country', 'status', 'kpi_ids'],
    defaults: { status: 'วางแผน', top500: false, logo_presented: false, industry_support: false, attachments: [] },
  },
  intl_exchanges: {
    table: 'intl_exchanges', unit: 'intl', title: 'การแลกเปลี่ยนบุคลากรและนิสิต', dateField: 'start_date', order: ['start_date', false],
    fields: [
      { k: 'person_name', label: 'ชื่อ-สกุล', type: 'text', required: true },
      { k: 'person_type', label: 'ประเภทบุคคล', type: 'select', options: OPT.personTypes, required: true },
      { k: 'direction', label: 'ทิศทาง', type: 'select', options: OPT.direction, required: true },
      { k: 'institution', label: 'สถาบันคู่ร่วม', type: 'text' },
      { k: 'country', label: 'ประเทศ', type: 'text' },
      { k: 'agreement_id', label: 'ภายใต้ข้อตกลง', type: 'agreement' },
      { k: 'start_date', label: 'วันเริ่ม', type: 'date', required: true },
      { k: 'end_date', label: 'วันสิ้นสุด', type: 'date' },
      { k: 'program', label: 'โครงการ/หลักสูตร', type: 'text', wide: true },
      { k: 'kpi_ids', label: 'นับเป็นผลตัวชี้วัด', type: 'kpis', wide: true },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['start_date', 'person_name', 'person_type', 'direction', 'institution', 'country', 'kpi_ids'],
    defaults: { person_type: 'นิสิต', direction: 'Outbound' },
  },
  intl_foreign_students: {
    table: 'intl_foreign_students', unit: 'intl', title: 'ผู้เรียนชาวต่างชาติ', dateField: 'enroll_date', order: ['enroll_date', false],
    statusField: 'status', statusOptions: OPT.fsStatus,
    fields: [
      { k: 'student_name', label: 'ชื่อ-สกุล', type: 'text', required: true },
      { k: 'nationality', label: 'สัญชาติ', type: 'text' },
      { k: 'program', label: 'หลักสูตร', type: 'text', wide: true },
      { k: 'level', label: 'ระดับ', type: 'select', options: OPT.levels },
      { k: 'is_degree', label: 'หลักสูตรระดับปริญญา (Degree)', type: 'bool' },
      { k: 'enroll_date', label: 'วันที่เข้าศึกษา', type: 'date', required: true },
      { k: 'status', label: 'สถานะ', type: 'select', options: OPT.fsStatus },
      { k: 'kpi_ids', label: 'นับเป็นผลตัวชี้วัด', type: 'kpis', wide: true },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['enroll_date', 'student_name', 'nationality', 'program', 'level', 'status', 'kpi_ids'],
    defaults: { level: 'ปริญญาตรี', is_degree: true, status: 'กำลังศึกษา' },
  },
  intl_tasks: {
    table: 'intl_tasks', unit: 'intl', title: 'งานที่ต้องทำต่อ', dateField: 'due_date', order: ['due_date', true],
    statusField: 'status', statusOptions: OPT.taskStatus,
    fields: [
      { k: 'title', label: 'สิ่งที่ต้องทำ', type: 'text', required: true, wide: true },
      { k: 'agreement_id', label: 'ความร่วมมือ', type: 'agreement' },
      { k: 'activity_id', label: 'กิจกรรม', type: 'activity' },
      { k: 'due_date', label: 'กำหนดส่ง', type: 'date' },
      { k: 'assignee_id', label: 'ผู้รับผิดชอบ', type: 'staff' },
      { k: 'status', label: 'สถานะ', type: 'select', options: OPT.taskStatus },
      { k: 'note', label: 'หมายเหตุ', type: 'textarea', wide: true },
    ],
    columns: ['due_date', 'title', 'agreement_id', 'activity_id', 'assignee_id', 'status'],
    defaults: { status: 'ยังไม่เริ่ม' },
  },
  staff: {
    table: 'staff', unit: 'admin', title: 'รายชื่อบุคลากร', dateField: null, order: ['created_at', true],
    fields: [
      { k: 'full_name', label: 'ชื่อ-สกุล', type: 'text', required: true, wide: true },
      { k: 'position', label: 'ตำแหน่ง', type: 'text', wide: true },
      { k: 'unit', label: 'สังกัดฝ่าย', type: 'pairs', options: OPT.units },
      { k: 'role', label: 'สิทธิ์ในระบบ', type: 'pairs', options: OPT.roles },
      { k: 'email', label: 'อีเมลที่ใช้เข้าระบบ', type: 'text', wide: true, hint: 'เมื่อคนนี้สมัครด้วยอีเมลนี้ ระบบจะให้สิทธิ์ตามที่กำหนดโดยอัตโนมัติ' },
      { k: 'active', label: 'ยังปฏิบัติงานอยู่', type: 'bool' },
    ],
    columns: ['full_name', 'position', 'unit', 'role', 'email', 'active'],
    defaults: { unit: 'comm', role: 'none', active: true },
  },
};

/** Suggest KPI tags from a record's content (by unit + seq of the seeded KPIs) */
export function suggestKpis(table, row, kpis) {
  const pick = (unit, seq) => kpis.find((k) => k.unit === unit && k.seq === seq)?.id;
  const out = [];
  const ch = row.channels || [];
  const type = row.work_type || '';
  const en = row.language === 'EN' || row.language === 'TH/EN';
  if (table === 'comm_works') {
    if (ch.includes('LinkedIn มหาวิทยาลัย')) out.push(pick('comm', 1));
    if (ch.includes('sustainability.buu.ac.th') && en) out.push(pick('comm', 2));
    if (type === 'Success Story') out.push(pick('comm', 5));
    if (type === 'Press Release ผลงานวิจัย') out.push(pick('comm', 6));
    if (type.startsWith('สื่อสารภายใน')) out.push(pick('comm', 7));
  }
  if (table === 'intl_exchanges') {
    if (row.person_type === 'นิสิต') out.push(pick('intl', 2), pick('intl', 3));
    if (row.person_type === 'อาจารย์') out.push(pick('intl', 4));
    if (row.person_type === 'Visiting Professor/Scholar') out.push(pick('intl', 8));
  }
  if (table === 'intl_foreign_students' && row.is_degree) out.push(pick('intl', 1));
  if (table === 'intl_activities') {
    if (row.industry_support) out.push(pick('intl', 5));
    if (row.top500) out.push(pick('intl', 6));
    if (row.logo_presented) out.push(pick('intl', 7));
  }
  return [...new Set(out.filter(Boolean))];
}
