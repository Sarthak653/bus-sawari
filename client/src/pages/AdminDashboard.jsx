import { useState } from 'react';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

const INITIAL_OPERATORS = [
  { id: '1', company: 'Lumbini Yatra Pvt. Ltd.', license: 'NP-DOT-4412', status: 'pending' },
  { id: '2', company: 'Ilam Hill Express', license: 'NP-DOT-4890', status: 'pending' },
  { id: '3', company: 'Greenline Deluxe', license: 'NP-DOT-1024', status: 'approved' },
];

const STATUS_STYLES = {
  pending: 'bg-amber-brand/20 text-amber-800',
  approved: 'bg-teal-brand/15 text-teal-brand',
  suspended: 'bg-red-100 text-red-700',
};

export default function AdminDashboard() {
  const [operators, setOperators] = useState(INITIAL_OPERATORS);

  function updateStatus(id, status) {
    setOperators((prev) => prev.map((op) => (op.id === id ? { ...op, status } : op)));
  }

  const pendingCount = operators.filter((o) => o.status === 'pending').length;

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-navy">Platform Admin</h1>
            <p className="text-sm text-slate-500">Approve bus operators and monitor platform metrics.</p>
          </div>
          <span className="text-xs font-semibold bg-amber-brand/20 text-amber-800 px-3 py-1 rounded-full">
            Preview Data · Connects to /api/v1/admin
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Registered Users', value: '1,240' },
            { label: 'Approved Operators', value: operators.filter((o) => o.status === 'approved').length },
            { label: 'Pending Approvals', value: pendingCount },
            { label: 'Gross Bookings (NPR)', value: '14.2L' },
          ].map((kpi) => (
            <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <div className="text-xs text-slate-500 font-medium">{kpi.label}</div>
              <div className="font-heading font-semibold text-2xl text-navy mt-1">{kpi.value}</div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm overflow-x-auto">
          <h2 className="font-heading font-semibold text-lg text-navy mb-4">Operator Approvals</h2>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-3 pr-4">Company</th>
                <th className="py-3 pr-4">License No</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {operators.map((op) => (
                <tr key={op.id} className="border-b border-slate-100 last:border-none">
                  <td className="py-3 pr-4 font-semibold text-navy">{op.company}</td>
                  <td className="py-3 pr-4">{op.license}</td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_STYLES[op.status]}`}>
                      {op.status}
                    </span>
                  </td>
                  <td className="py-3 flex gap-2">
                    <button
                      onClick={() => updateStatus(op.id, 'approved')}
                      className="bg-teal-brand hover:bg-teal-700 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => updateStatus(op.id, 'suspended')}
                      className="border border-slate-300 hover:bg-cloud text-navy text-xs font-medium px-3 py-1.5 rounded-lg transition"
                    >
                      Reject
                    </button>
                  </td>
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
