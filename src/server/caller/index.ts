import { cloneDeep } from "lodash";

export class CallerClass {
    private caller = new Map<string, Record<string, any>>();

    add(client: Record<string, any>): void {
        if (!this.has(client.id)) this.caller.set(client.id, client);
    }

    delete(client_id: string): void {
        this.caller.delete(client_id);
    }

    has(client_id: string): boolean {
        return this.caller.has(client_id);
    }

    get(client_id: string): Record<string, any> | undefined {
        return this.caller.get(client_id);
    }

    getOnlineClients(): Record<string, any>[] {
        const values = Array.from(this.caller.values());
        return cloneDeep(values).filter(
            (cli) => {
                return cli.role === "rat"
            }).map((cli) => {
            delete (cli as any).ws;
            delete (cli as any).role;
            return cli;
        });
    }
}

export const Caller = new CallerClass();
