import { fastify as fast } from "fastify";
import FastifyMultipart from "@fastify/multipart";
import { s3 } from "./s3";
import { join } from "path";
import { createWriteStream } from "fs";
import { pipeline } from "stream/promises";

export function UploaderApp(){
    const app = fast({ logger: false });

    app.register(FastifyMultipart, {
        attachFieldsToBody: true,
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

        await pipeline(data.file, createWriteStream(join(s3.main_path, data.filename)));

        return {
            filename: data.filename,
            mimetype: data.mimetype
        };
    });

    app.listen({ port: 6000, host: "127.0.0.1" }, (err, addr) => {
        if (err) console.error(err.message);
        if (addr) console.log(addr);
    });
}
