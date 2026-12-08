const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

exports.listDonors = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const query = { role: "donor", isActive: true, availableToDonate: true };
  if (req.query.bloodGroup) query.bloodGroup = req.query.bloodGroup;
  if (req.query.city) query.city = new RegExp(String(req.query.city).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [donors, total] = await Promise.all([
    User.find(query).select("name bloodGroup city state phone lastDonationDate").sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(query),
  ]);
  res.json({ donors, page, pages: Math.ceil(total / limit), total });
});