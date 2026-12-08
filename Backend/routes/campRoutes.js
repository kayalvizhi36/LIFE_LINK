const express = require("express");
const { listCamps, createCamp, joinCamp, cancelCamp } = require("../controllers/campController");
const { protect } = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

const router = express.Router();
router.use(protect);
router.get("/", listCamps);
router.post("/", adminOnly, createCamp);
router.post("/:id/join", joinCamp);
router.patch("/:id/cancel", adminOnly, cancelCamp);

module.exports = router;