import { localDB } from './local-db/storage';
import { ensureSeedData, DEFAULT_TENANT_ID } from './local-db/seed';

export interface HRISSchedule {
  id: string;
  profile_id: string;
  shift_name: string;
  start_time: string; // "08:00"
  end_time: string;   // "17:00"
  grace_minutes: number;
  work_days: string[];
  updated_at: string;
}

export interface HRISAttendance {
  id: string;
  profile_id: string;
  employee_name: string;
  date: string; // YYYY-MM-DD
  clock_in: string; // ISO
  clock_in_photo?: string;
  clock_out?: string | null;
  clock_out_photo?: string | null;
  late_minutes: number;
  work_minutes: number;
  overtime_minutes: number;
  status: 'on_time' | 'late';
  notes?: string;
  created_at: string;
}

export interface HRISSalarySetting {
  id: string;
  profile_id: string;
  pay_type: 'monthly' | 'daily' | 'hourly';
  base_salary: number;
  allowance: number;
  overtime_rate_per_hour: number;
  late_penalty_per_minute: number;
  late_penalty_per_incident: number;
  updated_at: string;
}

export interface HRISPayrollSummary {
  profile_id: string;
  employee_name: string;
  role: string;
  month: string;
  present_days: number;
  late_count: number;
  total_late_minutes: number;
  total_work_hours: number;
  total_overtime_hours: number;
  base_pay: number;
  allowance: number;
  overtime_pay: number;
  late_deduction: number;
  net_pay: number;
}

export const DEFAULT_SCHEDULE: Omit<HRISSchedule, 'id' | 'profile_id' | 'updated_at'> = {
  shift_name: 'Reguler',
  start_time: '08:00',
  end_time: '17:00',
  grace_minutes: 15,
  work_days: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'],
};

export const DEFAULT_SALARY: Omit<HRISSalarySetting, 'id' | 'profile_id' | 'updated_at'> = {
  pay_type: 'monthly',
  base_salary: 2500000,
  allowance: 300000,
  overtime_rate_per_hour: 20000,
  late_penalty_per_minute: 1000,
  late_penalty_per_incident: 0,
};

export async function getScheduleForProfile(profileId: string): Promise<HRISSchedule> {
  await ensureSeedData();
  const list = localDB.getTable('hris_schedules') as HRISSchedule[];
  const found = list.find((s) => s.profile_id === profileId);
  if (found) return found;
  return {
    id: `sch-${profileId}`,
    profile_id: profileId,
    ...DEFAULT_SCHEDULE,
    updated_at: new Date().toISOString(),
  };
}

export async function saveScheduleForProfile(profileId: string, patch: Partial<HRISSchedule>): Promise<HRISSchedule> {
  await ensureSeedData();
  const list = [...(localDB.getTable('hris_schedules') as HRISSchedule[])];
  const idx = list.findIndex((s) => s.profile_id === profileId);
  const current = idx >= 0 ? list[idx] : await getScheduleForProfile(profileId);
  const updated: HRISSchedule = { ...current, ...patch, profile_id: profileId, updated_at: new Date().toISOString() };
  if (idx >= 0) list[idx] = updated;
  else list.push(updated);
  await localDB.setTable('hris_schedules', list);
  return updated;
}

export async function getSalaryForProfile(profileId: string): Promise<HRISSalarySetting> {
  await ensureSeedData();
  const list = localDB.getTable('hris_salary_settings') as HRISSalarySetting[];
  const found = list.find((s) => s.profile_id === profileId);
  if (found) return found;
  return {
    id: `sal-${profileId}`,
    profile_id: profileId,
    ...DEFAULT_SALARY,
    updated_at: new Date().toISOString(),
  };
}

export async function saveSalaryForProfile(profileId: string, patch: Partial<HRISSalarySetting>): Promise<HRISSalarySetting> {
  await ensureSeedData();
  const list = [...(localDB.getTable('hris_salary_settings') as HRISSalarySetting[])];
  const idx = list.findIndex((s) => s.profile_id === profileId);
  const current = idx >= 0 ? list[idx] : await getSalaryForProfile(profileId);
  const updated: HRISSalarySetting = { ...current, ...patch, profile_id: profileId, updated_at: new Date().toISOString() };
  if (idx >= 0) list[idx] = updated;
  else list.push(updated);
  await localDB.setTable('hris_salary_settings', list);
  return updated;
}

function parseTimeToTodayDate(hhmm: string, ref: Date): Date {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  const d = new Date(ref);
  d.setHours(h, m, 0, 0);
  return d;
}

export async function clockInEmployee(params: {
  profileId: string;
  employeeName: string;
  photoDataUrl?: string;
  notes?: string;
}): Promise<HRISAttendance> {
  await ensureSeedData();
  const now = new Date();
  const today = new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
  const list = [...(localDB.getTable('hris_attendance') as HRISAttendance[])];

  const openToday = list.find((a) => a.profile_id === params.profileId && a.date === today && !a.clock_out);
  if (openToday) {
    throw new Error(`${params.employeeName} sudah Clock-In hari ini dan belum Clock-Out.`);
  }

  const schedule = await getScheduleForProfile(params.profileId);
  const scheduledStart = parseTimeToTodayDate(schedule.start_time, now);
  const diffMin = Math.floor((now.getTime() - scheduledStart.getTime()) / 60000);
  const lateMinutes = diffMin > schedule.grace_minutes ? diffMin : 0;

  const record: HRISAttendance = {
    id: `att-${Date.now()}`,
    profile_id: params.profileId,
    employee_name: params.employeeName,
    date: today,
    clock_in: now.toISOString(),
    clock_in_photo: params.photoDataUrl || '',
    clock_out: null,
    clock_out_photo: null,
    late_minutes: lateMinutes,
    work_minutes: 0,
    overtime_minutes: 0,
    status: lateMinutes > 0 ? 'late' : 'on_time',
    notes: params.notes || '',
    created_at: now.toISOString(),
  };

  await localDB.setTable('hris_attendance', [record, ...list]);
  return record;
}

