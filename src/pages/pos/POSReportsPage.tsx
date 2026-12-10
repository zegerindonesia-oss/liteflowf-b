import { POSPageShell } from '@/components/pos/POSPageShell';
import POSBackOfficeReports from '@/pages/reports/POSBackOfficeReports';

const POSReportsPage = () => {
  return (
    <POSPageShell title="Laporan Penjualan">
      {() => <POSBackOfficeReports />}
    </POSPageShell>
  );
};
export default POSReportsPage;
