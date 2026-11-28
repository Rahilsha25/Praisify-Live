import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, ArrowRight, Loader2, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API, errMsg } from "@/lib/api";

const TITLES = {
  "verify-email": "Verify your email",
  "forgot-password": "Forgot your password?",
  "reset-password": "Choose a new password",
};

const AccountActionPage = ({ mode }) => {
  const [searchParams] = useSearchParams();
  const tokenKey = mode === "verify-email" ? "praisify_verify_token" : "praisify_reset_token";
  const [token] = useState(() => searchParams.get("token") || window.sessionStorage.getItem(tokenKey));
  const initialEmail = searchParams.get("email") || "";
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [state, setState] = useState(mode === "verify-email" && token ? "loading" : "ready");
  const [message, setMessage] = useState(
    searchParams.get("delivery") === "failed"
      ? "Your account was created, but the verification email could not be sent. Request a new link below."
      : "",
  );
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (mode !== "verify-email" || !token || verificationStarted.current) return;
    verificationStarted.current = true;
    axios.post(`${API}/auth/verify-email`, { token })
      .then(() => {
        window.sessionStorage.removeItem(tokenKey);
        setState("success");
        setMessage("Your email is verified. You can now sign in.");
      })
      .catch((error) => {
        window.sessionStorage.removeItem(tokenKey);
        setState("error");
        setMessage(errMsg(error, "This verification link is invalid or has expired."));
      });
  }, [mode, token, tokenKey]);

  const submit = async (event) => {
    event.preventDefault();
    setState("loading");
    setMessage("");
    try {
      if (mode === "verify-email") {
        await axios.post(`${API}/auth/verification/resend`, { email }, { withCredentials: true });
        setMessage("If the account needs verification, a link will be sent shortly.");
      } else if (mode === "forgot-password") {
        await axios.post(`${API}/auth/password/forgot`, { email }, { withCredentials: true });
        setMessage("If an account exists for that email, a reset link will be sent shortly.");
      } else {
        if (password !== confirmPassword) {
          setState("ready");
          setMessage("Passwords do not match.");
          return;
        }
        await axios.post(`${API}/auth/password/reset`, { token, password }, { withCredentials: true });
        window.sessionStorage.removeItem(tokenKey);
        setState("success");
        setMessage("Your password has been updated. Sign in with your new password.");
        return;
      }
      setState("success");
    } catch (error) {
      setState("error");
      setMessage(errMsg(error, "Something went wrong. Please try again."));
    }
  };

  const showForm = state !== "loading" && state !== "success"
    && (mode === "forgot-password"
      || (mode === "reset-password" && Boolean(token))
      || (mode === "verify-email" && (!token || state === "error")));

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fbfaf7] px-4 py-8">
      <div className="pointer-events-none absolute -left-36 top-24 h-80 w-80 rounded-full bg-violet-100/70 blur-3xl" />
      <section className="relative w-full max-w-md rounded-[1.75rem] border border-white bg-white/95 p-7 shadow-[0_30px_90px_-45px_rgba(30,41,59,0.3)] sm:p-9">
        <Link to="/" className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-slate-950">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-lg text-white">p</span>
          Praisify<span className="-ml-2 text-amber-500">.</span>
        </Link>
        <div className="mt-8 flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
          {state === "loading" ? <Loader2 className="h-5 w-5 animate-spin" /> : mode === "reset-password" ? <ShieldCheck className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-slate-950">{TITLES[mode]}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {mode === "verify-email" && !token
            ? "Enter the email you used to sign up and we’ll send a fresh verification link."
            : mode === "forgot-password"
              ? "Enter your account email. If it’s registered, we’ll send a password reset link."
              : mode === "reset-password"
                ? "Choose a new password with at least 8 characters."
                : state === "loading"
                  ? "Verifying your link…"
                  : message}
        </p>

        {showForm && (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode !== "reset-password" ? (
              <div className="space-y-2">
                <Label htmlFor="account-action-email">Email address</Label>
                <Input id="account-action-email" type="email" autoComplete="email" required maxLength={254}
                  value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New password</Label>
                  <Input id="new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72}
                    value={password} onChange={(event) => setPassword(event.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-new-password">Confirm new password</Label>
                  <Input id="confirm-new-password" type="password" autoComplete="new-password" required minLength={8} maxLength={72}
                    value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                </div>
              </>
            )}
            {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
            <Button type="submit" disabled={state === "loading"} className="h-11 w-full rounded-full bg-indigo-600 hover:bg-indigo-700">
              {state === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "verify-email" ? "Send verification link" : mode === "forgot-password" ? "Send reset link" : "Update password"}
            </Button>
          </form>
        )}

        {state === "success" && (
          <div role="status" className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {message}
          </div>
        )}
        {state === "error" && (
          <div role="alert" className="mt-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            {message}
          </div>
        )}

        {(mode === "verify-email" && state === "success" && token || mode === "reset-password" && state === "success") ? (
          <Link to="/sign-in" className="mt-6 inline-flex items-center font-semibold text-indigo-700 hover:text-indigo-900">
            Continue to sign in <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        ) : mode === "reset-password" && state !== "success" && !token ? (
          <p className="mt-5 text-sm text-red-700">This reset link is incomplete. Request a new one.</p>
        ) : null}
        <Link to="/sign-in" className="mt-6 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </section>
    </main>
  );
};

export default AccountActionPage;
