import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

const CITIES = ['Kathmandu', 'Pokhara', 'Chitwan', 'Butwal', 'Lumbini', 'Biratnagar', 'Dharan'];

export default function LandingPage() {
  const [calMode, setCalMode] = useState('AD');
  const [fromCity, setFromCity] = useState('Kathmandu');
  const [toCity, setToCity] = useState('Pokhara');
  const [passengers, setPassengers] = useState('2 Adults');
  const [notice, setNotice] = useState('');

  function handleSearch(e) {
    e.preventDefault();
    setNotice(
      `Search ready: ${fromCity} → ${toCity} (${calMode === 'AD' ? '2026-12-25 AD' : '2083-09-10 BS'}, ${passengers}). Live trip results connect in Slice 05!`
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      {/* Hero */}
      <div className="relative">
        <Navbar transparent />
        <section
          className="min-h-[460px] flex items-center px-6 md:px-14 pt-28 pb-16 text-white bg-cover bg-center"
          style={{
            backgroundImage:
              "linear-gradient(100deg, rgba(20,33,61,0.90) 0%, rgba(20,33,61,0.55) 55%, rgba(20,33,61,0.30) 100%), url('https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1600&q=80')",
          }}
        >
          <div className="max-w-xl">
            <h1 className="font-heading font-semibold text-4xl md:text-5xl leading-tight mb-4">
              BOOK YOUR BUS
              <br />
              by <span className="text-teal-brand">bus-sawari</span>
            </h1>
            <p className="text-white/90 text-base md:text-lg mb-7">
              Fast, reliable intercity bus ticket booking across Nepal — Kathmandu to Pokhara, Chitwan, Lumbini, Butwal &amp; beyond.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/login"
                className="bg-red-600 hover:bg-red-700 text-white font-medium px-6 py-2.5 rounded-full transition"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="bg-white hover:bg-cloud text-navy font-medium px-6 py-2.5 rounded-full transition"
              >
                Sign Up
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* About + Search Strip */}
      <section id="about" className="bg-navy text-white px-6 md:px-14 py-14 flex-1">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-[300px_1fr] gap-8 items-center mb-12">
            <img
              src="https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=800&q=80"
              alt="Nepal intercity bus"
              className="w-full h-52 object-cover rounded-2xl border border-white/15"
            />
            <div>
              <h2 className="font-heading font-semibold text-2xl md:text-3xl mb-3">
                About Bus Sawari
              </h2>
              <p className="text-white/80 mb-2">
                <strong className="text-white">bus-sawari</strong> is an online bus ticket booking platform tailored for Nepal’s highways.
              </p>
              <p className="text-white/80">
                Compare Tourist, Sofa, AC, Deluxe, and HiAce buses, toggle between{' '}
                <strong className="text-amber-brand">AD &amp; Bikram Sambat (BS)</strong> dates, lock your SOP-standardized seat, and board with a QR e-ticket.
              </p>
            </div>
          </div>

          {/* Search Strip */}
          <form
            onSubmit={handleSearch}
            className="grid grid-cols-1 md:grid-cols-[1.2fr_1.2fr_1.2fr_0.9fr_auto] gap-3 bg-white/10 border border-white/15 p-3.5 rounded-2xl"
          >
            <div className="bg-cloud text-navy rounded-xl px-4 py-2.5">
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">From</label>
              <select
                value={fromCity}
                onChange={(e) => setFromCity(e.target.value)}
                className="w-full bg-transparent font-semibold text-sm outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="bg-cloud text-navy rounded-xl px-4 py-2.5">
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">To</label>
              <select
                value={toCity}
                onChange={(e) => setToCity(e.target.value)}
                className="w-full bg-transparent font-semibold text-sm outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="bg-cloud text-navy rounded-xl px-4 py-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold uppercase text-slate-500">Date</span>
                <div className="inline-flex bg-navy rounded-full p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setCalMode('AD')}
                    className={`px-2 py-0.5 rounded-full ${
                      calMode === 'AD' ? 'bg-amber-brand text-navy' : 'text-white'
                    }`}
                  >
                    AD
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalMode('BS')}
                    className={`px-2 py-0.5 rounded-full ${
                      calMode === 'BS' ? 'bg-amber-brand text-navy' : 'text-white'
                    }`}
                  >
                    BS
                  </button>
                </div>
              </div>
              <div className="font-semibold text-sm">
                {calMode === 'AD' ? '2026-12-25 (AD)' : '2083-09-10 (BS)'}
              </div>
            </div>

            <div className="bg-cloud text-navy rounded-xl px-4 py-2.5">
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">Passengers</label>
              <select
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
                className="w-full bg-transparent font-semibold text-sm outline-none"
              >
                <option>1 Adult</option>
                <option>2 Adults</option>
                <option>3 Adults</option>
                <option>4 Adults</option>
              </select>
            </div>

            <button
              type="submit"
              className="bg-teal-brand hover:bg-teal-700 text-white font-semibold px-7 py-3 rounded-xl transition"
            >
              Search
            </button>
          </form>

          {notice && (
            <div className="mt-4 bg-amber-brand/20 border border-amber-brand/50 text-amber-100 rounded-xl px-4 py-3 text-sm">
              {notice}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
