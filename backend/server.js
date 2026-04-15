require("dotenv").config();
const app = require("./src/app");
const env = require("./src/config/env");
const connectDb = require("./src/config/db");

const start = async () => {
  try {
    await connectDb();
    app.listen(env.port, () => {
      console.log(`Server running on port ${env.port}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

start();
