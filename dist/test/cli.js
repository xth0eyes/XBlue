"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const key = "64CHARKEY";
const client_id = "0xc3a7";
const role = "rat";
const crypto_1 = require("crypto");
const ws_1 = require("ws");
const wsc = new ws_1.WebSocket("ws://127.0.0.1:5003");
wsc.on("open", () => {
    wsc.send(JSON.stringify({ method: "connect", id: (0, crypto_1.randomUUID)().slice(16), device_name: "cli-01", role }));
});
wsc.on("message", (data) => {
    console.log("data received:", JSON.parse(data.toString()));
});
//# sourceMappingURL=cli.js.map