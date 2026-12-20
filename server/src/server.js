import "dotenv/config";
import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import app from "./app.js";
import { connectToDatabase } from "./config/db.js";

function getPort(value) {
  const port = Number(value ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }
  return port;
}

export async function startServer(env = process.env) {
  const port = getPort(env.PORT);
  await connectToDatabase(env.MONGODB_URI);
  const server = app.listen(port, env.HOST ?? "127.0.0.1");

  try {
    await new Promise((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
  } catch (error) {
    await mongoose.disconnect();
    throw error;
  }

  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startServer()
    .then((server) => {
      console.log(`ApplyTrack API listening on port ${server.address().port}.`);
      const shutdown = () => {
        server.close(async () => {
          try {
            await mongoose.disconnect();
          } catch (error) {
            console.error("Failed to disconnect from MongoDB cleanly.", error);
            process.exitCode = 1;
          }
        });
      };
      process.once("SIGINT", shutdown);
      process.once("SIGTERM", shutdown);
    })
    .catch((error) => {
      console.error("Unable to start the ApplyTrack API.", error);
      process.exitCode = 1;
    });
}
