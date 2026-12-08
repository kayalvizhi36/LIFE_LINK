const express = require("express");
const { getStats, listUsers, setUserActive, createAdmin } = require("../controllers/adminController");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

const router = express.Router();
router.post("/setup", createAdmin);
router.use(protect, adminOnly);
router.get("/stats", getStats);
router.get("/users", listUsers);
router.patch("/users/:id/status", setUserActive);

module.exports = router;