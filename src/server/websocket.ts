import { WebSocketServer } from "ws";
import { Verifier } from "./verifier";
import { Caller } from "./caller";

export function WebsocketApp(){
    const wss = new WebSocketServer({ port: 5003, host: "127.0.0.1" });

    wss.on("connection", async (ws) => {
        ws.on("close", async () => {
            if (Caller.has((ws as any).__cid)){
                Caller.delete((ws as any).__cid);
            }
        });

        ws.on("error", (err) => {
            console.error("[websocket] error", err.message);
            if (Caller.has((ws as any).__cid)){
                Caller.delete((ws as any).__cid);
            }
        });

        ws.on("unexpected-response", () => {
            if (Caller.has((ws as any).__cid)){
                Caller.delete((ws as any).__cid);
            }
        });

        ws.on("message", async (msg) => {
            const message = parsable(msg.toString());
            if (message === null){
                return;
            } else {
                // console.log(message);
                if (!Object.keys(message).includes("method")){
                    return;
                } else {
                    switch (message.method){
                        case "connect":
                            const condt = Verifier.ConnectSchema.validate(message);
                            // console.log(condt);
                            if (condt.error){
                                return;
                            } else {
                                Object.defineProperty(ws, "__cid", {
                                    value: condt.value.id,
                                    configurable: true,
                                    writable: true,
                                    enumerable: true
                                });

                                if (Caller.has(condt.value.id)){
                                    ws.close();
                                    return;
                                }

                                Caller.add(
                                    {
                                        id: condt.value.id,
                                        device_name: condt.value.device_name,
                                        role: "rat",
                                        since: Date.now(),
                                        ws
                                    }
                                );

                                // console.log(Caller);
                            }
                            break;
                        case "adminConnect":
                            const adcondt = Verifier.ConnectSchema.validate(message);
                            // console.log(adcondt);
                            if (adcondt.error){
                                return;
                            } else {
                                Object.defineProperty(ws, "__cid", {
                                    value: adcondt.value.id,
                                    configurable: true,
                                    writable: true,
                                    enumerable: true
                                });

                                if (Caller.has(adcondt.value.id)){
                                    ws.close();
                                    return;
                                }

                                Caller.add(
                                    {
                                        id: adcondt.value.id,
                                        device_name: adcondt.value.device_name,
                                        role: "admin",
                                        since: Date.now(),
                                        ws
                                    }
                                );

                                // console.log(Caller);
                            }
                            break;
                    }
                }
            }
        });
    });
}


function parsable(data: any): Record<string, any> | null {
    try {
        return JSON.parse(data);
    } catch {
        return null;
    }
}
