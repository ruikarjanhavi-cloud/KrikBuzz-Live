const express = require("express");

const router = express.Router();

const {
    askQuestion
} = require("../controllers/askController");

// AI Ask API
router.post("/:id/ask", askQuestion);

module.exports = router;