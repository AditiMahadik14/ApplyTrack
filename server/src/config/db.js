import mongoose from "mongoose";

export async function connectToDatabase(uri) {
  if (typeof uri !== "string" || uri.trim() === "") {
    throw new Error("MONGODB_URI is required to start the API.");
  }

  await mongoose.connect(uri.trim());
  return mongoose.connection;
}
