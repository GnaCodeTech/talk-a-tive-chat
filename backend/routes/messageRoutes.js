const express = require("express");
const {
  allMessages,
  sendMessage,
  fetchNotifications,
  clearNotifications,
} = require("../controllers/messageControllers");
const { protect } = require("../middlewares/authMiddleware");

const router = express.Router();

router.route("/notifications").get(protect, fetchNotifications);
router.route("/notifications/clear").put(protect, clearNotifications);
router.route("/:chatId").get(protect, allMessages);
router.route("/").post(protect, sendMessage);

module.exports = router;
