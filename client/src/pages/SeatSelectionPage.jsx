import { useState, useEffect } from 'react';
import { Link, useSearchParams, useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

const TEMPLATES = {
  STANDARD_2X2_35: [
    ['A1', 'A2', '', 'B1', 'B2'],
    ['A3', 'A4', '', 'B3', 'B4'],
    ['A5', 'A6', '', 'B5', 'B6'],
    ['A7', 'A8', '', 'B7', 'B8'],
    ['A9', 'A10', '', 'B9', 'B10'],
    ['L1', 'L2', 'L3', 'L4', 'L5'],
  ],
  SOFA_2X1_27: [
    ['A1', 'A2', '', '', 'B1'],
    ['A3', 'A4', '', '', 'B2'],
    ['A5', 'A6', '', '', 'B3'],
    ['A7', 'A8', '', '', 'B4'],
    ['L1', 'L2', 'L3', '', 'L4'],
  ],
  HIACE_14: [
    ['F1', '', '', '', ''],
    ['M1', 'M2', '', 'M3', ''],
    ['M4', 'M5', '', 'M6', ''],
    ['M7', 'M8', 'M9', 'M10', ''],
    ['M11', 'M12', '', 'M13', ''],
  ],
};

const BOOKED = new Set(['A2', 'B1', 'M2']);
const LOCKED = new Set(['B2', 'A3', 'M3']);

export default function SeatSelectionPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialTemplate = params.get('template') || 'STANDARD_2X2_35';
  const fare = Number(params.get('fare') || 1200);
  const operator = params.get('op') || 'Greenline Deluxe';

  const [template, setTemplate] = useState(
    TEMPLATES[initialTemplate] ? initialTemplate : 'STANDARD_2X2_35'
  );
  const [selected, setSelected] = useState([]);
  const [boarding, setBoarding] = useState('Kalanki (07:30 AM)');
  const [dropping, setDropping] = useState('Prithvi Chowk, Pokhara');
  const [secondsLeft, setSecondsLeft] = useState(5 * 60);
  const [error, setError] = useState('');

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  function toggleSeat(code) {
    setError('');
    setSelected((prev) =>
      prev.includes(code) ? prev.filter((s) => s !== code) : [...prev, code]
    );
  }

  function handleContinue() {
    if (selected.length === 0) {
      setError('Select at least 1 seat to hold and continue.');
      return;
    }
    navigate('/checkout', {
      state: { tripId, operator, seats: selected, fare, boarding, dropping },
    });
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const total = selected.length * fare;

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <Link to="/search" className="text-xs text-teal-brand font-medium hover:underline">
              &larr; Back to search results
            </Link>
            <h1 className="font-heading font-semibold text-2xl text-navy mt-1">{operator}</h1>
            <p className="text-xs text-slate-500">Trip ID: {tripId}</p>
          </div>
          <div className="bg-amber-brand/20 border border-amber-brand/50 text-amber-900 rounded-xl px-4 py-2 flex items-center gap-3 text-sm font-medium">
            <span>Seat hold expires in</span>
            <span className="bg-navy text-amber-brand font-heading font-semibold px-2.5 py-0.5 rounded-full">
              {mm}:{ss}
            </span>
          </div>
        </div>

        <div className="grid md:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
          {/* SOP Seat Map */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-heading font-semibold text-base text-navy">Choose Your Seat</h2>
              <select
                value={template}
                onChange={(e) => {
                  setTemplate(e.target.value);
                  setSelected([]);
                }}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-cloud font-medium"
              >
                <option value="STANDARD_2X2_35">STANDARD_2X2_35</option>
                <option value="SOFA_2X1_27">SOFA_2X1_27</option>
                <option value="HIACE_14">HIACE_14</option>
              </select>
            </div>

            <div className="bg-cloud border-2 border-navy rounded-2xl p-5 max-w-sm mx-auto">
              <div className="flex justify-between items-center pb-3 mb-3 border-b border-dashed border-slate-300 text-xs font-semibold text-slate-500">
                <span>ENTRY</span>
                <span className="bg-navy text-white px-2.5 py-1 rounded-md text-[10px]">DRIVER</span>
              </div>
              <div className="space-y-2.5">
                {TEMPLATES[template].map((row, rIdx) => (
                  <div key={rIdx} className="grid grid-cols-5 gap-2">
                    {row.map((code, cIdx) => {
                      if (!code) return <div key={cIdx} />;
                      const isBooked = BOOKED.has(code);
                      const isLocked = LOCKED.has(code);
                      const isSelected = selected.includes(code);
                      return (
                        <button
                          key={code}
                          type="button"
                          disabled={isBooked || isLocked}
                          onClick={() => toggleSeat(code)}
                          className={`h-10 rounded-lg text-xs font-semibold border transition ${
                            isBooked
                              ? 'bg-slate-300 border-slate-400 text-slate-600 cursor-not-allowed'
                              : isLocked
                                ? 'bg-amber-brand/30 border-amber-brand text-amber-900 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-teal-brand border-teal-brand text-white'
                                  : 'bg-white border-slate-300 text-navy hover:border-teal-brand'
                          }`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-4 text-xs mt-5 text-slate-600">
              <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-white border border-slate-300" /> Available</span>
              <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-teal-brand" /> Selected</span>
              <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-amber-brand/40 border border-amber-brand" /> Locked (5m)</span>
              <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded bg-slate-300 border border-slate-400" /> Booked</span>
            </div>
          </div>

          {/* Summary & Points */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="font-heading font-semibold text-base text-navy mb-4">Trip Summary</h2>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Boarding point</label>
                <select
                  value={boarding}
                  onChange={(e) => setBoarding(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option>Kalanki (07:30 AM)</option>
                  <option>Gongabu Bus Park (07:00 AM)</option>
                  <option>Koteshwor (06:45 AM)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Dropping point</label>
                <select
                  value={dropping}
                  onChange={(e) => setDropping(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option>Prithvi Chowk, Pokhara</option>
                  <option>Tourist Bus Park, Lakeside</option>
                </select>
              </div>
            </div>

            <div className="bg-cloud rounded-xl p-4 text-sm space-y-2 mb-5">
              <div className="flex justify-between">
                <span className="text-slate-600">Selected seats</span>
                <strong className="text-navy">{selected.length ? selected.join(', ') : 'None'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Fare per seat</span>
                <strong className="text-navy">NPR {fare.toLocaleString()}</strong>
              </div>
              <hr className="border-slate-300" />
              <div className="flex justify-between text-base">
                <strong className="text-navy">Total</strong>
                <strong className="text-teal-brand">NPR {total.toLocaleString()}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={handleContinue}
              className="w-full bg-teal-brand hover:bg-teal-700 text-white font-semibold py-2.5 rounded-lg transition"
            >
              Lock Seats &amp; Continue
            </button>
            {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
