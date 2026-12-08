import { WebsocketApp } from "./websocket";
import { ApiApp } from "./api";
import { UploaderApp } from "./uploader";

function run(){
    WebsocketApp();
    ApiApp();
    UploaderApp();
}

run();
