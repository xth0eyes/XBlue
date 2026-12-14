"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UploaderApp = UploaderApp;
const fastify_1 = require("fastify");
const multipart_1 = __importDefault(require("@fastify/multipart"));
const index_js_1 = require("./s3/index.js");
const caller_1 = require("./caller");
const path_1 = require("path");
const fs_1 = require("fs");
const promises_1 = require("stream/promises");
function UploaderApp() {
    const app = (0, fastify_1.fastify)({ logger: false });
    app.register(multipart_1.default, {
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
        if (!data) {
            return reply.code(400).send({ status: false, message: "no file inputted" });
        }
        const id = data.fields.id.value;
        if (!id) {
            return reply.code(400).send({ status: false, message: "no id pointed" });
        }
        const to_id = data.fields.to_id.value;
        if (!to_id) {
            return reply.code(400).send({ status: false, message: "no to_id pointed" });
        }
        const user = caller_1.Caller.get(to_id);
        if (!user) {
            return reply.code(400).send({ status: false, message: "user is not online" });
        }
        try {
            await (0, promises_1.pipeline)(data.file, (0, fs_1.createWriteStream)((0, path_1.join)(index_js_1.s3.main_path, data.filename)));
            user.ws.ws.send(JSON.stringify({ method: "finishUpload", id }));
        }
        catch (e) {
            console.error(e);
            return reply.code(500).send({ status: false, message: "upload faild" });
        }
        return {
            filename: data.filename,
            mimetype: data.mimetype
        };
    });
    app.get("/download/:filename", async (request, reply) => {
        const { filename } = request.params;
        const filePath = (0, path_1.join)(index_js_1.s3.main_path, filename);
        reply.header('Content-Disposition', `attachment; filename="${filename}"`);
        reply.header('Content-Type', 'application/octet-stream');
        return reply.send((0, fs_1.createReadStream)(filePath));
    });
    app.listen({ port: 6001, host: "127.0.0.1" }, (err, addr) => {
        if (err)
            console.error(err.message);
        if (addr)
            console.log("[uploader]", addr);
    });
}
//# sourceMappingURL=uploader.js.map