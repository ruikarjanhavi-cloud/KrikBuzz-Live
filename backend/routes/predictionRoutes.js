const express = require("express");

const router = express.Router();

const {
    createPrediction
} = require("../controllers/predictionController");

const {
    protect
} = require("../middleware/authMiddleware");

// Submit Prediction
router.post("/:id/predictions", protect, createPrediction);

module.exports = router;