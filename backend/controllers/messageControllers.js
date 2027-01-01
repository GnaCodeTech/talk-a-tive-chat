const asyncHandler = require("express-async-handler");
const Message = require("../model/messagemodel");
const User = require("../model/usermodel");
const Chat = require("../model/chatmodel");

const sendMessage = asyncHandler(async (req, res) => {
  const { content, chatId } = req.body;

  if (!content || !chatId) {
    console.log("Invalid data passed into request");
    return res.sendStatus(400);
  }

  var newMessage = {
    sender: req.user._id,
    content: content,
    chat: chatId,
  };

  try {
    var message = await Message.create(newMessage);

    message = await message.populate("sender", "name pic");
    message = await message.populate("chat");
    message = await User.populate(message, {
      path: "chat.users",
      select: "name pic email",
    });

    await Chat.findByIdAndUpdate(req.body.chatId, {
      latestMessage: message,
    });

    // Queue notification in MongoDB for all recipients in this chat
    const recipients = message.chat.users.filter(
      (u) => u._id.toString() !== req.user._id.toString()
    );
    await User.updateMany(
      { _id: { $in: recipients.map((u) => u._id) } },
      { $push: { notifications: message._id } }
    );

    res.json(message);
  } catch (error) {
    res.status(400);
    throw new Error(error.message);
  }
});

const allMessages = asyncHandler(async (req, res) => {
  try {
    const messages = await Message.find({ chat: req.params.chatId })
      .populate("sender", "name pic email")
      .populate("chat");

    res.json(messages);
  } catch (error) {
    res.status(400);
    throw new Error(error.message);
  }
});

const fetchNotifications = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: "notifications",
    populate: [
      { path: "sender", select: "name pic email" },
      {
        path: "chat",
        populate: { path: "users", select: "name pic email" },
      },
    ],
  });

  res.json(user.notifications || []);
});

const clearNotifications = asyncHandler(async (req, res) => {
  const { chatId } = req.body;
  const user = await User.findById(req.user._id).populate("notifications");

  const remainingIds = user.notifications
    .filter((msg) => msg && msg.chat.toString() !== chatId)
    .map((msg) => msg._id);

  await User.findByIdAndUpdate(req.user._id, {
    notifications: remainingIds,
  });

  res.json({ success: true });
});

module.exports = {
  sendMessage,
  allMessages,
  fetchNotifications,
  clearNotifications,
};
