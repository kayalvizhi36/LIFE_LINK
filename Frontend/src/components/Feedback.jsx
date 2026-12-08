export function Loading({ label = "Loading…" }) {
  return <div className="inline-loading"><span className="spinner" />{label}</div>;
}

export function ErrorMessage({ children }) {
  return children ? <div className="feedback error-feedback" role="alert">{children}</div> : null;
}

export function SuccessMessage({ children }) {
  return children ? <div className="feedback success-feedback" role="status">{children}</div> : null;
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="empty-state">
      {Icon && <span className="empty-icon"><Icon size={22} /></span>}
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
