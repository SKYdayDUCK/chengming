(() => {
  'use strict';
  const key = 'chengming_employee_v1';
  function saved() {
    let record;
    try { record = JSON.parse(localStorage.getItem(key) || 'null'); } catch {}
    return record;
  }
  function nameOf(record) {
    return typeof record?.name === 'string' ? record.name.trim().slice(0, 12) : '';
  }
  function read() {
    const record = saved();
    const name = nameOf(record);
    const kind = record?.infected === true ? 'employee' : name ? 'offer' : 'visitor';
    return { name, kind };
  }
  function owner() {
    const record = saved();
    if (record?.infected !== true) return '';
    return typeof record.employmentId === 'string' && record.employmentId
      ? 'id/' + record.employmentId : 'legacy/' + nameOf(record);
  }
  window.CMEmployee = { key, read, owner };
})();
