import { useState } from "react";
import { Check, Droplet, MapPin, Phone, Save, ShieldCheck, UserRound } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { ErrorMessage, SuccessMessage } from "../components/Feedback";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

const groups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user.name || "",
    phone: user.phone || "",
    bloodGroup: user.bloodGroup || "",
    city: user.city || "",
    state: user.state || "",
    availableToDonate: user.availableToDonate ?? true,
    emergencyNotificationsEnabled: user.emergencyNotificationsEnabled ?? false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await updateProfile({ ...form, bloodGroup: form.bloodGroup || null });
      setSuccess("Your profile has been updated.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="YOUR ACCOUNT" title="My profile" description="Keep your details up to date so your community can connect with you." />
      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{success}</SuccessMessage>
      <div className="profile-layout">
        <aside className="profile-summary panel">
          <div className="profile-avatar">{user.name?.charAt(0)?.toUpperCase() || "U"}</div>
          <h2>{user.name}</h2><p>{user.email}</p>
          <span className="role-pill"><ShieldCheck size={14} />{user.role}</span>
          <div className="profile-summary-divider" />
          <div className="profile-summary-row"><UserRound size={15} /><span>Member since {new Date(user.createdAt || Date.now()).toLocaleString(undefined, { month: "long", year: "numeric" })}</span></div>
          {user.bloodGroup && <div className="profile-summary-row"><Droplet size={15} /><span>Blood group <strong>{user.bloodGroup}</strong></span></div>}
          {user.city && <div className="profile-summary-row"><MapPin size={15} /><span>{user.city}{user.state ? `, ${user.state}` : ""}</span></div>}
        </aside>
        <section className="panel profile-form-panel">
          <div className="panel-heading"><div><span className="eyebrow">PERSONAL INFORMATION</span><h2>Profile details</h2></div></div>
          <form className="data-form" onSubmit={submit}>
            <label>Full name<input required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Email address<input disabled value={user.email} /><span className="field-note">Email address cannot be changed here.</span></label>
            <label><span className="label-icon"><Phone size={14} /> Phone</span><input maxLength={24} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Your contact number" /></label>
            <label><span className="label-icon"><Droplet size={14} /> Blood group</span><select value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}><option value="">Not specified</option>{groups.map((group) => <option key={group}>{group}</option>)}</select></label>
            <label><span className="label-icon"><MapPin size={14} /> City</span><input maxLength={80} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Your city" /></label>
            <label>State<input maxLength={80} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Your state" /></label>
            {user.role === "donor" && <div className="form-span availability-control">
              <span className="availability-icon"><Droplet size={17} /></span><span><strong>Available to donate</strong><small>Let people nearby know they can reach out to you.</small></span>
              <label className="switch"><input type="checkbox" checked={form.availableToDonate} onChange={(e) => setForm({ ...form, availableToDonate: e.target.checked })} /><span /></label>
            </div>}
            {user.role === "donor" && <div className="form-span availability-control emergency-opt-in">
              <span className="availability-icon"><Droplet size={17} /></span><span><strong>Receive emergency alerts</strong><small>Share emergency request details only when your blood group matches.</small></span>
              <label className="switch"><input type="checkbox" checked={form.emergencyNotificationsEnabled} onChange={(e) => setForm({ ...form, emergencyNotificationsEnabled: e.target.checked })} /><span /></label>
            </div>}
            <div className="form-span form-actions"><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Saving…" : <><Save size={16} /> Save changes</>}</button>{success && <span className="inline-saved"><Check size={15} /> Saved</span>}</div>
          </form>
        </section>
      </div>
    </>
  );
}
