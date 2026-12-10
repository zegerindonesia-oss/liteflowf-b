import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { localDB } from '@/lib/local-db';
import { ensureSeedData } from '@/lib/local-db/seed';
import {
  computeMonthlyPayrolls,
  getSalaryForProfile,
  getScheduleForProfile,
  HRISAttendance,
  HRISPayrollSummary,
  HRISSalarySetting,
  HRISSchedule,
  savePayrollRun,
  saveSalaryForProfile,
  saveScheduleForProfile,
} from '@/lib/hris';
import { Users, Clock, Calendar, Banknote, FileText, Printer, Save, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

interface StaffRow {
  id: string;
  full_name: string;
  role: string;
}

const fmtRp = (n: number) => `Rp${Math.round(n || 0).toLocaleString('id-ID')}`;

const HRISManagement = () => {
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [attendance, setAttendance] = useState<HRISAttendance[]>([]);
  const [schedules, setSchedules] = useState<Record<string, HRISSchedule>>({});
  const [salaries, setSalaries] = useState<Record<string, HRISSalarySetting>>({});
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [payrolls, setPayrolls] = useState<HRISPayrollSummary[]>([]);
  const [filterEmp, setFilterEmp] = useState('all');

  const loadAll = async () => {
    await ensureSeedData();
    const profiles = localDB
      .getTable('profiles')
      .filter((p) => p.is_active !== false && !['rider', 'bh_rider', 'sb_rider', 'customer'].includes(p.role)) as StaffRow[];
    setStaff(profiles);

    const logs = (localDB.getTable('hris_attendance') as HRISAttendance[]) || [];
    setAttendance(logs);

    const schMap: Record<string, HRISSchedule> = {};
    const salMap: Record<string, HRISSalarySetting> = {};
    for (const p of profiles) {
      schMap[p.id] = await getScheduleForProfile(p.id);
      salMap[p.id] = await getSalaryForProfile(p.id);
    }
    setSchedules(schMap);
    setSalaries(salMap);

    const pRuns = await computeMonthlyPayrolls(month);
    setPayrolls(pRuns);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const handleSaveSchedule = async (profileId: string) => {
    const sch = schedules[profileId];
    if (!sch) return;
    await saveScheduleForProfile(profileId, sch);
    toast.success('Jadwal kerja berhasil disimpan');
  };

  const handleSaveSalary = async (profileId: string) => {
    const sal = salaries[profileId];
    if (!sal) return;
    await saveSalaryForProfile(profileId, sal);
    setPayrolls(await computeMonthlyPayrolls(month));
    toast.success('Pengaturan gaji berhasil disimpan');
  };

  const handlePrintSlip = (p: HRISPayrollSummary) => {
    const storeName = localDB.getTable('branches')[0]?.name || 'Flow F&B Lite';
    const w = window.open('', '_blank', 'width=420,height=680');
    if (!w) return toast.error('Popup diblokir browser');
    w.document.write(`
      <html><head><title>Slip Gaji - ${p.employee_name}</title>
      <style>
        body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
        h2, h3 { margin: 0; }
        .sub { color: #666; font-size: 12px; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; }
        td { padding: 6px 0; border-bottom: 1px dashed #ddd; }
        .r { text-align: right; font-weight: 600; }
        .tot { font-size: 16px; font-weight: 800; border-top: 2px solid #111; padding-top: 10px; }
      </style></head><body>
      <h2>${storeName}</h2>
      <div class="sub">SLIP GAJI KARYAWAN · Periode ${p.month}</div>
      <table>
        <tr><td>Nama Karyawan</td><td class="r">${p.employee_name}</td></tr>
        <tr><td>Jabatan / Role</td><td class="r">${p.role}</td></tr>
        <tr><td>Kehadiran</td><td class="r">${p.present_days} hari (${p.total_work_hours} jam)</td></tr>
        <tr><td>Terlambat</td><td class="r">${p.late_count}x (${p.total_late_minutes} menit)</td></tr>
        <tr><td>Lembur</td><td class="r">${p.total_overtime_hours} jam</td></tr>
      </table>
      <h3>Rincian Gaji</h3>
      <table>
        <tr><td>Gaji Pokok</td><td class="r">${fmtRp(p.base_pay)}</td></tr>
        <tr><td>Tunjangan</td><td class="r">${fmtRp(p.allowance)}</td></tr>
        <tr><td>Lembur</td><td class="r">${fmtRp(p.overtime_pay)}</td></tr>
        <tr><td>Potongan Terlambat</td><td class="r" style="color:#dc2626">-${fmtRp(p.late_deduction)}</td></tr>
        <tr><td class="tot">Gaji Bersih (Take Home Pay)</td><td class="r tot">${fmtRp(p.net_pay)}</td></tr>
      </table>
      <p class="sub" style="margin-top:24px">Dicetak dari Flow F&amp;B Lite pada ${new Date().toLocaleString('id-ID')}</p>
      <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  const filteredLogs = attendance.filter(
    (a) => a.date.startsWith(month) && (filterEmp === 'all' || a.profile_id === filterEmp)
  );

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">HRIS, Absensi &amp; Payroll SDM</h1>
            <p className="text-sm text-muted-foreground">
              Kelola jadwal kerja, pantau foto absensi kasir, hitung keterlambatan &amp; cetak slip gaji
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs">Periode:</Label>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44 rounded-xl" />
        </div>
      </div>

      <Tabs defaultValue="attendance" className="space-y-4">
        <TabsList className="rounded-2xl p-1 h-auto flex-wrap">
          <TabsTrigger value="attendance" className="rounded-xl gap-1.5"><Clock className="h-4 w-4" /> Riwayat Absensi</TabsTrigger>
          <TabsTrigger value="schedule" className="rounded-xl gap-1.5"><Calendar className="h-4 w-4" /> Jadwal Kerja</TabsTrigger>
          <TabsTrigger value="salary" className="rounded-xl gap-1.5"><Banknote className="h-4 w-4" /> Pengaturan Gaji</TabsTrigger>
          <TabsTrigger value="payroll" className="rounded-xl gap-1.5"><FileText className="h-4 w-4" /> Payroll &amp; Slip Gaji</TabsTrigger>
        </TabsList>

        {/* Tab 1: Attendance History */}
        <TabsContent value="attendance">
          <Card className="rounded-3xl">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Log Absensi Karyawan ({filteredLogs.length})</CardTitle>
              <select
                value={filterEmp}
                onChange={(e) => setFilterEmp(e.target.value)}
                className="h-9 rounded-xl border bg-background px-3 text-sm"
              >
                <option value="all">Semua Karyawan</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name}</option>
                ))}
              </select>
            </CardHeader>
            <CardContent>
              {filteredLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 text-center">
                  Belum ada data absensi pada periode {month}. Karyawan dapat absen dari menu <strong>Absensi Karyawan</strong> di Kasir POS.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-2xl border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="p-3 text-left">Foto</th>
                        <th className="p-3 text-left">Tanggal</th>
                        <th className="p-3 text-left">Nama</th>
                        <th className="p-3 text-left">Clock-In</th>
                        <th className="p-3 text-left">Clock-Out</th>
                        <th className="p-3 text-left">Durasi</th>
                        <th className="p-3 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {filteredLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-muted/30">
                          <td className="p-3">
                            {log.clock_in_photo ? (
                              <img src={log.clock_in_photo} alt={log.employee_name} className="h-11 w-11 rounded-xl object-cover border" />
                            ) : '-'}
                          </td>
                          <td className="p-3 font-medium">{log.date}</td>
                          <td className="p-3 font-bold">{log.employee_name}</td>
                          <td className="p-3">{new Date(log.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</td>
                          <td className="p-3">{log.clock_out ? new Date(log.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Belum'}</td>
                          <td className="p-3">{log.work_minutes ? `${Math.round((log.work_minutes / 60) * 10) / 10} jam` : '-'}</td>
                          <td className="p-3">
                            {log.late_minutes > 0 ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 text-amber-700 px-2.5 py-0.5 text-xs font-bold">
                                <AlertTriangle className="h-3 w-3" /> Telat {log.late_minutes} mnt
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-700 px-2.5 py-0.5 text-xs font-bold">
                                <CheckCircle2 className="h-3 w-3" /> Tepat Waktu
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Schedules */}
        <TabsContent value="schedule">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className="text-base">Jadwal Kerja &amp; Toleransi Keterlambatan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {staff.map((emp) => {
                const sch = schedules[emp.id];
                if (!sch) return null;
                return (
                  <div key={emp.id} className="rounded-2xl border p-4 grid sm:grid-cols-5 gap-3 items-end">
                    <div>
                      <div className="font-bold text-sm">{emp.full_name}</div>
                      <div className="text-xs text-muted-foreground">{emp.role}</div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Jam Masuk</Label>
                      <Input
                        type="time"
                        value={sch.start_time}
                        onChange={(e) => setSchedules((s) => ({ ...s, [emp.id]: { ...sch, start_time: e.target.value } }))}
                        className="rounded-xl"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Jam Pulang</Label>
                      <Input
                        type="time"
                        value={sch.end_time}
                        onChange={(e) => setSchedules((s) => ({ ...s, [emp.id]: { ...sch, end_time: e.target.value } }))}
                        className="rounded-xl"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Toleransi Telat (menit)</Label>
                      <Input
                        type="number"
                        value={sch.grace_minutes}
                        onChange={(e) => setSchedules((s) => ({ ...s, [emp.id]: { ...sch, grace_minutes: Number(e.target.value) || 0 } }))}
                        className="rounded-xl"
                      />
                    </div>
                    <Button onClick={() => handleSaveSchedule(emp.id)} className="rounded-xl">
                      <Save className="h-4 w-4 mr-1.5" /> Simpan
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Salary Settings */}
        <TabsContent value="salary">
          <Card className="rounded-3xl">
            <CardHeader>
              <CardTitle className="text-base">Pengaturan Komponen Gaji &amp; Potongan Terlambat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {staff.map((emp) => {
                const sal = salaries[emp.id];
                if (!sal) return null;
                return (
                  <div key={emp.id} className="rounded-2xl border p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-sm">{emp.full_name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">({emp.role})</span>
                      </div>
                      <Button size="sm" onClick={() => handleSaveSalary(emp.id)} className="rounded-xl">
                        <Save className="h-4 w-4 mr-1.5" /> Simpan Gaji
                      </Button>
                    </div>
                    <div className="grid sm:grid-cols-5 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Tipe Hitungan</Label>
                        <select
                          value={sal.pay_type}
                          onChange={(e) => setSalaries((s) => ({ ...s, [emp.id]: { ...sal, pay_type: e.target.value as any } }))}
                          className="flex h-10 w-full rounded-xl border bg-background px-3 text-sm"
                        >
                          <option value="monthly">Bulanan</option>
                          <option value="daily">Harian (per hadir)</option>
                          <option value="hourly">Per Jam Kerja</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Gaji Pokok (Rp)</Label>
                        <Input
                          type="number"
                          value={sal.base_salary}
                          onChange={(e) => setSalaries((s) => ({ ...s, [emp.id]: { ...sal, base_salary: Number(e.target.value) || 0 } }))}
                          className="rounded-xl"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Tunjangan (Rp)</Label>
                        <Input
                          type="number"
                          value={sal.allowance}
                          onChange={(e) => setSalaries((s) => ({ ...s, [emp.id]: { ...sal, allowance: Number(e.target.value) || 0 } }))}
                          className="rounded-xl"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Lembur / Jam (Rp)</Label>
                        <Input
                          type="number"
                          value={sal.overtime_rate_per_hour}
                          onChange={(e) => setSalaries((s) => ({ ...s, [emp.id]: { ...sal, overtime_rate_per_hour: Number(e.target.value) || 0 } }))}
                          className="rounded-xl"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Potongan Telat / Menit (Rp)</Label>
                        <Input
                          type="number"
                          value={sal.late_penalty_per_minute}
                          onChange={(e) => setSalaries((s) => ({ ...s, [emp.id]: { ...sal, late_penalty_per_minute: Number(e.target.value) || 0 } }))}
                          className="rounded-xl"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Payroll & Payslip */}
        <TabsContent value="payroll">
          <Card className="rounded-3xl">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Perhitungan Payroll Otomatis ({month})</CardTitle>
              <Button
                onClick={async () => {
                  await savePayrollRun(payrolls);
                  toast.success(`Payroll periode ${month} disimpan ke database lokal`);
                }}
                className="rounded-xl"
              >
                <Save className="h-4 w-4 mr-1.5" /> Simpan Payroll Bulan Ini
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-2xl border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="p-3 text-left">Karyawan</th>
                      <th className="p-3 text-right">Hadir</th>
                      <th className="p-3 text-right">Telat</th>
                      <th className="p-3 text-right">Gaji Pokok + Tunj.</th>
                      <th className="p-3 text-right">Lembur</th>
                      <th className="p-3 text-right">Potongan Telat</th>
                      <th className="p-3 text-right">Gaji Bersih</th>
                      <th className="p-3 text-center">Slip Gaji</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {payrolls.map((p) => (
                      <tr key={p.profile_id} className="hover:bg-muted/30">
                        <td className="p-3">
                          <div className="font-bold">{p.employee_name}</div>
                          <div className="text-xs text-muted-foreground">{p.total_work_hours} jam kerja</div>
                        </td>
                        <td className="p-3 text-right">{p.present_days} hr</td>
                        <td className="p-3 text-right">{p.late_count}x ({p.total_late_minutes}m)</td>
                        <td className="p-3 text-right">{fmtRp(p.base_pay + p.allowance)}</td>
                        <td className="p-3 text-right">{fmtRp(p.overtime_pay)}</td>
                        <td className="p-3 text-right text-destructive">-{fmtRp(p.late_deduction)}</td>
                        <td className="p-3 text-right font-extrabold">{fmtRp(p.net_pay)}</td>
                        <td className="p-3 text-center">
                          <Button size="sm" variant="outline" onClick={() => handlePrintSlip(p)} className="rounded-xl">
                            <Printer className="h-3.5 w-3.5 mr-1" /> Cetak Slip
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default HRISManagement;

