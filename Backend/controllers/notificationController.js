const Notification = require("../models/Notification");
const asyncHandler = require("../utils/asyncHandler");

exports.listNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id })
      .populate("request", "isEmergency patientName bloodGroup units hospital city state contactNumber emergencyDescription urgency neededBy status matchedDonors rejectedDonors")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    Notification.countDocuments({ recipient: req.user._id, readAt: null }),
  ]);
  notifications.forEach((notification) => {
    if (!notification.request?.isEmergency) return;
    const request = notification.request;
    const matchedDonors = request.matchedDonors || [];
    const rejectedDonors = request.rejectedDonors || [];
    request.acceptedDonorCount = matchedDonors.length;
    request.acceptedByCurrentDonor = matchedDonors.some((id) => String(id) === String(req.user._id));
    request.rejectedByCurrentDonor = rejectedDonors.some((id) => String(id) === String(req.user._id));
    delete request.matchedDonors;
    delete request.rejectedDonors;
  });
  res.json({ notifications, unreadCount });
});

exports.markRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { readAt: new Date() },
    { new: true },
  );
  if (!notification) return res.status(404).json({ message: "Notification not found." });
  res.json({ notification });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, readAt: null }, { readAt: new Date() });
  res.json({ message: "All notifications marked as read." });
});