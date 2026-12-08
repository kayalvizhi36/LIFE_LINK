const express = require("express");
const { listDonors } = require("../controllers/donorController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/", protect, listDonors);

module.exports = router;