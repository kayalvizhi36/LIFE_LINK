const Notification = require("../models/Notification");

module.exports = function createNotification(recipient, title, message, type, link = "") {
  return Notification.create({ recipient, title, message, type, link });
};
