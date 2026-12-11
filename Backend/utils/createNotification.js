const Notification = require("../models/Notification");

module.exports = function createNotification(recipient, title, message, type, link = "", request = null) {
  const notification = { title, message, type, link, request };
  if (Array.isArray(recipient)) {
    return Notification.insertMany(recipient.map((userId) => ({ ...notification, recipient: userId })));
  }
  return Notification.create({ ...notification, recipient });
};
