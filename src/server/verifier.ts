import Joi from "joi";
import { SPC_KEY } from "./storage";

export class VerifierClass {
    public ConnectSchema = Joi.object({
        id: Joi.string().max(32),
        device_name: Joi.string().max(50).trim(),
        role: Joi.string().trim().valid("rat", "admin")
    }).unknown(true);

    public SendMessageApiSchema = Joi.object({
        id: Joi.string().max(32),
        to_id: Joi.string().max(16),
        method: Joi.string()
    }).unknown(true);

    public GetOnlineClientsApiSchema = Joi.object({
        spkey: Joi.string().equal(SPC_KEY)
    });
}

export const Verifier = new VerifierClass();
