const express = require("express");
const { listDonations, createDonation, updateDonation } = require("../controllers/donationController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);
router.get("/", listDonations);
router.post("/", createDonation);
router.patch("/:id", updateDonation);

module.exports = router;