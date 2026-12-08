const mongoose = require("mongoose");

const campSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1500, default: "" },
  organizer: { type: String, required: true, trim: true, maxlength: 120 },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  city: { type: String, required: true, trim: true, maxlength: 80, index: true },
  state: { type: String, trim: true, maxlength: 80, default: "" },
  startsAt: { type: Date, required: true, index: true },
  endsAt: { type: Date, required: true },
  capacity: { type: Number, min: 1, max: 10000, default: 100 },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: { type: String, enum: ["upcoming", "completed", "cancelled"], default: "upcoming" },
}, { timestamps: true });

module.exports = mongoose.model("Camp", campSchema);