function adminOnly(req, res, next) {
  if (req.user && req.user.role === "admin") return next();
  return res.status(403).json({ message: "Administrator access is required." });
}

module.exports = { adminOnly };