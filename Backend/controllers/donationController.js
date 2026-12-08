const Donation = require("../models/Donation");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const createNotification = require("../utils/createNotification");

async function recordCompletion(donation) {
  await User.findByIdAndUpdate(donation.donor, { lastDonationDate: donation.donationDate, availableToDonate: false });
  await createNotification(
    donation.donor,
    "Donation recorded",
    "Your completed donation has been added to your LifeLink history.",
    "donation",
    "/donations",
  );
}

exports.listDonations = asyncHandler(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { donor: req.user._id };
  const donations = await Donation.find(filter)
    .populate("donor", "name bloodGroup city")
    .populate({ path: "request", select: "patientName bloodGroup hospital city status" })
    .sort({ donationDate: -1 })
    .limit(100)
    .lean();
  res.json({ donations });
});

exports.createDonation = asyncHandler(async (req, res) => {
  if (req.user.role !== "donor") return res.status(403).json({ message: "Only donors can record a donation." });
  const { donationDate, location, units, request: requestId, notes, status } = req.body;
  if (status && !["scheduled", "completed"].includes(status)) {
    return res.status(400).json({ message: "Choose scheduled or completed." });
  }
  const donation = await Donation.create({ donor: req.user._id, donationDate, location, units, request: requestId || null, notes, status });
  if (donation.status === "completed") await recordCompletion(donation);
  res.status(201).json({ donation });
});

exports.updateDonation = asyncHandler(async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) return res.status(404).json({ message: "Donation record not found." });
  if (req.user.role !== "admin" && !donation.donor.equals(req.user._id)) {
    return res.status(403).json({ message: "You can only update your own donation records." });
  }
  if (!["scheduled", "completed", "cancelled"].includes(req.body.status)) {
    return res.status(400).json({ message: "Choose scheduled, completed, or cancelled." });
  }
  const wasCompleted = donation.status === "completed";
  donation.status = req.body.status;
  await donation.save();
  if (!wasCompleted && donation.status === "completed") {
    await recordCompletion(donation);
  }
  res.json({ donation });
});