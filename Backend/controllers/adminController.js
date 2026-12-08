const User = require("../models/User");
const BloodRequest = require("../models/BloodRequest");
const Donation = require("../models/Donation");
const Camp = require("../models/Camp");
const asyncHandler = require("../utils/asyncHandler");

exports.getStats = asyncHandler(async (_req, res) => {
  const [donors, recipients, activeRequests, completedDonations, upcomingCamps, recentRequests] = await Promise.all([
    User.countDocuments({ role: "donor", isActive: true }),
    User.countDocuments({ role: "recipient", isActive: true }),
    BloodRequest.countDocuments({ status: { $in: ["open", "matched"] } }),
    Donation.countDocuments({ status: "completed" }),
    Camp.countDocuments({ status: "upcoming", endsAt: { $gte: new Date() } }),
    BloodRequest.find().populate("requester", "name").sort({ createdAt: -1 }).limit(6).lean(),
  ]);
  res.json({ stats: { donors, recipients, activeRequests, completedDonations, upcomingCamps }, recentRequests });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  if (["donor", "recipient", "admin"].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.search) {
    const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).select("-password").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  res.json({ users, page, pages: Math.ceil(total / limit), total });
});

exports.setUserActive = asyncHandler(async (req, res) => {
  if (typeof req.body.isActive !== "boolean") {
    return res.status(400).json({ message: "isActive must be true or false." });
  }
  if (String(req.user._id) === req.params.id) return res.status(400).json({ message: "You cannot deactivate your own account." });
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true, runValidators: true }).select("-password");
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json({ user });
});

exports.createAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, setupKey } = req.body;
  if (!process.env.ADMIN_SETUP_KEY || setupKey !== process.env.ADMIN_SETUP_KEY) {
    return res.status(403).json({ message: "A valid ADMIN_SETUP_KEY is required." });
  }
  if (await User.exists({ role: "admin" })) {
    return res.status(409).json({ message: "An administrator account already exists. Sign in and manage access from the admin panel." });
  }
  if (!name || !email || !password || password.length < 12) {
    return res.status(400).json({ message: "Name, email, and a password of at least 12 characters are required." });
  }
  if (await User.exists({ email: email.trim().toLowerCase() })) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  const user = await User.create({ name, email, password, role: "admin" });
  res.status(201).json({ message: "Administrator account created.", id: user._id });
});