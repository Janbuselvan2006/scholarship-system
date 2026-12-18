import { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { Link, useNavigate } from "react-router-dom";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { formatAuthError, useAuth } from "../context/AuthContext";
import { auth, isFirebaseConfigured } from "../lib/firebase";

export default function Login() {
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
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

  async function handleForgotPassword() {
    setError("");
    setInfo("");
    if (!email.trim()) {
      setError("Enter your Email ID above first to reset your password.");
      return;
    }
    if (!isFirebaseConfigured || !auth) {
      setInfo("Password reset emails are available when Firebase is connected.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo(`Password reset link sent to ${email.trim()}.`);
    } catch (err) {
      setError(formatAuthError(err, "Could not send password reset email."));
    }
  }

  async function handleDemoLogin(demoEmail, demoPassword) {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
    setInfo("");
    setSubmitting(true);
    try {
      await loginUser(demoEmail, demoPassword);
      navigate("/");
    } catch (err) {
      setError(formatAuthError(err, "Demo login failed."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto mt-6 mb-10">
      {/* Buddy4Study-style Split Login Card */}
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 grid grid-cols-1 md:grid-cols-12">
        {/* Left White Panel with Uploaded Scholarship Photo & Quote */}
        <div className="md:col-span-6 p-8 flex flex-col justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-blue-900 text-white font-bold text-base flex items-center justify-center">
              S
            </span>
            <div>
              <span className="text-xl font-bold text-blue-900 tracking-tight block leading-none">
                Scholar<span className="text-orange-500">Match</span>
              </span>
              <span className="text-[11px] text-slate-500">Gateway to Student Success</span>
            </div>
          </div>

          {/* Framed Scholarship Photo with Buddy4Study-style Decorative Shapes */}
          <div className="relative my-8 flex items-center justify-center">
            {/* Decorative circles & accent shapes */}
            <div className="absolute -left-2 top-4 w-16 h-16 rounded-full bg-rose-500/90" />
            <div className="absolute right-4 -top-2 w-6 h-6 rounded-full border-4 border-amber-500" />
            <div className="absolute left-6 bottom-2 w-5 h-5 rounded-full bg-sky-400" />
            <div className="absolute right-2 bottom-4 w-12 h-12 rounded-full bg-rose-400/80" />

            <div className="relative z-10 w-64 h-64 sm:w-72 sm:h-72 rounded-full overflow-hidden border-8 border-rose-100 shadow-lg bg-slate-100">
              <img
                src="/images/scholarship-login.jpg"
                alt="Scholarship discovery"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <p className="text-center text-sm font-bold text-slate-800 px-2">
            &ldquo;Education is the most powerful weapon you can use to change the world.&rdquo;
          </p>
        </div>

        {/* Right Deep-Teal / Navy Sign-In Panel */}
        <div className="md:col-span-6 bg-[#063959] text-white p-8 sm:p-10 flex flex-col justify-center">
          <div className="max-w-sm w-full mx-auto space-y-5">
            {/* Top Google Sign-In Button */}
            <GoogleAuthButton
              disabled={submitting}
              onError={setError}
              showDivider={false}
              label="Sign in with Google"
            />

            <p className="text-center text-xs text-sky-200 font-medium">Or Sign in with</p>

            {/* Email Id Tab Underline */}
            <div className="border-b border-sky-800 flex justify-center">
              <span className="pb-2 px-6 text-sm font-semibold text-white border-b-2 border-white">
                Email Id
              </span>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-500/20 border border-rose-300/40 text-rose-100 text-xs">
                {error}
              </div>
            )}

            {info && (
              <div className="p-3 rounded-lg bg-emerald-500/20 border border-emerald-300/40 text-emerald-100 text-xs">
                {info}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                    ✉
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full rounded-lg bg-white text-slate-900 pl-9 pr-3 py-2.5 text-sm placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                    🔒
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-lg bg-white text-slate-900 pl-9 pr-10 py-2.5 text-sm placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 text-xs font-semibold"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-sky-100">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded"
                  />
                  Remember Me
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="hover:underline text-sky-200"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white text-sm font-bold shadow-md transition disabled:opacity-60"
              >
                {submitting ? "Signing in..." : "Login"}
              </button>
            </form>

            <p className="text-xs text-center text-sky-100 pt-1">
              Not Registered Yet ?{" "}
              <Link
                to="/register"
                className="text-amber-400 font-semibold hover:underline"
              >
                Create an account
              </Link>
            </p>

            {/* Demo Quick Buttons when .env is not configured */}
            {!isFirebaseConfigured && (
              <div className="pt-3 border-t border-sky-800/80 space-y-2">
                <p className="text-[11px] text-sky-200 text-center">
                  Demo Mode: <code>student@demo.com</code> / <code>admin@demo.com</code> (
                  <code>123456</code>)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin("student@demo.com", "123456")}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-medium"
                  >
                    Demo Student
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin("admin@demo.com", "123456")}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
