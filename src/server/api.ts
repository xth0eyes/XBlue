import { fastify as fast } from "fastify";
import { WebSocketServer } from "ws";
import { Verifier } from "./verifier";
import { Caller } from "./caller";

const app = fast({ logger: false });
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

app.post("/sendMessage", async (request, reply) => {
    const data = Verifier.SendMessageApiSchema.validate(request.body);
    if (data.error){
        console.error("[api]", data.error);
        return reply.send({ status: false, message: "invalid data" });
    }

    if (!Caller.has(data.value.id)){
        return reply.send({ status: false, message: "sender is not online" });
    }

    if (!Caller.has(data.value.to_id)){
        return reply.send({ status: false, message: "receiver is not online" });
    }

    try {
        Caller.get(data.value.to_id)!.ws.send(JSON.stringify({ ...data.value }));
    } catch {}

    return reply.send({ status: true });
});

app.post("/getOnlineClients", async (request, reply) => {
    const data = Verifier.GetOnlineClientsApiSchema.validate(request.body);
    if (data.error){
        return reply.send({ status: false, message: "invalid data" });
    }

    const refresh_clients = Caller.getOnlineClients();

    return reply.send({
        status: true,
        total: refresh_clients.length,
        clients: refresh_clients
    });
});

app.listen({ port: 6000, host: "127.0.0.1" }, (err, addr) => {
    if (err) console.error(err.message);
    if (addr) console.log(addr);
});

function parsable(data: any): Record<string, any> | null {
    try {
        return JSON.parse(data);
    } catch {
        return null;
    }
}
