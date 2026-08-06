const { io } = require("socket.io-client");

const socket = io("http://localhost:3000", {
  auth: {
    token: "PASTE_JWT_TOKEN_HERE"
  }
});
socket.on("connect", () => {
  console.log("Connected:", socket.id);

  // Join chat room
  socket.emit("join-chat", 1);

  // Send message after joining
  setTimeout(() => {
    socket.emit("send-message", {
      chatId: 1,
      userId: 1,
      content: "Hello from Socket.IO",
    });
  }, 1000);
});

socket.on("new-message", (data) => {
  console.log("Received:", data);
});

socket.on("disconnect", () => {
  console.log("Disconnected");
});