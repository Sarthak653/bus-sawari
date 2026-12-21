const tokens = [
  { name: 'Navy', hex: '#14213D', swatch: 'bg-navy text-white' },
  { name: 'Amber', hex: '#F5A524', swatch: 'bg-amber-brand text-navy' },
  { name: 'Teal', hex: '#0E9F8E', swatch: 'bg-teal-brand text-white' },
  { name: 'Cloud', hex: '#EEF1F7', swatch: 'bg-cloud text-navy border border-slate-300' },
];

export default function App() {
  return (
    <div className="min-h-screen bg-cloud text-navy flex flex-col">
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white text-teal-brand font-heading font-bold flex items-center justify-center">
            BS
          </div>
          <span className="font-heading font-semibold text-xl tracking-tight">bus-sawari</span>
        </div>
        <span className="text-xs font-medium bg-teal-brand px-3 py-1 rounded-full">
          Slice 01 · Scaffold
        </span>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200">
          <h1 className="text-3xl font-heading font-semibold text-navy mb-2">
            Bus Sawari Design System Ready
          </h1>
          <p className="text-slate-600 mb-6">
            PERN project scaffold with Tailwind CSS brand tokens, Poppins headings, and Inter body typography.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {tokens.map((t) => (
              <div key={t.name} className="rounded-xl overflow-hidden border border-slate-200">
                <div className={`h-20 flex items-end p-3 font-heading font-semibold text-sm ${t.swatch}`}>
                  {t.name}
                </div>
                <div className="bg-white px-3 py-2 text-xs text-slate-600 font-medium">
                  {t.hex}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
