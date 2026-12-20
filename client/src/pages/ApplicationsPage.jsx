import {
  ArrowDownWideNarrow,
  Briefcase,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  Trash2
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  createApplication,
  deleteApplication,
  listApplications,
  updateApplication
} from "../api/client.js";
import ApplicationForm from "../components/ApplicationForm.jsx";
import Dialog from "../components/Dialog.jsx";
import InterviewManager from "../components/InterviewManager.jsx";
import { ErrorPanel, LoadingRows } from "../components/StatePanel.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useAppContext } from "../context/AppContext.jsx";

const statuses = ["Applied", "Interviewing", "Offer", "Rejected", "Withdrawn"];
const pageSize = 25;
const sortOptions = {
  recentlyUpdated: { sortBy: "updatedAt", sortOrder: "desc" },
  oldestUpdated: { sortBy: "updatedAt", sortOrder: "asc" },
  appliedNewest: { sortBy: "appliedAt", sortOrder: "desc" },
  companyAZ: { sortBy: "company", sortOrder: "asc" },
  roleAZ: { sortBy: "role", sortOrder: "asc" }
};

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric"
      }).format(date);
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export default function ApplicationsPage() {
  const { refreshAnalytics, notify } = useAppContext();
  const [applications, setApplications] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: pageSize, hasMore: false });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortOption, setSortOption] = useState("recentlyUpdated");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [formApplication, setFormApplication] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [interviewTarget, setInterviewTarget] = useState(null);
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const reload = useCallback(() => setReloadToken((current) => current + 1), []);
  const { sortBy, sortOrder } = sortOptions[sortOption];

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    listApplications({
      page,
      limit: pageSize,
      status: statusFilter,
      q: debouncedSearch,
      sortBy,
      sortOrder,
      signal: controller.signal
    })
      .then((response) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(response?.data) || !response.meta) {
          throw new Error("The API returned an unexpected applications response.");
        }
        setApplications(response.data);
        setMeta(response.meta);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [page, debouncedSearch, statusFilter, sortBy, sortOrder, reloadToken]);

  function openCreateForm() {
    setFormApplication(null);
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(application) {
    setFormApplication(application);
    setFormError("");
    setFormOpen(true);
  }

  async function saveApplication(values) {
    setFormError("");
    try {
      if (formApplication) {
        await updateApplication(formApplication._id, values);
        notify("Application updated.");
      } else {
        await createApplication(values);
        setPage(1);
        notify("Application added to your tracker.");
      }
      setFormOpen(false);
      reload();
      await refreshAnalytics();
    } catch (error) {
      setFormError(error.message);
    }
  }

  async function changeStatus(application, status) {
    setBusyId(application._id);
    setActionError("");
    try {
      await updateApplication(application._id, { status });
      notify(`Status updated to ${status}.`);
      reload();
      await refreshAnalytics();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId("");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    setActionError("");
    try {
      await deleteApplication(deleteTarget._id);
      setDeleteTarget(null);
      notify("Application removed.");
      if (applications.length === 1 && page > 1) setPage((current) => current - 1);
      reload();
      await refreshAnalytics();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusyId("");
    }
  }

  function changeFilter(status) {
    setPage(1);
    setStatusFilter(status);
  }

  const isFiltered = Boolean(debouncedSearch || statusFilter);

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR OPPORTUNITIES</p>
          <h1>Applications</h1>
          <p className="page-subtitle">
            Keep every role, conversation, and next step organized.
          </p>
        </div>
        <button type="button" className="button button-primary" onClick={openCreateForm}>
          <Plus size={16} /> Add application
        </button>
      </div>

      {actionError && <ErrorPanel message={actionError} onRetry={() => setActionError("")} />}

      <div className="toolbar">
        <label className="search-control">
          <Search size={15} />
          <span className="sr-only">Search company or role</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search company or role..."
          />
        </label>
        <label>
          <span className="sr-only">Filter by application status</span>
          <select
            className="select-control"
            value={statusFilter}
            onChange={(event) => changeFilter(event.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </label>
        <span className="toolbar-spacer" />
        <span className="sort-label"><ArrowDownWideNarrow size={13} /> Sort by</span>
        <label>
          <span className="sr-only">Sort applications on this page</span>
          <select
            className="select-control"
            value={sortOption}
            onChange={(event) => setSortOption(event.target.value)}
          >
            <option value="recentlyUpdated">Recently updated</option>
            <option value="oldestUpdated">Oldest updated</option>
            <option value="appliedNewest">Newest applied</option>
            <option value="companyAZ">Company A–Z</option>
            <option value="roleAZ">Role A–Z</option>
          </select>
        </label>
      </div>

      {loadError ? (
        <section className="panel table-panel">
          <ErrorPanel message={loadError} onRetry={reload} />
        </section>
      ) : loading ? (
        <section className="panel table-panel">
          <LoadingRows />
        </section>
      ) : applications.length === 0 ? (
        <section className="panel table-panel">
          <div className="empty-state">
            <div className="empty-icon"><Briefcase size={21} /></div>
            <h3>{isFiltered ? "No matching applications" : "Your tracker starts here"}</h3>
            <p>
              {isFiltered
                ? "Try a different search or status filter."
                : "Add a role to keep its status, interview schedule, and notes together."}
            </p>
            {isFiltered ? (
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setSearch("");
                  changeFilter("");
                }}
              >
                Clear filters
              </button>
            ) : (
              <button type="button" className="button button-primary" onClick={openCreateForm}>
                <Plus size={15} /> Add your first application
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="panel table-panel">
          <div className="table-scroll">
            <table className="applications-table">
              <thead>
                <tr>
                  <th scope="col">Company &amp; role</th>
                  <th scope="col">Status</th>
                  <th scope="col">Date applied</th>
                  <th scope="col">Interviews</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application._id}>
                    <td>
                      <div className="company-cell">
                        <div className="company-logo" aria-hidden="true">
                          {application.company?.trim().charAt(0)?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <span className="company-name">{application.company}</span>
                          <span className="company-role">{application.role}</span>
                          {application.location && (
                            <span className="company-location">
                              <MapPin size={11} /> {application.location}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <label className="status-control">
                        <span className="sr-only">Status for {application.company}</span>
                        <StatusBadge status={application.status} />
                        <ChevronDown className="status-control-chevron" size={11} />
                        <select
                          className={`status-select status-select-${application.status?.toLowerCase()}`}
                          value={application.status}
                          disabled={busyId === application._id}
                          onChange={(event) => void changeStatus(application, event.target.value)}
                          aria-label={`Change ${application.company} status`}
                        >
                          {statuses.map((status) => <option key={status}>{status}</option>)}
                        </select>
                      </label>
                    </td>
                    <td className="date-cell">{formatDate(application.appliedAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="interview-count-button"
                        onClick={() => setInterviewTarget(application)}
                        aria-label={`Manage ${application.interviews?.length ?? 0} interviews for ${application.company}`}
                      >
                        <CalendarDays size={13} />
                        {application.interviews?.length ?? 0}
                        <span>Manage</span>
                      </button>
                    </td>
                    <td>
                      <div className="table-actions">
                        {safeHttpUrl(application.jobUrl) && (
                          <a
                            className="icon-button"
                            href={application.jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${application.company} job posting`}
                          >
                            <ExternalLink size={14} />
                          </a>
                        )}
                        <button
                          type="button"
                          className="icon-button"
                          onClick={() => openEditForm(application)}
                          aria-label={`Edit ${application.company} application`}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="icon-button icon-button-danger"
                          onClick={() => setDeleteTarget(application)}
                          aria-label={`Delete ${application.company} application`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="table-pagination">
            <span>
              Page {page} · {applications.length} shown
              {meta.hasMore && (
                page >= 1000 ? " · maximum page reached" : " · more available"
              )}
            </span>
            <div className="pagination-actions">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                aria-label="Next page"
                disabled={!meta.hasMore || page >= 1000 || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </section>
      )}

      {formOpen && (
        <Dialog
          title={formApplication ? "Edit application" : "Add an application"}
          subtitle="Keep the details that help you take the next step."
          onClose={() => setFormOpen(false)}
        >
          <ApplicationForm
            key={formApplication?._id ?? "new-application"}
            initialApplication={formApplication}
            onSubmit={saveApplication}
            onCancel={() => setFormOpen(false)}
            serverError={formError}
          />
        </Dialog>
      )}

      {deleteTarget && (
        <Dialog
          title="Remove application?"
          subtitle="This action cannot be undone."
          onClose={() => setDeleteTarget(null)}
        >
          <p className="delete-copy">
            Remove <strong>{deleteTarget.company} · {deleteTarget.role}</strong> and its interview records?
          </p>
          {actionError && <p className="form-server-error" role="alert">{actionError}</p>}
          <footer className="form-footer">
            <button type="button" className="button button-secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="button button-danger"
              disabled={busyId === deleteTarget._id}
              onClick={() => void confirmDelete()}
            >
              <Trash2 size={14} />
              {busyId === deleteTarget._id ? "Removing..." : "Remove application"}
            </button>
          </footer>
        </Dialog>
      )}

      {interviewTarget && (
        <InterviewManager
          application={interviewTarget}
          onClose={() => setInterviewTarget(null)}
          onChanged={async () => {
            reload();
            await refreshAnalytics();
          }}
          notify={notify}
        />
      )}
    </div>
  );
}
