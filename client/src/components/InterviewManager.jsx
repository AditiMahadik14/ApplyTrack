import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarClock,
  Clock3,
  Edit3,
  Plus,
  Trash2
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  createInterview,
  deleteInterview,
  getApplication,
  updateInterview
} from "../api/client.js";
import Dialog from "./Dialog.jsx";
import { ErrorPanel } from "./StatePanel.jsx";

const interviewSchema = z.object({
  scheduledAt: z.string().min(1, "Choose a date and time."),
  type: z.enum(["Phone", "Video", "On-site", "Other"]),
  notes: z.string().trim().max(2000),
  outcome: z.string().trim().max(1000)
});

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function formatInterviewDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(date);
}

function InterviewForm({ interview, onSave, onCancel, error }) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(interviewSchema),
    defaultValues: {
      scheduledAt: toLocalDateTime(interview?.scheduledAt),
      type: interview?.type ?? "Other",
      notes: interview?.notes ?? "",
      outcome: interview?.outcome ?? ""
    }
  });

  return (
    <form className="interview-form" onSubmit={handleSubmit(onSave)} noValidate>
      <div className="form-body">
        <div className="form-field">
          <label htmlFor="interview-date">Date and time <span>*</span></label>
          <input
            className="form-control"
            id="interview-date"
            type="datetime-local"
            {...register("scheduledAt")}
          />
          {errors.scheduledAt && <span className="form-error">{errors.scheduledAt.message}</span>}
        </div>
        <div className="form-field">
          <label htmlFor="interview-type">Interview type</label>
          <select className="form-select" id="interview-type" {...register("type")}>
            {["Phone", "Video", "On-site", "Other"].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </div>
        <div className="form-field form-field-full">
          <label htmlFor="interview-notes">Preparation notes</label>
          <textarea
            className="form-textarea"
            id="interview-notes"
            placeholder="Topics to cover, interviewer details, or questions to ask..."
            {...register("notes")}
          />
          {errors.notes && <span className="form-error">{errors.notes.message}</span>}
        </div>
        <div className="form-field form-field-full">
          <label htmlFor="interview-outcome">Outcome / follow-up</label>
          <textarea
            className="form-textarea"
            id="interview-outcome"
            placeholder="Capture the outcome or your next follow-up..."
            {...register("outcome")}
          />
          {errors.outcome && <span className="form-error">{errors.outcome.message}</span>}
        </div>
      </div>
      {error && <p className="form-server-error" role="alert">{error}</p>}
      <footer className="form-footer">
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button-primary" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : interview ? "Save interview" : "Schedule interview"}
        </button>
      </footer>
    </form>
  );
}

export default function InterviewManager({
  application,
  onClose,
  onChanged,
  notify
}) {
  const [interviews, setInterviews] = useState(application.interviews ?? []);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formInterview, setFormInterview] = useState(null);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const loadApplication = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const current = await getApplication(application._id);
      setInterviews(current.interviews ?? []);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setLoading(false);
    }
  }, [application._id]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  async function saveInterview(values) {
    setFormError("");
    try {
      const scheduledDate = new Date(values.scheduledAt);
      if (Number.isNaN(scheduledDate.getTime())) {
        throw new Error("Choose a valid interview date and time.");
      }
      const interviewData = {
        ...values,
        scheduledAt: scheduledDate.toISOString()
      };
      const saved = formInterview
        ? await updateInterview(application._id, formInterview._id, interviewData)
        : await createInterview(application._id, interviewData);
      setInterviews((current) =>
        formInterview
          ? current.map((item) => item._id === saved._id ? saved : item)
          : [...current, saved]
      );
      setFormInterview(null);
      setCreating(false);
      notify(formInterview ? "Interview updated." : "Interview scheduled.");
      await onChanged();
    } catch (error) {
      setFormError(error.message);
    }
  }

  async function removeInterview(interview) {
    if (!window.confirm("Remove this interview from the application?")) return;
    try {
      await deleteInterview(application._id, interview._id);
      setInterviews((current) => current.filter((item) => item._id !== interview._id));
      notify("Interview removed.");
      await onChanged();
    } catch (error) {
      setLoadError(error.message);
    }
  }

  const showForm = creating || Boolean(formInterview);

  return (
    <Dialog
      title={`Interviews · ${application.company}`}
      subtitle={`${application.role} interview schedule and notes`}
      onClose={onClose}
      wide
    >
      {loadError && <ErrorPanel message={loadError} onRetry={loadApplication} />}
      {showForm ? (
        <InterviewForm
          key={formInterview?._id ?? "new-interview"}
          interview={formInterview}
          onSave={saveInterview}
          onCancel={() => {
            setCreating(false);
            setFormInterview(null);
            setFormError("");
          }}
          error={formError}
        />
      ) : (
        <>
          <div className="interview-toolbar">
            <span>{interviews.length} {interviews.length === 1 ? "interview" : "interviews"}</span>
            <button
              type="button"
              className="button button-primary button-small"
              onClick={() => {
                setFormError("");
                setCreating(true);
              }}
            >
              <Plus size={14} /> Schedule interview
            </button>
          </div>
          {loading ? (
            <div className="modal-empty">Loading interviews...</div>
          ) : interviews.length === 0 ? (
            <div className="modal-empty">
              <CalendarClock size={23} />
              <p>No interviews scheduled for this application yet.</p>
            </div>
          ) : (
            <div className="interview-list">
              {[...interviews]
                .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
                .map((interview) => (
                  <article className="interview-item" key={interview._id}>
                    <div className="interview-date-icon"><Clock3 size={16} /></div>
                    <div className="interview-details">
                      <strong>{formatInterviewDate(interview.scheduledAt)}</strong>
                      <span>{interview.type ?? "Other"} interview</span>
                      {interview.notes && <span className="interview-notes">{interview.notes}</span>}
                      {interview.outcome && <span className="interview-notes"><b>Follow-up:</b> {interview.outcome}</span>}
                    </div>
                    <div className="interview-actions">
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Edit interview"
                        onClick={() => {
                          setFormError("");
                          setFormInterview(interview);
                        }}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-button icon-button-danger"
                        aria-label="Delete interview"
                        onClick={() => void removeInterview(interview)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
