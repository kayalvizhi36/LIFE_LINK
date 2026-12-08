import { useCallback, useEffect, useState } from "react";
import { Activity, CalendarDays, Droplet, Search, ShieldCheck, Users, UserX } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { ErrorMessage, Loading, SuccessMessage } from "../components/Feedback";
import api, { getErrorMessage } from "../services/api";
import { formatDate, initials, titleCase } from "../utils/format";

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsResult, usersResult] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/users", { params: { search, role, limit: 50 } }),
      ]);
      setStats(statsResult.data.stats);
      setUsers(usersResult.data.users);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [search, role]);

  useEffect(() => { loadData(); }, [loadData]);

  async function toggleActive(user) {
    setBusy(user._id);
    setError("");
    setSuccess("");
    try {
      const { data } = await api.patch(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      setUsers((current) => current.map((item) => item._id === user._id ? data.user : item));
      setSuccess(`${user.name}'s account is now ${data.user.isActive ? "active" : "inactive"}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <PageHeader eyebrow="PLATFORM OPERATIONS" title="Administration" description="A clear view of your community and the people who make it work." />
      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{success}</SuccessMessage>
      {loading && !stats ? <Loading label="Loading administration…" /> : <>
        {stats && <section className="stat-grid admin-stat-grid">
          <StatCard icon={Users} label="Active donors" value={stats.donors} note="Community" tone="rose" />
          <StatCard icon={Users} label="Recipients" value={stats.recipients} note="Community" tone="blue" />
          <StatCard icon={Activity} label="Open requests" value={stats.activeRequests} note="Needs support" tone="amber" />
          <StatCard icon={Droplet} label="Completed donations" value={stats.completedDonations} note="Impact" tone="green" />
          <StatCard icon={CalendarDays} label="Upcoming camps" value={stats.upcomingCamps} note="Events" tone="blue" />
        </section>}
        <section className="panel admin-users-panel">
          <div className="panel-heading admin-heading"><div><span className="eyebrow">COMMUNITY DIRECTORY</span><h2>Manage accounts</h2></div><div className="admin-count"><strong>{users.length}</strong><span>shown</span></div></div>
          <div className="admin-filters">
            <label className="search-field"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email" aria-label="Search users" /></label>
            <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter users by role"><option value="">All account types</option><option value="donor">Donors</option><option value="recipient">Recipients</option><option value="admin">Administrators</option></select>
          </div>
          {loading && stats ? <Loading label="Updating accounts…" /> : users.length === 0 ? <div className="admin-empty"><UserX size={20} />No accounts match your search.</div> :
            <div className="table-responsive"><table><thead><tr><th>Community member</th><th>Account type</th><th>Blood group</th><th>Joined</th><th>Status</th><th>Manage</th></tr></thead><tbody>
              {users.map((person) => <tr key={person._id}>
                <td><span className="admin-user-cell"><span className="mini-avatar">{initials(person.name)}</span><span><strong>{person.name}</strong><small>{person.email}</small></span></span></td>
                <td><span className={`role-tag role-${person.role}`}>{titleCase(person.role)}</span></td>
                <td>{person.bloodGroup || "—"}</td>
                <td>{formatDate(person.createdAt, { month: "short", day: "numeric", year: "numeric" })}</td>
                <td><span className={`account-status ${person.isActive ? "account-active" : "account-inactive"}`}><i />{person.isActive ? "Active" : "Inactive"}</span></td>
                <td><button className={`text-action ${person.isActive ? "text-danger" : "text-good"}`} disabled={busy === person._id} onClick={() => toggleActive(person)}>{busy === person._id ? "Saving…" : person.isActive ? <><UserX size={14} /> Deactivate</> : <><ShieldCheck size={14} /> Reactivate</>}</button></td>
              </tr>)}
            </tbody></table></div>}
        </section>
      </>}
    </>
  );
}
