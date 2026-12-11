const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 8, select: false },
  phone: { type: String, trim: true, maxlength: 24, default: "" },
  role: { type: String, enum: ["donor", "recipient", "admin"], default: "donor" },
  bloodGroup: { type: String, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], default: null },
  city: { type: String, trim: true, maxlength: 80, default: "" },
  state: { type: String, trim: true, maxlength: 80, default: "" },
  availableToDonate: { type: Boolean, default: true },
  emergencyNotificationsEnabled: { type: Boolean, default: false },
  lastDonationDate: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

userSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model("User", userSchema);