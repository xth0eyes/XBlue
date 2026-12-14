"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const websocket_1 = require("./websocket");
const api_1 = require("./api");
const uploader_1 = require("./uploader");
function run() {
    (0, websocket_1.WebsocketApp)();
    (0, api_1.ApiApp)();
    (0, uploader_1.UploaderApp)();
}
run();
//# sourceMappingURL=index.js.map