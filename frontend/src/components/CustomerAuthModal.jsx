import React, { useState, useEffect, useRef } from "react";
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from "firebase/auth";
import { customerAuth, customerGoogleProvider } from "../firebase";
import {
  X,
  Phone,
  Mail,
  Lock,
  KeyRound,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";

// Flip to true once Firebase Blaze billing & Phone Authentication are enabled in Firebase Console.
const ENABLE_PHONE_SMS_OTP = false;

export default function CustomerAuthModal({
  open,
  onClose,
  initialProfile,
  onAuthenticated,
  storeName = "Kirana Store",
}) {
  const [tab, setTab] = useState("email"); // 'email' | 'phone' (when enabled)
  const [emailMode, setEmailMode] = useState("login"); // login | signup
  const [phone, setPhone] = useState(initialProfile?.phone || "");
  const [otp, setOtp] = useState("");
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [email, setEmail] = useState(initialProfile?.email || "");
  const [password, setPassword] = useState("");
  const [name, setName] = useState(initialProfile?.name || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const recaptchaContainerRef = useRef(null);

  useEffect(() => {
    if (open) {
      setError("");
      setTab("email");
      setPhone(initialProfile?.phone || "");
      setEmail(initialProfile?.email || "");
      setName(initialProfile?.name || "");
    }
    return () => {
      if (window.customerRecaptchaVerifier) {
        try {
          window.customerRecaptchaVerifier.clear();
        } catch (_) {}
        window.customerRecaptchaVerifier = null;
      }
    };
  }, [open, initialProfile]);

  if (!open) return null;

  const formatPhone = (raw) => {
    const cleaned = String(raw || "").trim().replace(/\s+/g, "");
    if (!cleaned) return "";
    return cleaned.startsWith("+") ? cleaned : `+91${cleaned.replace(/^0+/, "")}`;
  };

  const formatAuthError = (err) => {
    const code = err?.code || "";
    if (code === "auth/invalid-phone-number") return "Enter a valid 10-digit mobile number.";
    if (code === "auth/invalid-verification-code") return "Invalid OTP. Please check and retry.";
    if (code === "auth/invalid-credential" || code === "auth/wrong-password") {
      return "Incorrect email or password.";
    }
    if (code === "auth/user-not-found") return "No account found. Switch to Create Account.";
    if (code === "auth/email-already-in-use") return "Email already registered. Try Sign In.";
    if (code === "auth/weak-password") return "Password must be at least 6 characters.";
    if (code === "auth/popup-closed-by-user") return "Google sign-in popup was closed.";
    if (code === "auth/too-many-requests") return "Too many attempts. Please wait a minute.";
    if (code === "auth/operation-not-allowed" || code === "auth/configuration-not-found") {
      return "This sign-in method isn't enabled in Firebase Console yet. Please try Google Sign-In.";
    }
    return err?.message || "Could not sign in. Please try again.";
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const result = await signInWithPopup(customerAuth, customerGoogleProvider);
      const user = result.user;
      onAuthenticated({
        uid: user.uid,
        name: user.displayName || name.trim() || user.email?.split("@")[0] || "Customer",
        email: user.email || "",
        phone: phone.trim() || user.phoneNumber || "",
        address: initialProfile?.address || "",
        provider: "Google",
        verified: true,
      });
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    const formatted = formatPhone(phone);
    if (!/^\+\d{10,14}$/.test(formatted)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    setLoading(true);
    try {
      if (window.customerRecaptchaVerifier) {
        try {
          window.customerRecaptchaVerifier.clear();
        } catch (_) {}
      }
      window.customerRecaptchaVerifier = new RecaptchaVerifier(
        customerAuth,
        recaptchaContainerRef.current,
        { size: "invisible" }
      );
      const confirmation = await signInWithPhoneNumber(
        customerAuth,
        formatted,
        window.customerRecaptchaVerifier
      );
      setConfirmationResult(confirmation);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!confirmationResult) return;
    setError("");
    setLoading(true);
    try {
      const cred = await confirmationResult.confirm(otp.trim());
      onAuthenticated({
        uid: cred.user.uid,
        name: name.trim() || cred.user.displayName || "Customer",
        phone: cred.user.phoneNumber || formatPhone(phone),
        email: email.trim(),
        address: initialProfile?.address || "",
        provider: "Phone OTP",
        verified: true,
      });
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (emailMode === "login") {
        const cred = await signInWithEmailAndPassword(customerAuth, email.trim(), password);
        onAuthenticated({
          uid: cred.user.uid,
          name: cred.user.displayName || name.trim() || email.split("@")[0],
          email: cred.user.email || email.trim(),
          phone: phone.trim(),
          address: initialProfile?.address || "",
          provider: "Email",
          verified: true,
        });
      } else {
        const cred = await createUserWithEmailAndPassword(customerAuth, email.trim(), password);
        const cleanName = name.trim() || email.split("@")[0];
        await updateProfile(cred.user, { displayName: cleanName });
        onAuthenticated({
          uid: cred.user.uid,
          name: cleanName,
          email: cred.user.email || email.trim(),
          phone: phone.trim(),
          address: initialProfile?.address || "",
          provider: "Email",
          verified: true,
        });
      }
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-emerald-700 text-white flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold leading-tight">Sign In for Fast Checkout</h2>
            <p className="text-[11px] text-emerald-100 mt-0.5">
              Save your details on {storeName} for 1-tap repeat orders
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close login modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs">
          {/* Primary Real Verified Option: Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full min-h-[46px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 active:scale-[0.99] text-slate-800 font-bold flex items-center justify-center gap-2.5 shadow-2xs transition-all cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            <span>{ENABLE_PHONE_SMS_OTP ? "Or continue with" : "Or use Email & Password"}</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Show tabs only when Phone SMS OTP is enabled (after Blaze billing) */}
          {ENABLE_PHONE_SMS_OTP && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => {
                  setTab("email");
                  setError("");
                  setConfirmationResult(null);
                }}
                className={`min-h-[38px] rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  tab === "email"
                    ? "bg-white text-emerald-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>Email</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("phone");
                  setError("");
                  setConfirmationResult(null);
                }}
                className={`min-h-[38px] rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  tab === "phone"
                    ? "bg-white text-emerald-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>Phone OTP</span>
              </button>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="min-w-0 break-words">{error}</span>
            </div>
          )}

          {/* Phone SMS OTP Form (hidden until ENABLE_PHONE_SMS_OTP is true) */}
          {ENABLE_PHONE_SMS_OTP && tab === "phone" && (
            <form
              onSubmit={confirmationResult ? handleVerifyOtp : handleSendOtp}
              className="space-y-3"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mobile Number (SMS OTP)
                </label>
                <input
                  type="tel"
                  inputMode="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={Boolean(confirmationResult)}
                  placeholder="98XXXXXXXX"
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
                />
              </div>

              {!confirmationResult ? (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Your Name (optional)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Rahul Sharma"
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              ) : (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Enter 6-digit OTP</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="••••••"
                    className="w-full px-3 py-2.5 text-center tracking-widest text-base font-bold bg-slate-50 border border-emerald-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div ref={recaptchaContainerRef} />

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : confirmationResult
                    ? "Verify OTP & Sign In"
                    : "Send OTP"}
              </button>
            </form>
          )}

          {/* Email & Password Form (Real Firebase Auth) */}
          {(!ENABLE_PHONE_SMS_OTP || tab === "email") && (
            <form onSubmit={handleEmailSubmit} className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700">
                  {emailMode === "login" ? "Sign In with Email" : "Create Customer Account"}
                </span>
                <button
                  type="button"
                  onClick={() => setEmailMode((m) => (m === "login" ? "signup" : "login"))}
                  className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  {emailMode === "login" ? "New? Create Account" : "Have an account? Sign In"}
                </button>
              </div>
              {emailMode === "signup" && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Amit Gupta"
                    className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : emailMode === "login"
                    ? "Sign In with Email"
                    : "Create Account"}
              </button>
            </form>
          )}

          <div className="pt-0.5 text-[10px] text-slate-400 flex items-center justify-center gap-1 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Verified securely by Firebase Auth.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
