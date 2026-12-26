import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function SignupPage() {
  const { saveAuth } = useAuth();
  const navigate = useNavigate();
  const [isOperator, setIsOperator] = useState(false);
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
      const endpoint = isOperator
        ? '/api/v1/auth/register-operator'
        : '/api/v1/auth/register';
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
          <h1 className="font-heading font-semibold text-2xl text-navy mb-1">
            {isOperator ? 'Register your fleet' : 'Create your account'}
          </h1>
          <p className="text-sm text-slate-500 mb-6">
            {isOperator
              ? 'Partner with Bus Sawari. Accounts are verified by our team before going live.'
              : 'Book intercity bus tickets across Nepal in seconds.'}
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3 mb-4">
              {error}
            </div>
          )}

          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Full name
              </label>
              <input
                required
                placeholder="Sita Gurung"
                value={form.full_name}
                onChange={(e) => update('full_name', e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Email address
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Phone number
              </label>
              <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden focus-within:border-teal-brand">
                <span className="bg-cloud text-slate-600 text-sm font-medium px-3 py-2.5 border-r border-slate-300">
                  +977
                </span>
                <input
                  type="tel"
                  placeholder="9841234567"
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  className="w-full px-3 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Create a password"
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
              />
              <p className="text-[11px] text-slate-400 mt-1">Minimum 6 characters</p>
            </div>

            {isOperator && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Company name
                  </label>
                  <input
                    required
                    placeholder="Greenline Deluxe Pvt. Ltd."
                    value={form.company_name}
                    onChange={(e) => update('company_name', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    DOT license number
                  </label>
                  <input
                    required
                    placeholder="NP-DOT-0000"
                    value={form.license_no}
                    onChange={(e) => update('license_no', e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-teal-brand"
                  />
                </div>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-brand hover:bg-teal-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {loading
              ? 'Creating account...'
              : isOperator
                ? 'Submit Operator Application'
                : 'Create Account'}
          </button>

          <p className="text-sm text-slate-500 text-center mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-teal-brand font-medium hover:underline">
              Log in
            </Link>
          </p>

          <div className="border-t border-slate-200 mt-5 pt-4 text-center">
            {isOperator ? (
              <button
                type="button"
                onClick={() => {
                  setIsOperator(false);
                  setError('');
                }}
                className="text-xs text-slate-500 hover:text-navy font-medium"
              >
                &larr; Back to passenger sign up
              </button>
            ) : (
              <p className="text-xs text-slate-500">
                Bus operator?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsOperator(true);
                    setError('');
                  }}
                  className="text-navy font-semibold hover:text-teal-brand underline-offset-2 hover:underline"
                >
                  Register your fleet
                </button>
              </p>
            )}
          </div>
        </form>
      </main>
      <Footer />
    </div>
  );
}
