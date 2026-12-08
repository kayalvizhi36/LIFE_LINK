const BloodRequest = require("../models/BloodRequest");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const createNotification = require("../utils/createNotification");

exports.listRequests = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const query = {};
  if (req.query.status) query.status = req.query.status;
  else query.status = { $in: ["open", "matched"] };
  if (req.query.bloodGroup) query.bloodGroup = req.query.bloodGroup;
  if (req.query.city) query.city = new RegExp(String(req.query.city).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [requests, total] = await Promise.all([
    BloodRequest.find(query).populate("requester", "name phone").sort({ urgency: -1, neededBy: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    BloodRequest.countDocuments(query),
  ]);
  res.json({ requests, page, pages: Math.ceil(total / limit), total });
});

exports.createRequest = asyncHandler(async (req, res) => {
  const { patientName, bloodGroup, units, hospital, city, state, urgency, neededBy, notes } = req.body;
  if (neededBy && new Date(neededBy) < new Date(new Date().setHours(0, 0, 0, 0))) {
    return res.status(400).json({ message: "The needed-by date cannot be in the past." });
  }
  const request = await BloodRequest.create({
    requester: req.user._id, patientName, bloodGroup, units, hospital, city, state, urgency, neededBy, notes,
  });
  const donors = await User.find({
    role: "donor", isActive: true, availableToDonate: true, bloodGroup, city: new RegExp(`^${String(city).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
  }).select("_id");
  if (donors.length) {
    await createNotification(
      donors.map((donor) => donor._id),
      `Blood needed nearby: ${bloodGroup}`,
      `${units} unit(s) requested at ${hospital}, ${city}.`,
      "request",
      "/requests",
    );
  }
  res.status(201).json({ request });
});

exports.respondToRequest = asyncHandler(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Blood request not found." });
  if (request.status !== "open" && request.status !== "matched") return res.status(409).json({ message: "This request is no longer accepting donors." });
  if (req.user.role !== "donor") return res.status(403).json({ message: "Only donor accounts can respond to blood requests." });
  if (request.matchedDonors.some((id) => id.equals(req.user._id))) {
    return res.status(409).json({ message: "You have already responded to this request." });
  }
  request.matchedDonors.push(req.user._id);
  request.status = "matched";
  await request.save();
  await createNotification(
    request.requester,
    "A donor responded to your request",
    `${req.user.name} is available to help with your ${request.bloodGroup} blood request.`,
    "request",
    "/requests",
  );
  res.json({ request, message: "The requester has been notified. Thank you for responding." });
});

exports.cancelRequest = asyncHandler(async (req, res) => {
  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Blood request not found." });
  if (req.user.role !== "admin" && !request.requester.equals(req.user._id)) {
    return res.status(403).json({ message: "You can only close requests you created." });
  }
  if (["fulfilled", "cancelled"].includes(request.status)) {
    return res.status(409).json({ message: "This request is already closed." });
  }
  request.status = req.body.status === "fulfilled" && req.user.role === "admin" ? "fulfilled" : "cancelled";
  await request.save();
  res.json({ request });
});