const mongoose = require("mongoose");
const BloodRequest = require("../models/BloodRequest");
const User = require("../models/User");
const createNotification = require("./createNotification");

function requestError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function getEligibleDonor(donorId) {
  const donor = await User.findById(donorId).select("_id name role bloodGroup availableToDonate emergencyNotificationsEnabled isActive");
  if (!donor || !donor.isActive) throw requestError(403, "This donor account is unavailable.");
  if (
    donor.role !== "donor"
    || !donor.availableToDonate
    || !donor.emergencyNotificationsEnabled
    || !donor.bloodGroup
  ) {
    throw requestError(403, "You are not opted in and available to respond to emergency requests.");
  }
  return donor;
}

async function getEligibleRequest(requestId, donor) {
  if (!mongoose.Types.ObjectId.isValid(requestId)) throw requestError(400, "A valid emergency request ID is required.");
  const request = await BloodRequest.findById(requestId);
  if (!request) throw requestError(404, "Blood request not found.");
  if (!request.isEmergency) throw requestError(400, "This action is only available for emergency requests.");
  if (request.requester.equals(donor._id)) throw requestError(403, "You cannot respond to your own request.");
  if (request.bloodGroup !== donor.bloodGroup) throw requestError(403, "Your blood group does not match this request.");
  if (!["open", "matched"].includes(request.status)) throw requestError(409, "This emergency request is no longer accepting donors.");
  return request;
}

async function acceptEmergencyRequest({ requestId, donorId, io }) {
  const donor = await getEligibleDonor(donorId);
  const request = await getEligibleRequest(requestId, donor);

  if (request.rejectedDonors.some((id) => id.equals(donor._id))) {
    throw requestError(409, "You have already rejected this emergency request.");
  }
  if (request.matchedDonors.some((id) => id.equals(donor._id))) {
    throw requestError(409, "You have already accepted this emergency request.");
  }

  // The capacity check and donor addition happen atomically so concurrent accepts cannot overfill a request.
  const updatedRequest = await BloodRequest.findOneAndUpdate(
    {
      _id: request._id,
      isEmergency: true,
      bloodGroup: donor.bloodGroup,
      status: { $in: ["open", "matched"] },
      matchedDonors: { $ne: donor._id },
      rejectedDonors: { $ne: donor._id },
      $expr: { $lt: [{ $size: { $ifNull: ["$matchedDonors", []] } }, "$units"] },
    },
    { $addToSet: { matchedDonors: donor._id }, $set: { status: "matched" } },
    { new: true, runValidators: true },
  );
  if (!updatedRequest) {
    throw requestError(409, "All available donor places for this request have been filled.");
  }

  const notification = await createNotification(
    updatedRequest.requester,
    "A donor accepted your emergency request",
    `${donor.name} accepted your request for ${updatedRequest.bloodGroup} blood.`,
    "request",
    "/requests",
    updatedRequest._id,
  );
  const result = {
    requestId: String(updatedRequest._id),
    status: updatedRequest.status,
    acceptedDonors: updatedRequest.matchedDonors.length,
    units: updatedRequest.units,
    donorName: donor.name,
  };
  const eligibleDonors = await User.find({
    role: "donor",
    isActive: true,
    availableToDonate: true,
    emergencyNotificationsEnabled: true,
    bloodGroup: updatedRequest.bloodGroup,
  }).select("_id");
  eligibleDonors.forEach(({ _id }) => {
    io.to(`user:${_id}`).emit("emergencyRequestUpdated", {
      requestId: result.requestId,
      status: result.status,
      acceptedDonorCount: result.acceptedDonors,
      units: result.units,
    });
  });
  io.to(`user:${updatedRequest.requester}`).emit("requestAccepted", {
    ...result,
    notification: notification.toObject(),
  });
  return result;
}

async function rejectEmergencyRequest({ requestId, donorId }) {
  const donor = await getEligibleDonor(donorId);
  const request = await getEligibleRequest(requestId, donor);
  if (request.matchedDonors.some((id) => id.equals(donor._id))) {
    throw requestError(409, "You have already accepted this emergency request.");
  }
  const updatedRequest = await BloodRequest.findOneAndUpdate(
    {
      _id: request._id,
      isEmergency: true,
      bloodGroup: donor.bloodGroup,
      status: { $in: ["open", "matched"] },
      matchedDonors: { $ne: donor._id },
    },
    { $addToSet: { rejectedDonors: donor._id } },
    { new: true },
  );
  if (!updatedRequest) throw requestError(409, "This emergency request has changed and can no longer be rejected.");
  return { requestId: String(updatedRequest._id), rejected: true };
}

module.exports = { acceptEmergencyRequest, rejectEmergencyRequest };
