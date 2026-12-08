import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Droplet, HeartHandshake } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { ErrorMessage } from "../components/Feedback";
import { getErrorMessage } from "../services/api";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", role: "donor", bloodGroup: "", city: "", state: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({ ...form, bloodGroup: form.bloodGroup || undefined });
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
          <span className="story-kicker"><span /> BE SOMEONE'S TURNING POINT</span>
          <h1>There's a hero<br /><em>in all of us.</em></h1>
          <p>Join a caring community that shows up when it matters. It starts with one account, one connection, one life.</p>
          <div className="story-proof"><span className="proof-icon"><HeartHandshake size={19} /></span><span><strong>Real people. Real impact.</strong><small>Build a stronger community, together</small></span><span className="proof-arrow"><ArrowRight size={17} /></span></div>
        </div>
        <div className="story-footer"><HeartHandshake size={15} /> Your kindness can make all the difference.</div>
        <div className="story-orb orb-one" /><div className="story-orb orb-two" />
      </section>
      <section className="auth-form-side register-side">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><Droplet size={20} fill="currentColor" /> LifeLink</div>
          <span className="form-eyebrow">JOIN THE COMMUNITY</span>
          <h2>Create your account</h2>
          <p className="auth-subtitle">A few details are all it takes to get started.</p>
          <ErrorMessage>{error}</ErrorMessage>
          <form onSubmit={submit} className="form-stack">
            <div className="form-grid">
              <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" autoComplete="name" required maxLength={80} /></label>
              <label>Phone<input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Your phone number" autoComplete="tel" /></label>
            </div>
            <label>Email address<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" autoComplete="email" required /></label>
            <div className="form-grid">
              <label>I want to<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="donor">Donate blood</option><option value="recipient">Request blood</option></select></label>
              <label>Blood group<select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}><option value="">Select group</option>{bloodGroups.map((group) => <option key={group}>{group}</option>)}</select></label>
            </div>
            <div className="form-grid">
              <label>City<input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Your city" autoComplete="address-level2" /></label>
              <label>State<input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Your state" autoComplete="address-level1" /></label>
            </div>
            <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required /></label>
            <button type="submit" className="button button-primary button-wide" disabled={busy}>{busy ? "Creating account…" : "Create account"} {!busy && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </section>
    </div>
  );
}
