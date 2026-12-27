import { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

const SAMPLE_TRIPS = [
  {
    id: 'trip-1',
    operator: 'Swift Nepal Travels',
    category: 'sofa',
    categoryLabel: 'Sofa 2x1',
    template: 'SOFA_2X1_27',
    depart: '07:00 AM',
    arrive: '01:30 PM',
    duration: '6h 30m',
    rating: 4.8,
    reviews: 124,
    seatsLeft: 14,
    fare: 1500,
    boarding: 'Sorhakhutte / Kalanki',
    dropping: 'Tourist Bus Park',
    amenities: ['wifi', 'ac', 'charging', 'water'],
  },
  {
    id: 'trip-2',
    operator: 'Greenline Deluxe',
    category: 'tourist',
    categoryLabel: 'Tourist 2x2',
    template: 'STANDARD_2X2_35',
    depart: '07:30 AM',
    arrive: '02:30 PM',
    duration: '7h 00m',
    rating: 4.6,
    reviews: 89,
    seatsLeft: 19,
    fare: 1200,
    boarding: 'Gongabu / Kalanki',
    dropping: 'Prithvi Chowk',
    amenities: ['ac', 'wifi', 'blanket'],
  },
  {
    id: 'trip-3',
    operator: 'Pokhara Express HiAce',
    category: 'hiace',
    categoryLabel: 'HiAce Micro',
    template: 'HIACE_14',
    depart: '09:00 AM',
    arrive: '02:45 PM',
    duration: '5h 45m',
    rating: 4.4,
    reviews: 42,
    seatsLeft: 3,
    fare: 850,
    boarding: 'Gongabu Micro Park',
    dropping: 'Prithvi Chowk',
    amenities: ['ac', 'charging'],
  },
];

const CATEGORIES = [
  { key: 'all', label: 'All Types' },
  { key: 'tourist', label: 'Tourist AC' },
  { key: 'sofa', label: 'Sofa / Luxury' },
  { key: 'hiace', label: 'HiAce / Micro' },
];

const AMENITY_KEYS = ['wifi', 'ac', 'charging', 'water', 'blanket'];

export default function SearchResultsPage() {
  const [params] = useSearchParams();
  const from = params.get('from') || 'Kathmandu';
  const to = params.get('to') || 'Pokhara';
  const date = params.get('date') || '2026-12-25 (AD)';
  const pax = params.get('pax') || '2 Adults';

  const [category, setCategory] = useState('all');
  const [selectedAmenities, setSelectedAmenities] = useState([]);

  function toggleAmenity(code) {
    setSelectedAmenities((prev) =>
      prev.includes(code) ? prev.filter((a) => a !== code) : [...prev, code]
    );
  }

  const filteredTrips = useMemo(() => {
    return SAMPLE_TRIPS.filter((trip) => {
      if (category !== 'all' && trip.category !== category) return false;
      if (selectedAmenities.some((a) => !trip.amenities.includes(a))) return false;
      return true;
    });
  }, [category, selectedAmenities]);

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-navy">
              {from} &rarr; {to}
            </h1>
            <p className="text-sm text-slate-500">
              {date} · {pax} · {filteredTrips.length} bus{filteredTrips.length === 1 ? '' : 'es'} found
            </p>
          </div>
          <Link
            to="/"
            className="text-xs font-medium border border-slate-300 bg-white hover:bg-cloud text-navy px-4 py-2 rounded-lg transition"
          >
            Modify Search
          </Link>
        </div>

        <div className="grid md:grid-cols-[240px_1fr] gap-6 items-start">
          {/* Filters */}
          <aside className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h2 className="font-heading font-semibold text-sm text-navy mb-3">Bus Category</h2>
            <div className="space-y-2 mb-5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setCategory(c.key)}
                  className={`w-full text-left text-xs font-medium px-3 py-2 rounded-lg transition ${
                    category === c.key
                      ? 'bg-navy text-white'
                      : 'bg-cloud text-navy hover:bg-slate-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <h2 className="font-heading font-semibold text-sm text-navy mb-2">Amenities</h2>
            <div className="space-y-2">
              {AMENITY_KEYS.map((code) => (
                <label key={code} className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer capitalize">
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(code)}
                    onChange={() => toggleAmenity(code)}
                    className="accent-teal-brand"
                  />
                  {code}
                </label>
              ))}
            </div>
          </aside>

          {/* Results */}
          <div className="space-y-4">
            {filteredTrips.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center shadow-sm">
                <p className="font-heading font-semibold text-navy mb-1">No buses match your filters</p>
                <p className="text-sm text-slate-500 mb-4">Clear your category or amenity filters to see available trips.</p>
                <button
                  onClick={() => {
                    setCategory('all');
                    setSelectedAmenities([]);
                  }}
                  className="bg-teal-brand hover:bg-teal-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              filteredTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="bg-white border border-slate-200 hover:border-teal-brand rounded-xl p-5 shadow-sm grid md:grid-cols-[1.6fr_0.9fr_0.9fr] gap-4 items-center transition"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="font-heading font-semibold text-base text-navy">{trip.operator}</h3>
                      <span className="text-[11px] font-semibold bg-teal-brand/15 text-teal-brand px-2.5 py-0.5 rounded-full">
                        {trip.categoryLabel}
                      </span>
                      <span className="text-[11px] font-semibold bg-amber-brand/20 text-amber-800 px-2.5 py-0.5 rounded-full">
                        ★ {trip.rating} ({trip.reviews})
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm mb-2">
                      <span className="font-heading font-semibold text-navy">{trip.depart}</span>
                      <span className="flex-1 h-px bg-slate-200 relative text-center">
                        <span className="text-[10px] text-slate-400 bg-white px-2 -top-2 relative">{trip.duration}</span>
                      </span>
                      <span className="font-heading font-semibold text-navy">{trip.arrive}</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-2">
                      {trip.boarding} &rarr; {trip.dropping}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {trip.amenities.map((a) => (
                        <span key={a} className="text-[10px] font-medium bg-cloud text-navy px-2 py-0.5 rounded uppercase">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-center text-xs text-slate-500">
                    <div className="font-semibold text-teal-brand">{trip.seatsLeft} seats left</div>
                    <code className="text-[11px] bg-cloud px-1.5 py-0.5 rounded mt-1 inline-block">{trip.template}</code>
                  </div>

                  <div className="md:text-right">
                    <div className="font-heading font-semibold text-xl text-navy">
                      NPR {trip.fare.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400 mb-2">per seat</div>
                    <Link
                      to={`/trips/${trip.id}/seats?template=${encodeURIComponent(trip.template)}&fare=${trip.fare}&op=${encodeURIComponent(trip.operator)}`}
                      className="inline-block bg-teal-brand hover:bg-teal-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
                    >
                      Select Seats
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
