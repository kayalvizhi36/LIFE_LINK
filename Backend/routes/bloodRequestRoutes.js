const express = require("express");
const { listRequests, createRequest, respondToRequest, cancelRequest } = require("../controllers/bloodRequestController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect);
router.get("/", listRequests);
router.post("/", createRequest);
router.post("/:id/respond", respondToRequest);
router.patch("/:id/close", cancelRequest);

module.exports = router;