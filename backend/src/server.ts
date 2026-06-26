import express from "express";
import dotenv from "dotenv";
import morgan from "morgan";
import getPort from "get-port";
import cors from "cors";

import kundliRouter from "./modules/kundli.routes";

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));
app.use(
  cors({
    origin: "*",
  }),
);

app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
  });
});

app.use("/api/kundli", kundliRouter);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    console.error(err);

    res.status(500).json({
      success: false,
      message: err.message || "Internal Server Error",
    });
  },
);

async function startServer() {
  try {
    const port = await getPort({ port: 9090 });
    app.listen(port, () => {
      console.log(`Server running at http://localhost:${port} || PORT:${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
