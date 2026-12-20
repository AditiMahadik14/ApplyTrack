import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

const statuses = ["Applied", "Interviewing", "Offer", "Rejected", "Withdrawn"];

const applicationSchema = z.object({
  company: z.string().trim().min(1, "Enter a company name.").max(160),
  role: z.string().trim().min(1, "Enter a role title.").max(160),
  status: z.enum(statuses),
  location: z.string().trim().max(160),
  jobUrl: z.union([
    z.string().trim().max(2048).url("Enter a valid URL.").refine((value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === "http:" || protocol === "https:";
      } catch {
        return false;
      }
    }, "Use an http or https URL."),
    z.literal("")
  ]),
  appliedAt: z.string().min(1, "Choose an application date."),
  notes: z.string().trim().max(5000)
});

function dateInputValue(value) {
  if (!value) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default function ApplicationForm({
  initialApplication,
  onSubmit,
  onCancel,
  serverError
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      company: initialApplication?.company ?? "",
      role: initialApplication?.role ?? "",
      status: initialApplication?.status ?? "Applied",
      location: initialApplication?.location ?? "",
      jobUrl: initialApplication?.jobUrl ?? "",
      appliedAt: dateInputValue(initialApplication?.appliedAt),
      notes: initialApplication?.notes ?? ""
    }
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="form-body">
        <div className="form-field">
          <label htmlFor="company">Company <span>*</span></label>
          <input
            autoFocus
            className="form-control"
            id="company"
            placeholder="e.g. Northstar Labs"
            {...register("company")}
          />
          {errors.company && <span className="form-error">{errors.company.message}</span>}
        </div>
        <div className="form-field">
          <label htmlFor="role">Role title <span>*</span></label>
          <input
            className="form-control"
            id="role"
            placeholder="e.g. Product Designer"
            {...register("role")}
          />
          {errors.role && <span className="form-error">{errors.role.message}</span>}
        </div>
        <div className="form-field">
          <label htmlFor="status">Status</label>
          <select className="form-select" id="status" {...register("status")}>
            {statuses.map((status) => <option key={status}>{status}</option>)}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="appliedAt">Date applied <span>*</span></label>
          <input className="form-control" id="appliedAt" type="date" {...register("appliedAt")} />
          {errors.appliedAt && <span className="form-error">{errors.appliedAt.message}</span>}
        </div>
        <div className="form-field">
          <label htmlFor="location">Location</label>
          <input
            className="form-control"
            id="location"
            placeholder="Remote, New York..."
            {...register("location")}
          />
          {errors.location && <span className="form-error">{errors.location.message}</span>}
        </div>
        <div className="form-field">
          <label htmlFor="jobUrl">Job posting URL</label>
          <input
            className="form-control"
            id="jobUrl"
            placeholder="https://..."
            type="url"
            {...register("jobUrl")}
          />
          {errors.jobUrl && <span className="form-error">{errors.jobUrl.message}</span>}
        </div>
        <div className="form-field form-field-full">
          <label htmlFor="notes">Notes</label>
          <textarea
            className="form-textarea"
            id="notes"
            placeholder="Add context, a contact, or your next step..."
            {...register("notes")}
          />
          {errors.notes && <span className="form-error">{errors.notes.message}</span>}
        </div>
      </div>
      {serverError && <p className="form-server-error" role="alert">{serverError}</p>}
      <footer className="form-footer">
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button-primary" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : initialApplication ? "Save changes" : "Add application"}
        </button>
      </footer>
    </form>
  );
}
