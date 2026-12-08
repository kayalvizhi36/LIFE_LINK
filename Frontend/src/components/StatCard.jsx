export default function StatCard({ icon: Icon, label, value, note, tone = "rose" }) {
  return (
    <article className={`stat-card tone-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon"><Icon size={19} /></span>
        <span className="stat-note">{note}</span>
      </div>
      <strong>{value}</strong>
      <span className="stat-label">{label}</span>
    </article>
  );
}
