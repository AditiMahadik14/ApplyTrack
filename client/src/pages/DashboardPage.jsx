import {
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CircleX,
  UsersRound
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Link } from "react-router-dom";
import MetricCard from "../components/MetricCard.jsx";
import { ErrorPanel } from "../components/StatePanel.jsx";
import { useAppContext } from "../context/AppContext.jsx";

const chartColors = {
  Applied: "#8b9bb3",
  Interviewing: "#6487c8",
  Offer: "#55a875",
  Rejected: "#c7757d",
  Withdrawn: "#a194b1"
};

function monthLabel(value) {
  const [year, month] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
    month: "short",
    timeZone: "UTC"
  });
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p>{label}</p>
      <p>{payload[0].value} applications</p>
    </div>
  );
}

export default function DashboardPage() {
  const {
    analytics,
    analyticsLoading,
    analyticsError,
    refreshAnalytics
  } = useAppContext();

  const hasApplications = (analytics?.totalApplications ?? 0) > 0;
  const trend = (analytics?.monthlyApplications ?? []).map((item) => ({
    ...item,
    label: monthLabel(item.month)
  }));
  const statuses = analytics?.statusBreakdown ?? [];

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR OVERVIEW</p>
          <h1>Good things are in motion.</h1>
          <p className="page-subtitle">
            A clear view of your search, from first application to offer.
          </p>
        </div>
        <Link className="button button-primary" to="/applications">
          <Briefcase size={15} />
          Manage applications
        </Link>
      </div>

      {analyticsError && (
        <ErrorPanel message={analyticsError} onRetry={refreshAnalytics} />
      )}

      <section className="metrics-grid" aria-label="Application overview">
        <MetricCard
          label="Total applications"
          value={analyticsLoading && !analytics ? "—" : analytics?.totalApplications ?? 0}
          detail="Across your job search"
          icon={Briefcase}
          tone="teal"
        />
        <MetricCard
          label="Shortlisted"
          value={analyticsLoading && !analytics ? "—" : analytics?.shortlisted ?? 0}
          detail="In the interview stage"
          icon={UsersRound}
          tone="blue"
        />
        <MetricCard
          label="Interviews"
          value={analyticsLoading && !analytics ? "—" : analytics?.interviews ?? 0}
          detail="Scheduled and completed"
          icon={CalendarDays}
          tone="violet"
        />
        <MetricCard
          label="Offers"
          value={analyticsLoading && !analytics ? "—" : analytics?.offers ?? 0}
          detail="A reason to celebrate"
          icon={BadgeCheck}
          tone="amber"
        />
        <MetricCard
          label="Rejected"
          value={analyticsLoading && !analytics ? "—" : analytics?.rejected ?? 0}
          detail="Keep moving forward"
          icon={CircleX}
          tone="rose"
        />
      </section>

      {analyticsLoading && !analytics ? (
        <div className="dashboard-loading">
          <div className="panel loading-chart" />
          <div className="panel loading-chart" />
        </div>
      ) : (
        <section className="charts-grid" aria-label="Application analytics">
          <article className="panel">
            <header className="panel-header">
              <div>
                <h2 className="panel-title">Application activity</h2>
                <p className="panel-description">Applications submitted over the last six months</p>
              </div>
              <span className="chart-period">LAST 6 MONTHS</span>
            </header>
            <div className="chart-wrap">
              {!hasApplications ? (
                <div className="chart-empty">Add an application to start your trend.</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
                    <defs>
                      <linearGradient id="activityFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#278c7b" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#278c7b" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#edf1f5" strokeDasharray="3 5" vertical={false} />
                    <XAxis
                      axisLine={false}
                      dataKey="label"
                      tick={{ fill: "#98a3b2", fontSize: 9 }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tick={{ fill: "#98a3b2", fontSize: 9 }}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      activeDot={{ r: 4, fill: "#278c7b", stroke: "#fff", strokeWidth: 2 }}
                      dataKey="count"
                      fill="url(#activityFill)"
                      name="Applications"
                      stroke="#278c7b"
                      strokeWidth={2.2}
                      type="monotone"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </article>

          <article className="panel">
            <header className="panel-header">
              <div>
                <h2 className="panel-title">Application status</h2>
                <p className="panel-description">Where each opportunity stands</p>
              </div>
            </header>
            <div className="status-chart-area">
              {!hasApplications ? (
                <div className="chart-empty">Your status mix will show here.</div>
              ) : (
                <>
                  <div className="donut-chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statuses.filter((item) => item.count > 0)}
                          dataKey="count"
                          innerRadius="66%"
                          outerRadius="88%"
                          paddingAngle={3}
                          stroke="none"
                        >
                          {statuses.filter((item) => item.count > 0).map((item) => (
                            <Cell key={item.status} fill={chartColors[item.status]} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, _name, item) => [value, item.payload.status]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <strong>{analytics.totalApplications}</strong>
                      <span>total</span>
                    </div>
                  </div>
                  <div className="status-legend">
                    {statuses.map((item) => (
                      <div className="status-legend-row" key={item.status}>
                        <span className="legend-name">
                          <span className="legend-dot" style={{ background: chartColors[item.status] }} />
                          {item.status}
                        </span>
                        <strong>{item.count}</strong>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </article>
        </section>
      )}

      {!analyticsLoading && !analyticsError && !hasApplications && (
        <section className="first-application-banner">
          <div className="first-application-icon"><Briefcase size={18} /></div>
          <div>
            <strong>Your tracker is ready when you are.</strong>
            <p>Add your first application and keep every next step in one place.</p>
          </div>
          <Link className="button button-primary button-small" to="/applications">
            Add an application
          </Link>
        </section>
      )}
    </div>
  );
}
