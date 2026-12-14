"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebsocketApp = WebsocketApp;
const ws_1 = require("ws");
const verifier_1 = require("./verifier");
const caller_1 = require("./caller");
function WebsocketApp() {
    const wss = new ws_1.WebSocketServer({ port: 5003, host: "127.0.0.1" });
    wss.on("connection", async (ws) => {
        ws.on("close", async () => {
            if (caller_1.Caller.has(ws.__cid)) {
                caller_1.Caller.delete(ws.__cid);
            }
        });
        ws.on("error", (err) => {
            console.error("[websocket] error", err.message);
            if (caller_1.Caller.has(ws.__cid)) {
                caller_1.Caller.delete(ws.__cid);
            }
        });
        ws.on("unexpected-response", () => {
            if (caller_1.Caller.has(ws.__cid)) {
                caller_1.Caller.delete(ws.__cid);
            }
        });
        ws.on("message", async (msg) => {
            const message = parsable(msg.toString());
            if (message === null) {
                return;
            }
            else {
                console.log(message);
                if (!Object.keys(message).includes("method")) {
                    return;
                }
                else {
                    switch (message.method) {
                        case "connect":
                            const condt = verifier_1.Verifier.ConnectSchema.validate(message);
                            // console.log(condt);
                            if (condt.error) {
                                return;
                            }
                            else {
                                Object.defineProperty(ws, "__cid", {
                                    value: condt.value.id,
                                    configurable: true,
                                    writable: true,
                                    enumerable: true
                                });
                                if (caller_1.Caller.has(condt.value.id)) {
                                    ws.close();
                                    return;
                                }
                                caller_1.Caller.add({
                                    id: condt.value.id,
                                    device_name: condt.value.device_name,
                                    role: "rat",
                                    since: Date.now(),
                                    ws
                                });
                                // console.log(Caller);
                            }
                            break;
                        case "adminConnect":
                            const adcondt = verifier_1.Verifier.ConnectSchema.validate(message);
                            // console.log(adcondt);
                            if (adcondt.error) {
                                return;
                            }
                            else {
                                Object.defineProperty(ws, "__cid", {
                                    value: adcondt.value.id,
                                    configurable: true,
                                    writable: true,
                                    enumerable: true
                                });
                                if (caller_1.Caller.has(adcondt.value.id)) {
                                    ws.close();
                                    return;
                                }
                                caller_1.Caller.add({
                                    id: adcondt.value.id,
                                    device_name: adcondt.value.device_name,
                                    role: "admin",
                                    since: Date.now(),
                                    ws
                                });
                                // console.log(Caller);
                            }
                            break;
                    }
                }
            }
        });
    });
}
function parsable(data) {
    try {
        return JSON.parse(data);
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=websocket.js.map