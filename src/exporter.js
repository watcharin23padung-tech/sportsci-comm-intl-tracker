export async function exportSheets(filename, sheets) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    const ws = s.aoa ? XLSX.utils.aoa_to_sheet(s.aoa) : XLSX.utils.json_to_sheet(s.rows.length ? s.rows : [{ '': 'ไม่มีข้อมูล' }]);
    const width = (s.aoa || [Object.keys(s.rows[0] || {})])[0]?.length || 1;
    ws['!cols'] = Array.from({ length: width }, () => ({ wch: 24 }));
    XLSX.utils.book_append_sheet(wb, ws, s.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
  }
  XLSX.writeFile(wb, filename);
}
