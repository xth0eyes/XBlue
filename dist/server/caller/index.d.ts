export declare class CallerClass {
    private caller;
    add(client: Record<string, any>): void;
    delete(client_id: string): void;
    has(client_id: string): boolean;
    get(client_id: string): Record<string, any> | undefined;
    getOnlineClients(): Record<string, any>[];
}
export declare const Caller: CallerClass;
//# sourceMappingURL=index.d.ts.map