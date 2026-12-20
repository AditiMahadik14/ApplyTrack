const statusClassNames = {
  Applied: "status-applied",
  Interviewing: "status-interviewing",
  Offer: "status-offer",
  Rejected: "status-rejected",
  Withdrawn: "status-withdrawn"
};

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge ${statusClassNames[status] ?? "status-withdrawn"}`}>
      <span className="status-dot" />
      {status}
    </span>
  );
}
