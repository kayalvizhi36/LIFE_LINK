const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const asyncHandler = require("../utils/asyncHandler");

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  bloodGroup: user.bloodGroup,
  city: user.city,
  state: user.state,
  availableToDonate: user.availableToDonate,
  emergencyNotificationsEnabled: user.emergencyNotificationsEnabled,
  lastDonationDate: user.lastDonationDate,
  createdAt: user.createdAt,
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role, bloodGroup, city, state } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: "Name, email, and password are required." });
  if (password.length < 8) return res.status(400).json({ message: "Password must be at least 8 characters." });
  if (role && !["donor", "recipient"].includes(role)) {
    return res.status(400).json({ message: "Choose donor or recipient as your account type." });
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) return res.status(409).json({ message: "An account with this email already exists." });

  const user = await User.create({
    name, email: normalizedEmail, password, phone,
    role: role || "donor", bloodGroup: bloodGroup || null, city, state,
  });
  return res.status(201).json({ token: generateToken(user._id), user: publicUser(user) });
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }
  return res.json({ token: generateToken(user._id), user: publicUser(user) });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "phone", "bloodGroup", "city", "state", "availableToDonate", "emergencyNotificationsEnabled"];
  if (
    req.user.role !== "donor"
    && (req.body.availableToDonate !== undefined || req.body.emergencyNotificationsEnabled !== undefined)
  ) {
    return res.status(403).json({ message: "Only donor accounts can change donor availability and emergency alert settings." });
  }
  for (const key of ["availableToDonate", "emergencyNotificationsEnabled"]) {
    if (req.body[key] !== undefined && typeof req.body[key] !== "boolean") {
      return res.status(400).json({ message: `${key} must be true or false.` });
    }
  }
  for (const key of allowed) {
    if (req.body[key] !== undefined) req.user[key] = req.body[key];
  }
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});