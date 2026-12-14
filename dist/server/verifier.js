"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Verifier = exports.VerifierClass = void 0;
const joi_1 = __importDefault(require("joi"));
const storage_1 = require("./storage");
class VerifierClass {
    ConnectSchema = joi_1.default.object({
        id: joi_1.default.string().max(32),
        device_name: joi_1.default.string().max(50).trim(),
        role: joi_1.default.string().trim().valid("rat", "admin")
    }).unknown(true);
    SendMessageApiSchema = joi_1.default.object({
        id: joi_1.default.string().max(32),
        to_id: joi_1.default.string().max(32),
        method: joi_1.default.string()
    }).unknown(true);
    GetOnlineClientsApiSchema = joi_1.default.object({
        spkey: joi_1.default.string().equal(storage_1.SPC_KEY)
    });
}
exports.VerifierClass = VerifierClass;
exports.Verifier = new VerifierClass();
//# sourceMappingURL=verifier.js.map