export async function clockOutEmployee(params: {
  profileId: string;
  employeeName: string;
  photoDataUrl?: string;
}): Promise<HRISAttendance> {
  await ensureSeedData();
  const now = new Date();
  const list = [...(localDB.getTable('hris_attendance') as HRISAttendance[])];
  const idx = list.findIndex((a) => a.profile_id === params.profileId && !a.clock_out);
  if (idx === -1) {
    throw new Error(`${params.employeeName} belum melakukan Clock-In.`);
  }

  const open = list[idx];
  const inTime = new Date(open.clock_in);
  const workMinutes = Math.max(1, Math.round((now.getTime() - inTime.getTime()) / 60000));

  const schedule = await getScheduleForProfile(params.profileId);
  const scheduledStart = parseTimeToTodayDate(schedule.start_time, inTime);
  const scheduledEnd = parseTimeToTodayDate(schedule.end_time, inTime);
  const scheduledDurationMin = Math.max(60, Math.round((scheduledEnd.getTime() - scheduledStart.getTime()) / 60000));
  const overtimeMinutes = Math.max(0, workMinutes - scheduledDurationMin);

  const updated: HRISAttendance = {
    ...open,
    clock_out: now.toISOString(),
    clock_out_photo: params.photoDataUrl || '',
    work_minutes: workMinutes,
    overtime_minutes: overtimeMinutes,
  };

  list[idx] = updated;
  await localDB.setTable('hris_attendance', list);
  return updated;
}

export async function computeMonthlyPayrolls(monthYYYYMM: string): Promise<HRISPayrollSummary[]> {
  await ensureSeedData();
  const profiles = localDB
    .getTable('profiles')
    .filter((p) => p.is_active !== false && !['rider', 'bh_rider', 'sb_rider', 'customer'].includes(p.role));
  const attendance = (localDB.getTable('hris_attendance') as HRISAttendance[]).filter((a) =>
    a.date.startsWith(monthYYYYMM)
  );

  const summaries: HRISPayrollSummary[] = [];
  for (const p of profiles) {
    const sal = await getSalaryForProfile(p.id);
    const logs = attendance.filter((a) => a.profile_id === p.id);
    const presentDays = new Set(logs.map((l) => l.date)).size;
    const lateLogs = logs.filter((l) => l.late_minutes > 0);
    const lateCount = lateLogs.length;
    const totalLateMin = lateLogs.reduce((s, l) => s + (Number(l.late_minutes) || 0), 0);
    const totalWorkMin = logs.reduce((s, l) => s + (Number(l.work_minutes) || 0), 0);
    const totalOvertimeMin = logs.reduce((s, l) => s + (Number(l.overtime_minutes) || 0), 0);

    const totalWorkHours = Math.round((totalWorkMin / 60) * 10) / 10;
    const totalOvertimeHours = Math.round((totalOvertimeMin / 60) * 10) / 10;

    let basePay = 0;
    if (sal.pay_type === 'monthly') {
      basePay = presentDays > 0 ? sal.base_salary : 0;
    } else if (sal.pay_type === 'daily') {
      basePay = sal.base_salary * presentDays;
    } else {
      basePay = Math.round(sal.base_salary * totalWorkHours);
    }

    const allowance = presentDays > 0 ? sal.allowance : 0;
    const overtimePay = Math.round(totalOvertimeHours * sal.overtime_rate_per_hour);
    const lateDeduction =
      totalLateMin * sal.late_penalty_per_minute + lateCount * sal.late_penalty_per_incident;
    const netPay = Math.max(0, basePay + allowance + overtimePay - lateDeduction);

    summaries.push({
      profile_id: p.id,
      employee_name: p.full_name,
      role: p.role,
      month: monthYYYYMM,
      present_days: presentDays,
      late_count: lateCount,
      total_late_minutes: totalLateMin,
      total_work_hours: totalWorkHours,
      total_overtime_hours: totalOvertimeHours,
      base_pay: basePay,
      allowance,
      overtime_pay: overtimePay,
      late_deduction: lateDeduction,
      net_pay: netPay,
    });
  }
  return summaries;
}

export async function savePayrollRun(summaries: HRISPayrollSummary[]): Promise<void> {
  await ensureSeedData();
  const existing = localDB.getTable('hris_payrolls');
  const now = new Date().toISOString();
  const entries = summaries.map((s) => ({
    id: `pay-${s.month}-${s.profile_id}`,
    tenant_id: DEFAULT_TENANT_ID,
    ...s,
    created_at: now,
  }));
  const filtered = existing.filter(
    (e) => !entries.some((n) => n.id === e.id)
  );
  await localDB.setTable('hris_payrolls', [...entries, ...filtered]);
}

