const mongoose = require("mongoose");

const bloodRequestSchema = new mongoose.Schema({
  requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  patientName: { type: String, required: true, trim: true, maxlength: 100 },
  bloodGroup: { type: String, enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"], required: true, index: true },
  units: { type: Number, required: true, min: 1, max: 20 },
  isEmergency: { type: Boolean, default: false, index: true },
  hospital: { type: String, required: true, trim: true, maxlength: 120 },
  city: { type: String, required: true, trim: true, maxlength: 80, index: true },
  state: { type: String, trim: true, maxlength: 80, default: "" },
  contactNumber: { type: String, trim: true, maxlength: 24, default: "" },
  urgency: { type: String, enum: ["normal", "high", "urgent", "critical"], default: "normal" },
  neededBy: { type: Date, required: true },
  notes: { type: String, trim: true, maxlength: 1000, default: "" },
  emergencyDescription: { type: String, trim: true, maxlength: 1000, default: "" },
  status: { type: String, enum: ["open", "matched", "fulfilled", "cancelled"], default: "open", index: true },
  matchedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  rejectedDonors: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
}, { timestamps: true });

module.exports = mongoose.model("BloodRequest", bloodRequestSchema);