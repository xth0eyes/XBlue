"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.s3 = exports.S3Class = void 0;
const path_1 = require("path");
const fs_1 = require("fs");
class S3Class {
    main_path = (0, path_1.join)(__dirname, ".s3");
    constructor() {
        if (!(0, fs_1.existsSync)(this.main_path)) {
            (0, fs_1.mkdirSync)(this.main_path, { recursive: true });
        }
    }
    get files() {
        return (0, fs_1.readdirSync)(this.main_path);
    }
}
exports.S3Class = S3Class;
exports.s3 = new S3Class();
//# sourceMappingURL=s3.js.map