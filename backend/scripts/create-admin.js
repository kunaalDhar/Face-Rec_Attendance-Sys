/* eslint-disable no-console */
require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const env = require("../src/config/env");
const User = require("../src/models/user");
const ROLES = require("../src/constants/roles");

const main = async () => {
  const [name, email, password] = process.argv.slice(2);

  if (!name || !email || !password) {
    console.error("Usage: node scripts/create-admin.js \"Name\" email@example.com strongPassword");
    process.exit(1);
  }

  await mongoose.connect(env.mongoUri);

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.error("User already exists for this email.");
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    role: ROLES.ADMIN,
  });

  console.log(`Admin created for ${email.toLowerCase()}`);
  process.exit(0);
};

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
