const statusConfig = {
  confirmed: { bg: "bg-status-confirmed-bg", text: "text-status-confirmed", dot: "bg-status-confirmed", label: "Confirmed" },
  completed: { bg: "bg-status-completed-bg", text: "text-status-completed", dot: "bg-status-completed", label: "Completed" },
  cancelled: { bg: "bg-status-cancelled-bg", text: "text-status-cancelled", dot: "bg-status-cancelled", label: "Cancelled" },
  no_show:   { bg: "bg-status-no-show-bg",   text: "text-status-no-show",   dot: "bg-status-no-show",   label: "No Show" },
};

export default function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig.confirmed;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${config.bg} ${config.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
