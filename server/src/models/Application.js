import mongoose from "mongoose";

export const applicationStatuses = [
  "Applied",
  "Interviewing",
  "Offer",
  "Rejected",
  "Withdrawn"
];

const interviewTypes = ["Phone", "Video", "On-site", "Other"];

const interviewSchema = new mongoose.Schema(
  {
    scheduledAt: {
      type: Date,
      required: true
    },
    type: {
      type: String,
      enum: interviewTypes,
      default: "Other"
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    outcome: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    }
  },
  { timestamps: true }
);

const applicationSchema = new mongoose.Schema(
  {
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },
    role: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160
    },
    status: {
      type: String,
      enum: applicationStatuses,
      default: "Applied",
      index: true
    },
    location: {
      type: String,
      trim: true,
      maxlength: 160,
      default: ""
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      default: ""
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: ""
    },
    interviews: {
      type: [interviewSchema],
      default: []
    }
  },
  { timestamps: true }
);

applicationSchema.index({ company: 1, role: 1 });
applicationSchema.index({ updatedAt: -1 });
applicationSchema.index({ status: 1, updatedAt: -1 });
applicationSchema.index({ appliedAt: -1 });
applicationSchema.index({ role: 1 });

const Application =
  mongoose.models.Application ||
  mongoose.model("Application", applicationSchema);

export default Application;
