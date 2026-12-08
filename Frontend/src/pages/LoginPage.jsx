import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Droplet, HeartHandshake, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ErrorMessage } from "../components/Feedback";
import { getErrorMessage } from "../services/api";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form);
      navigate("/", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-story">
        <Link to="/login" className="brand auth-brand"><span className="brand-mark"><Droplet size={23} fill="currentColor" /></span><span>life<span className="brand-light">link</span></span></Link>
        <div className="story-content">
          <span className="story-kicker"><span /> THE GIFT THAT KEEPS GIVING</span>
          <h1>One small act.<br /><em>A whole life ahead.</em></h1>
          <p>Every two seconds, someone needs blood. Your next donation could be the reason they get another tomorrow.</p>
          <div className="story-proof"><span className="proof-icon"><HeartHandshake size={19} /></span><span><strong>People-powered care</strong><small>Connecting local donors to local need</small></span><span className="proof-arrow"><ArrowRight size={17} /></span></div>
        </div>
        <div className="story-footer"><ShieldCheck size={15} /> Your health and information are handled with care.</div>
        <div className="story-orb orb-one" /><div className="story-orb orb-two" />
      </section>
      <section className="auth-form-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><Droplet size={20} fill="currentColor" /> LifeLink</div>
          <span className="form-eyebrow">WELCOME BACK</span>
          <h2>Sign in to LifeLink</h2>
          <p className="auth-subtitle">Good to have you back. Let's make a difference.</p>
          <ErrorMessage>{error}</ErrorMessage>
          <form onSubmit={submit} className="form-stack">
            <label>Email address<input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required /></label>
            <label>Password<input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" required /></label>
            <button type="submit" className="button button-primary button-wide" disabled={busy}>{busy ? "Signing in…" : "Sign in"} {!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">New to LifeLink? <Link to="/register">Create an account</Link></p>
          <div className="auth-note"><ShieldCheck size={15} /><span>Secure sign-in. Your personal details stay private.</span></div>
        </div>
      </section>
    </div>
  );
}
