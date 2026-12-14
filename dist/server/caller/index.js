"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Caller = exports.CallerClass = void 0;
const lodash_1 = require("lodash");
class CallerClass {
    caller = new Map();
    add(client) {
        if (!this.has(client.id))
            this.caller.set(client.id, client);
    }
    delete(client_id) {
        this.caller.delete(client_id);
    }
    has(client_id) {
        return this.caller.has(client_id);
    }
    get(client_id) {
        return this.caller.get(client_id);
    }
    getOnlineClients() {
        const values = Array.from(this.caller.values());
        return (0, lodash_1.cloneDeep)(values).filter((cli) => {
            return cli.role === "rat";
        }).map((cli) => {
            delete cli.ws;
            delete cli.role;
            return cli;
        });
    }
}
exports.CallerClass = CallerClass;
exports.Caller = new CallerClass();
//# sourceMappingURL=index.js.map