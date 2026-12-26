import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function SignupPage() {
  const { saveAuth } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('passenger');
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    company_name: '',
    license_no: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint =
        role === 'operator' ? '/api/v1/auth/register-operator' : '/api/v1/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      saveAuth(data.user, data.token);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 w-full max-w-md"
        >
          <h1 className="font-heading font-semibold text-2xl text-navy mb-1">Create account</h1>
          <p className="text-sm text-slate-500 mb-5">Join Bus Sawari as a passenger or bus operator.</p>

          <div className="grid grid-cols-2 gap-2 bg-cloud p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => setRole('passenger')}
              className={`py-2 text-sm font-medium rounded-lg transition ${
                role === 'passenger' ? 'bg-navy text-white' : 'text-navy'
              }`}
            >
              Passenger
            </button>
            <button
              type="button"
              onClick={() => setRole('operator')}
              className={`py-2 text-sm font-medium rounded-lg transition ${
                role === 'operator' ? 'bg-navy text-white' : 'text-navy'
              }`}
            >
              Bus Operator
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-4">
              {error}
            </div>
          )}

          <div className="space-y-3 mb-6">
            <input
              required
              placeholder="Full Name"
              value={form.full_name}
              onChange={(e) => update('full_name', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
            />
            <input
              placeholder="Phone (+977 ...)"
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 chars)"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
            />
            {role === 'operator' && (
              <>
                <input
                  required
                  placeholder="Company Name (e.g. Greenline Deluxe)"
                  value={form.company_name}
                  onChange={(e) => update('company_name', e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
                />
                <input
                  required
                  placeholder="DOT License Number"
                  value={form.license_no}
                  onChange={(e) => update('license_no', e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
                />
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-brand hover:bg-teal-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>

          <p className="text-sm text-slate-500 text-center mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-teal-brand font-medium hover:underline">
              Log in
            </Link>
          </p>
        </form>
      </main>
      <Footer />
    </div>
  );
}
