const Camp = require("../models/Camp");
const asyncHandler = require("../utils/asyncHandler");
const createNotification = require("../utils/createNotification");

exports.listCamps = asyncHandler(async (req, res) => {
  const query = req.query.all === "true" && req.user.role === "admin"
    ? {}
    : { status: "upcoming", endsAt: { $gte: new Date() } };
  if (req.query.city) query.city = new RegExp(String(req.query.city).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const camps = await Camp.find(query).sort({ startsAt: 1 }).limit(100).lean();
  res.json({ camps });
});

exports.createCamp = asyncHandler(async (req, res) => {
  const { title, description, organizer, location, city, state, startsAt, endsAt, capacity } = req.body;
  if (!startsAt || !endsAt || new Date(endsAt) <= new Date(startsAt)) {
    return res.status(400).json({ message: "The camp end time must be after its start time." });
  }
  if (new Date(startsAt) < new Date()) {
    return res.status(400).json({ message: "The camp start time must be in the future." });
  }
  const camp = await Camp.create({ title, description, organizer, location, city, state, startsAt, endsAt, capacity });
  res.status(201).json({ camp });
});

exports.joinCamp = asyncHandler(async (req, res) => {
  const camp = await Camp.findById(req.params.id);
  if (!camp || camp.status !== "upcoming" || camp.endsAt < new Date()) {
    return res.status(404).json({ message: "This camp is not currently open for registration." });
  }
  if (camp.attendees.some((attendee) => attendee.equals(req.user._id))) {
    return res.status(409).json({ message: "You are already registered for this camp." });
  }
  if (camp.attendees.length >= camp.capacity) return res.status(409).json({ message: "This camp has reached capacity." });
  camp.attendees.push(req.user._id);
  await camp.save();
  await createNotification(req.user._id, "Camp registration confirmed", `You are registered for ${camp.title}.`, "camp", "/camps");
  res.json({ camp, message: "You are registered for this camp." });
});

exports.cancelCamp = asyncHandler(async (req, res) => {
  const camp = await Camp.findByIdAndUpdate(req.params.id, { status: "cancelled" }, { new: true, runValidators: true });
  if (!camp) return res.status(404).json({ message: "Camp not found." });
  res.json({ camp });
});