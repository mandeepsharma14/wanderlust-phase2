const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose");

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  // username & password (hashed) are added automatically by passportLocalMongoose
});

// Adds username, hash, salt fields + authenticate, serialize, deserialize methods
userSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model("User", userSchema);
