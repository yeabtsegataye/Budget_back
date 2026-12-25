// scripts/resetPassword.js
// Standalone tool: reset a user's password directly in MongoDB.
// This does NOT touch the running server — it only updates the database.
//
// Run from the backend folder (so .env is loaded):
//   node scripts/resetPassword.js you@example.com "NewPassword123"
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

(async () => {
  const email = (process.argv[2] || '').toLowerCase().trim();
  const password = process.argv[3] || '';
  if (!email || !password) {
    console.error('Usage: node scripts/resetPassword.js <email> <new-password>');
    console.error('Example: node scripts/resetPassword.js user@example.com "MyNewPass123"');
    process.exit(1);
  }
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI not found. Run this from the backend folder so the local .env is loaded.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ email });
    if (!user) {
      console.error(`No user found with email: ${email}`);
      process.exit(1);
    }
    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordCode = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    console.log(`Password reset successfully for ${user.email} (${user.displayName})`);
  } catch (err) {
    console.error('Reset failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
