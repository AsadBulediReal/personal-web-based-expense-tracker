import express from "express";
import { exportReport, getEmailSettings, monthlyReport, sendYesterdayReportNow, updateEmailSettings } from "../controllers/reportController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/monthly", monthlyReport);
router.get("/email-settings", getEmailSettings);
router.put("/email-settings", updateEmailSettings);
router.post("/send-yesterday-email", sendYesterdayReportNow);
router.post("/export", exportReport);

export default router;
