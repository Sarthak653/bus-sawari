import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

const SAMPLE_FLEET = [
  { id: '1', reg: 'BA 1 PA 1024', category: 'Tourist AC', template: 'STANDARD_2X2_35', route: 'Kathmandu → Pokhara', booked: '24 / 35' },
  { id: '2', reg: 'BA 2 PA 2288', category: 'Sofa Luxury', template: 'SOFA_2X1_27', route: 'Kathmandu → Chitwan', booked: '18 / 27' },
  { id: '3', reg: 'BA 3 PA 9910', category: 'HiAce Micro', template: 'HIACE_14', route: 'Pokhara → Butwal', booked: '11 / 14' },
];

export default function OperatorDashboard() {
  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-navy">Operator Dashboard</h1>
            <p className="text-sm text-slate-500">Manage your fleet, SOP seat templates, and trip schedules.</p>
          </div>
          <span className="text-xs font-semibold bg-teal-brand/15 text-teal-brand px-3 py-1 rounded-full">
            Preview Data · Connects to /api/v1/operator
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Active Buses', value: '6' },
            { label: 'Scheduled Trips', value: '14' },
            { label: 'Tickets Sold', value: '318' },
            { label: 'Revenue (NPR)', value: '3.8L' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">{kpi.label}</div>
              <div className="font-heading font-semibold text-2xl text-navy mt-1">{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm overflow-x-auto">
          <h2 className="font-heading font-semibold text-lg text-navy mb-4">Fleet &amp; Scheduled Trips</h2>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Bus / Reg No</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 pr-4">SOP Template</th>
                <th className="py-3 pr-4">Route</th>
                <th className="py-3">Booked</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_FLEET.map((bus) => (
                <tr key={bus.id} className="border-b border-slate-100 last:border-none">
                  <td className="py-3 pr-4 font-semibold text-navy">{bus.reg}</td>
                  <td className="py-3 pr-4">{bus.category}</td>
                  <td className="py-3 pr-4">
                    <code className="bg-cloud text-navy text-xs px-2 py-0.5 rounded">{bus.template}</code>
                  </td>
                  <td className="py-3 pr-4">{bus.route}</td>
                  <td className="py-3 font-medium text-teal-brand">{bus.booked}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <Footer />
    </div>
  );
}
