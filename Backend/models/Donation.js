const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema({
  donor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  request: { type: mongoose.Schema.Types.ObjectId, ref: "BloodRequest", default: null },
  donationDate: { type: Date, required: true },
  location: { type: String, required: true, trim: true, maxlength: 120 },
  units: { type: Number, min: 1, max: 2, default: 1 },
  status: { type: String, enum: ["scheduled", "completed", "cancelled"], default: "scheduled", index: true },
  notes: { type: String, trim: true, maxlength: 500, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("Donation", donationSchema);