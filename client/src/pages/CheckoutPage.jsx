import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state || {};

  const tripId = state.tripId || 'demo-trip';
  const operator = state.operator || 'Greenline Deluxe';
  const seats = state.seats?.length ? state.seats : ['A1'];
  const fare = Number(state.fare || 1200);
  const boarding = state.boarding || 'Kalanki (07:30 AM)';
  const dropping = state.dropping || 'Prithvi Chowk, Pokhara';
  const total = seats.length * fare;

  const [passengers, setPassengers] = useState(
    seats.map((seat) => ({ seat_code: seat, passenger_name: '', passenger_age: '' }))
  );
  const [provider, setProvider] = useState('esewa');
  const [error, setError] = useState('');

  function updatePassenger(idx, field, value) {
    setPassengers((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));
  }

  function handlePay(e) {
    e.preventDefault();
    if (passengers.some((p) => !p.passenger_name.trim())) {
      setError('Please enter a name for every passenger.');
      return;
    }
    setError('');
    const bookingId = `BS-${Date.now().toString().slice(-6)}`;
    navigate(`/bookings/${bookingId}`, {
      state: { bookingId, tripId, operator, seats, boarding, dropping, total, provider, passengers },
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8">
        <Link to={`/trips/${tripId}/seats`} className="text-xs text-teal-brand font-medium hover:underline">
          &larr; Back to seat selection
        </Link>
        <h1 className="font-heading font-semibold text-2xl text-navy mt-1 mb-6">Checkout &amp; Payment</h1>

        <form onSubmit={handlePay} className="grid md:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <h2 className="font-heading font-semibold text-base text-navy mb-4">Passenger Details</h2>
              <div className="space-y-4">
                {passengers.map((p, idx) => (
                  <div key={p.seat_code} className="grid sm:grid-cols-[auto_1fr_100px] gap-3 items-center">
                    <span className="bg-navy text-amber-brand text-xs font-semibold px-3 py-2 rounded-lg text-center">
                      {p.seat_code}
                    </span>
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={p.passenger_name}
                      onChange={(e) => updatePassenger(idx, 'passenger_name', e.target.value)}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="1"
                      max="120"
                      placeholder="Age"
                      value={p.passenger_age}
                      onChange={(e) => updatePassenger(idx, 'passenger_age', e.target.value)}
                      className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <h2 className="font-heading font-semibold text-base text-navy mb-3">Payment Method</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setProvider('esewa')}
                  className={`border-2 rounded-xl p-4 text-left transition ${
                    provider === 'esewa' ? 'border-teal-brand bg-teal-brand/5' : 'border-slate-200'
                  }`}
                >
                  <div className="font-heading font-semibold text-sm text-navy">eSewa ePay v2 Sandbox</div>
                  <div className="text-xs text-slate-500 mt-1">HMAC-SHA256 verified test payment</div>
                </button>
                <button
                  type="button"
                  onClick={() => setProvider('simulated')}
                  className={`border-2 rounded-xl p-4 text-left transition ${
                    provider === 'simulated' ? 'border-teal-brand bg-teal-brand/5' : 'border-slate-200'
                  }`}
                >
                  <div className="font-heading font-semibold text-sm text-navy">Simulated Demo Pay</div>
                  <div className="text-xs text-slate-500 mt-1">Instant confirmation for offline demo</div>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="font-heading font-semibold text-base text-navy mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm mb-5">
              <div className="flex justify-between"><span className="text-slate-600">Operator</span><strong className="text-navy">{operator}</strong></div>
              <div className="flex justify-between"><span className="text-slate-600">Seats</span><strong className="text-navy">{seats.join(', ')}</strong></div>
              <div className="flex justify-between"><span className="text-slate-600">Boarding</span><span className="text-navy text-right">{boarding}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Dropping</span><span className="text-navy text-right">{dropping}</span></div>
              <hr className="border-slate-200 my-2" />
              <div className="flex justify-between text-base">
                <strong className="text-navy">Total</strong>
                <strong className="text-teal-brand">NPR {total.toLocaleString()}</strong>
              </div>
            </div>
            {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
            <button
              type="submit"
              className="w-full bg-amber-brand hover:bg-amber-500 text-navy font-semibold py-2.5 rounded-lg transition"
            >
              {provider === 'esewa' ? 'Pay with eSewa Sandbox' : 'Confirm Demo Payment'}
            </button>
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
}
