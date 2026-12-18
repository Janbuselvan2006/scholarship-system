import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { formatAuthError, useAuth } from "../context/AuthContext";
import { isFirebaseConfigured } from "../lib/firebase";

export default function Login() {
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await loginUser(email.trim(), password);
      navigate("/");
    } catch (err) {
      setError(formatAuthError(err, "Failed to sign in. Check your email and password."));
    } finally {
      setSubmitting(false);
    }
  }

  // One-click helper for testing dummy accounts when Firebase .env is not configured
  async function handleDemoLogin(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
    setSubmitting(true);
    try {
      await loginUser(demoEmail, demoPassword);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-10 space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Welcome Back</h1>
        <p className="text-sm text-slate-500 mb-6">
          Sign in to view eligible scholarships or manage applications.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@demo.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <GoogleAuthButton disabled={submitting} onError={setError} />

        <p className="text-sm text-slate-600 mt-5 text-center">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-indigo-600 font-medium hover:underline">
            Register here
          </Link>
        </p>
      </div>

      {/* Dummy credentials box shown in Demo Mode (no Firebase .env) */}
      {!isFirebaseConfigured && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-indigo-900">
              Demo Credentials (No Firebase Required)
            </h2>
            <p className="text-xs text-indigo-700 mt-0.5">
              Student: <code>student@demo.com</code> / <code>123456</code>
              <br />
              Admin: <code>admin@demo.com</code> / <code>123456</code>
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoLogin("student@demo.com", "123456")}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium"
            >
              Demo Student Login
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoLogin("admin@demo.com", "123456")}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium"
            >
              Demo Admin Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
