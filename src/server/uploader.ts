import { fastify as fast } from "fastify";
import FastifyMultipart from "@fastify/multipart";
import { s3 } from "./s3/index.js";
import { Caller } from "./caller";
import { join } from "path";
import { createWriteStream, createReadStream } from "fs";
import { pipeline } from "stream/promises";

export function UploaderApp(){
    const app = fast({ logger: false });

    app.register(FastifyMultipart, {
        limits: {
            fieldNameSize: 100,
            fieldSize: 1024 * 1024,
            fields: 10,
            fileSize: 10 * 1024 * 1024,
            files: 5,  
            headerPairs: 2000
        }
    });

    app.post("/upload", async (request, reply) => {
        const data = await request.file();
        if (!data){
            return reply.code(400).send({ status: false, message: "no file inputted" });
        }

        const id = (data.fields.id as any).value;

        if (!id){
            return reply.code(400).send({ status: false, message: "no id pointed" });
        }

        const to_id = (data.fields.to_id as any).value;

        if (!to_id){
            return reply.code(400).send({ status: false, message: "no to_id pointed" });
        }

        const user = Caller.get(to_id);

        if (!user){
            return reply.code(400).send({ status: false, message: "user is not online" });
        }

        try {
            await pipeline(data.file, createWriteStream(join(s3.main_path, data.filename)));
            (user.ws as any).ws.send(JSON.stringify({ method: "finishUpload", id }));
        } catch (e) {
            console.error(e);
            return reply.code(500).send({ status: false, message: "upload faild" });
        }

        return {
            filename: data.filename,
            mimetype: data.mimetype
        };
    });

    app.get("/download/:filename", async (request, reply) => {
        const { filename } = request.params as any;
        const filePath = join(s3.main_path, filename);

        reply.header('Content-Disposition', `attachment; filename="${filename}"`);
        reply.header('Content-Type', 'application/octet-stream');

        return reply.send(createReadStream(filePath));
    });

    app.listen({ port: 6001, host: "127.0.0.1" }, (err, addr) => {
        if (err) console.error(err.message);
        if (addr) console.log("[uploader]", addr);
    });
}
