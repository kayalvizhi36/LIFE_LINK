const BloodRequest = require("../models/BloodRequest");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const createNotification = require("../utils/createNotification");
const { acceptEmergencyRequest } = require("../utils/emergencyRequests");

exports.listRequests = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const query = {};
  if (req.query.status) query.status = req.query.status;
  else query.status = { $in: ["open", "matched"] };
  if (req.query.bloodGroup) query.bloodGroup = req.query.bloodGroup;
  if (req.query.city) query.city = new RegExp(String(req.query.city).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  if (req.user.role !== "admin") {
    const visibleRequests = [{ isEmergency: { $ne: true } }, { requester: req.user._id }];
    if (
      req.user.role === "donor"
      && req.user.availableToDonate
      && req.user.emergencyNotificationsEnabled
      && req.user.bloodGroup
    ) {
      visibleRequests.push({ isEmergency: true, bloodGroup: req.user.bloodGroup });
    }
    query.$or = visibleRequests;
  }
  const [requests, total] = await Promise.all([
    BloodRequest.find(query).populate("requester", "name").sort({ urgency: -1, neededBy: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    BloodRequest.countDocuments(query),
  ]);
  const safeRequests = requests.map((request) => {
    if (!request.isEmergency) return request;
    const { matchedDonors = [], rejectedDonors = [], ...publicRequest } = request;
    return {
      ...publicRequest,
      acceptedDonorCount: matchedDonors.length,
      acceptedByCurrentDonor: matchedDonors.some((id) => String(id) === String(req.user._id)),
      rejectedByCurrentDonor: rejectedDonors.some((id) => String(id) === String(req.user._id)),
    };
  });
  res.json({ requests: safeRequests, page, pages: Math.ceil(total / limit), total });
});

exports.createRequest = asyncHandler(async (req, res) => {
  const {
    patientName, bloodGroup, units, hospital, city, state, urgency, neededBy, notes,
    isEmergency, contactNumber, emergencyDescription,
  } = req.body;
  if (isEmergency && req.user.role !== "recipient") {
    return res.status(403).json({ message: "Only recipient accounts can create emergency blood requests." });
  }
  if (
    isEmergency
    && (
      typeof contactNumber !== "string"
      || !contactNumber.trim()
      || typeof emergencyDescription !== "string"
      || !emergencyDescription.trim()
    )
  ) {
    return res.status(400).json({ message: "Contact number and emergency description are required for an emergency request." });
  }
  if (neededBy && new Date(neededBy) < new Date(new Date().setHours(0, 0, 0, 0))) {
    return res.status(400).json({ message: "The needed-by date cannot be in the past." });
  }
  const request = await BloodRequest.create({
    requester: req.user._id,
    patientName,
    bloodGroup,
    units,
    hospital,
    city,
    state,
    urgency,
    neededBy,
    notes,
    isEmergency: isEmergency === true,
    contactNumber: isEmergency === true ? contactNumber : "",
    emergencyDescription: isEmergency === true ? emergencyDescription : "",
  });
  const io = req.app.get("io");
  if (request.isEmergency) {
    const donors = await User.find({
      role: "donor",
      isActive: true,
      availableToDonate: true,
      emergencyNotificationsEnabled: true,
      bloodGroup: request.bloodGroup,
    }).select("_id");
    const recipients = donors.map((donor) => donor._id);
    let notifications = [];
    if (recipients.length) {
      notifications = await createNotification(
        recipients,
        `Emergency blood needed: ${request.bloodGroup}`,
        `${request.units} unit(s) needed at ${request.hospital}, ${request.city}.`,
        "request",
        "/notifications",
        request._id,
      );
      const emergencyDetails = {
        _id: String(request._id),
        isEmergency: true,
        patientName: request.patientName,
        bloodGroup: request.bloodGroup,
        units: request.units,
        hospital: request.hospital,
        city: request.city,
        state: request.state,
        contactNumber: request.contactNumber,
        emergencyDescription: request.emergencyDescription,
        urgency: request.urgency,
        neededBy: request.neededBy,
        status: request.status,
        acceptedDonorCount: 0,
        acceptedByCurrentDonor: false,
        rejectedByCurrentDonor: false,
      };
      recipients.forEach((recipient, index) => {
        io.to(`user:${recipient}`).emit("receiveEmergencyNotification", {
          request: emergencyDetails,
          notification: notifications[index]?.toObject(),
        });
      });
    }
    io.to(`user:${req.user._id}`).emit("newEmergencyRequest", {
      requestId: String(request._id),
      status: request.status,
    });
    res.status(201).json({ request, notifiedDonors: recipients.length });
    return;
  }

  const donors = await User.find({
    role: "donor",
    isActive: true,
    availableToDonate: true,
    bloodGroup,
    city: new RegExp(`^${String(city).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"),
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
  if (req.user.role !== "donor") return res.status(403).json({ message: "Only donor accounts can respond to blood requests." });
  const request = await BloodRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ message: "Blood request not found." });
  if (request.isEmergency) {
    const result = await acceptEmergencyRequest({
      requestId: request._id,
      donorId: req.user._id,
      io: req.app.get("io"),
    });
    return res.json({ request: result, message: "The requester has been notified. Thank you for responding." });
  }
  if (request.status !== "open" && request.status !== "matched") return res.status(409).json({ message: "This request is no longer accepting donors." });
  if (request.matchedDonors.some((id) => id.equals(req.user._id))) {
    return res.status(409).json({ message: "You have already responded to this request." });
  }
  request.matchedDonors.push(req.user._id);
  request.status = "matched";
  await request.save();
  const notification = await createNotification(
    request.requester,
    "A donor responded to your request",
    `${req.user.name} is available to help with your ${request.bloodGroup} blood request.`,
    "request",
    "/requests",
  );
  req.app.get("io").to(`user:${request.requester}`).emit("requestAccepted", {
    requestId: String(request._id),
    status: request.status,
    donorName: req.user.name,
    notification: notification.toObject(),
  });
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