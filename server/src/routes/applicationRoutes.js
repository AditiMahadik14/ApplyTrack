import { Router } from "express";
import {
  createApplication,
  createInterview,
  deleteApplication,
  deleteInterview,
  getApplication,
  listApplications,
  updateApplication,
  updateInterview
} from "../controllers/applicationController.js";

const router = Router();

router
  .route("/")
  .get(listApplications)
  .post(createApplication);

router
  .route("/:applicationId")
  .get(getApplication)
  .patch(updateApplication)
  .delete(deleteApplication);

router
  .route("/:applicationId/interviews")
  .post(createInterview);

router
  .route("/:applicationId/interviews/:interviewId")
  .patch(updateInterview)
  .delete(deleteInterview);

export default router;
