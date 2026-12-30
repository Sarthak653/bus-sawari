import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function TicketPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const data = location.state || {};

  const operator = data.operator || 'Greenline Deluxe';
  const seats = data.seats || ['A1'];
  const boarding = data.boarding || 'Kalanki (07:30 AM)';
  const dropping = data.dropping || 'Prithvi Chowk, Pokhara';
  const total = Number(data.total || 1200);
  const provider = data.provider || 'esewa';

  const [cancelled, setCancelled] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const refund80 = Math.round(total * 0.8);
  const refund50 = Math.round(total * 0.5);

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 print:hidden">
          <div>
            <Link to="/search" className="text-xs text-teal-brand font-medium hover:underline">
              &larr; Book another trip
            </Link>
            <h1 className="font-heading font-semibold text-2xl text-navy mt-1">E-Ticket</h1>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-navy text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-slate-800"
          >
            Download / Print PDF
          </button>
        </div>

        {/* Printable Ticket Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm grid md:grid-cols-[1fr_180px] gap-6 items-center mb-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <span className="font-heading font-semibold text-lg text-navy">{operator}</span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                cancelled ? 'bg-red-100 text-red-700' : 'bg-teal-brand/15 text-teal-brand'
              }`}>
                {cancelled ? 'Cancelled' : 'Confirmed'}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div><span className="text-slate-500 block text-xs">Booking Code</span><strong className="text-navy">{bookingId}</strong></div>
              <div><span className="text-slate-500 block text-xs">Seats</span><strong className="text-navy">{seats.join(', ')}</strong></div>
              <div><span className="text-slate-500 block text-xs">Boarding</span><strong className="text-navy">{boarding}</strong></div>
              <div><span className="text-slate-500 block text-xs">Dropping</span><strong className="text-navy">{dropping}</strong></div>
              <div><span className="text-slate-500 block text-xs">Payment</span><strong className="text-navy uppercase">{provider}</strong></div>
              <div><span className="text-slate-500 block text-xs">Total Paid</span><strong className="text-teal-brand">NPR {total.toLocaleString()}</strong></div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl p-4 bg-cloud">
            <div className="w-28 h-28 bg-white border-4 border-navy rounded-lg flex items-center justify-center text-[10px] font-mono text-navy text-center p-2">
              QR<br />{bookingId}
            </div>
            <span className="text-[11px] text-slate-500 mt-2">Scan on boarding</span>
          </div>
        </div>

        {/* Refund Preview & Post-Trip Review */}
        <div className="grid md:grid-cols-2 gap-6 print:hidden">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h2 className="font-heading font-semibold text-base text-navy mb-2">Cancellation &amp; Refund Tiers</h2>
            <ul className="text-xs text-slate-600 space-y-1.5 mb-4">
              <li>&ge; 24 hours before departure: <strong>80%</strong> (NPR {refund80.toLocaleString()})</li>
              <li>6–24 hours before departure: <strong>50%</strong> (NPR {refund50.toLocaleString()})</li>
              <li>&lt; 6 hours before departure: <strong>0%</strong> (NPR 0)</li>
            </ul>
            <button
              type="button"
              disabled={cancelled}
              onClick={() => setCancelled(true)}
              className="w-full border border-red-300 text-red-700 hover:bg-red-50 disabled:opacity-50 text-sm font-semibold py-2 rounded-lg transition"
            >
              {cancelled ? 'Ticket Cancelled' : 'Cancel Ticket'}
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h2 className="font-heading font-semibold text-base text-navy mb-2">Rate Your Trip</h2>
            {reviewSubmitted ? (
              <p className="text-sm text-teal-brand font-medium">Thanks for rating {rating}/5 stars!</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setReviewSubmitted(true);
                }}
                className="space-y-3"
              >
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`text-xl ${star <= rating ? 'text-amber-brand' : 'text-slate-300'}`}
                    >
                      &#9733;
                    </button>
                  ))}
                </div>
                <textarea
                  rows="2"
                  placeholder="Share feedback about the bus and punctuality..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-teal-brand hover:bg-teal-700 text-white text-sm font-semibold py-2 rounded-lg transition"
                >
                  Submit Review
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
