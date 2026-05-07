import { Router } from "express";
import multer from "multer";
import { env } from "../../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { login, me, register } from "../controllers/auth-controller.js";
import { cancelWorkflow, createWorkflowHandler, getWorkflow, listWorkflows } from "../controllers/workflow-controller.js";
import { createMemory, listMemory, searchMemoryHandler } from "../controllers/memory-controller.js";
import { listUploads, uploadFile } from "../controllers/upload-controller.js";

const upload = multer({
  dest: env.UPLOAD_DIR,
  limits: { fileSize: 1024 * 1024 * 500 }
});

export const router = Router();

router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/auth/me", requireAuth, me);

router.post("/uploads", requireAuth, upload.single("file"), uploadFile);
router.get("/uploads", requireAuth, listUploads);

router.post("/workflows", requireAuth, createWorkflowHandler);
router.get("/workflows", requireAuth, listWorkflows);
router.get("/workflows/:id", requireAuth, getWorkflow);
router.post("/workflows/:id/cancel", requireAuth, cancelWorkflow);

router.post("/memory", requireAuth, createMemory);
router.get("/memory", requireAuth, listMemory);
router.post("/memory/search", requireAuth, searchMemoryHandler);

router.post("/chat", requireAuth, createWorkflowHandler);
