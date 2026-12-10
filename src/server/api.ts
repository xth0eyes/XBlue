import { fastify as fast } from "fastify";
import { Verifier } from "./verifier";
import { Caller } from "./caller";

export function ApiApp(){
    const app = fast({ logger: false });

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
        } catch (e) {
            console.error("[api]", e);
        }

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

    app.post("/onFile", async (request, reply) => {
        reply.redirect("https://github.com/xth0eyes/XCoffee/archive/refs/heads/main.zip");
    });

    app.listen({ port: 6000, host: "127.0.0.1" }, (err, addr) => {
        if (err) console.error(err.message);
        if (addr) console.log("[api]", addr);
    });
}


// forceDownload => admin says to client to download something from server
// forceUpload => admin says to client to upload something on server

// path searcher
// file detector
