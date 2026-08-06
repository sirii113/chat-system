const { io } = require("socket.io-client");

const socket = io("http://localhost:3000", {
  auth: {
    token: "USER1_JWT_TOKEN"
  }
});

socket.on("connect", () => {

  console.log("User 1 Connected:", socket.id);

  socket.emit("join-chat", 1);

});


socket.on("new-message", (message) => {

  console.log(
    "User 1 Received:",
    message
  );

});


socket.on("connect_error", (err) => {
  console.log("Error:", err.message);
});