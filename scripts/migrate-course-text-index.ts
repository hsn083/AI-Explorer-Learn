import fs from "fs";
import path from "path";
import mongoose from "mongoose";

for (const file of [".env.local", ".env"]) {
  const envPath = path.join(process.cwd(), file);
  if (!fs.existsSync(envPath)) continue;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !(match[1] in process.env)) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

async function migrateCourseTextIndex() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) throw new Error("MONGODB_URI environment variable is required");

  await mongoose.connect(mongoUri);
  const database = mongoose.connection.db;
  if (!database) throw new Error("MongoDB connection is not available");

  const courses = database.collection("courses");
  const indexName = "title_text_description_text";
  const indexes = await courses.indexes();
  const existingIndex = indexes.find((index) => index.name === indexName);

  if (existingIndex && existingIndex.language_override !== "_textLanguage") {
    await courses.dropIndex(indexName);
  }

  await courses.createIndex(
    { title: "text", description: "text" },
    { name: indexName, default_language: "english", language_override: "_textLanguage" }
  );
  console.log("Course text index migration completed.");
}

migrateCourseTextIndex()
  .catch((error) => {
    console.error("Course text index migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
