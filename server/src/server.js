import dotenv from "dotenv";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { startReportScheduler } from "./services/reportScheduler.js";

dotenv.config();

const port = process.env.PORT || 5000;

connectDatabase()
  .then(() => {
    app.listen(port, () => {
      console.log(`API listening on http://localhost:${port}`);
      startReportScheduler();
    });
  })
  .catch((error) => {
    console.error("Failed to start server", error);
    process.exit(1);
  });
