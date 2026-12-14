"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const ink_1 = require("ink");
const node_crypto_1 = require("node:crypto");
const axios_1 = __importDefault(require("axios"));
const ws_1 = __importDefault(require("ws"));
// ===== ID تولید شده =====
const XID = (0, node_crypto_1.randomUUID)().slice(0, 16);
// ===== API ها =====
const WS_URL = 'ws://127.0.0.1:5003';
const HTTP_BASE = 'http://127.0.0.1:6000';
// ===== Syntax Highlight =====
// کلمات کلیدی cyan، string ها سبز، اعداد نارنجی، بقیه سفید
const KEYWORDS = ['@download', '@users', '@cd', '@sh', '@send'];
const TOKEN_RE = /(@download|@users|@cd|@sh|@send)|("[^"]*"|'[^']*')|(\b\d+(?:\.\d+)?\b)/g;
function highlight(input) {
    const segments = [];
    let lastIndex = 0;
    let match;
    TOKEN_RE.lastIndex = 0;
    while ((match = TOKEN_RE.exec(input)) !== null) {
        if (match.index > lastIndex) {
            segments.push({ text: input.slice(lastIndex, match.index), color: 'white' });
        }
        if (match[1]) {
            segments.push({ text: match[1], color: 'cyan' });
        }
        else if (match[2]) {
            segments.push({ text: match[2], color: 'green' });
        }
        else if (match[3]) {
            segments.push({ text: match[3], color: 'orange' });
        }
        lastIndex = TOKEN_RE.lastIndex;
    }
    if (lastIndex < input.length) {
        segments.push({ text: input.slice(lastIndex), color: 'white' });
    }
    if (segments.length === 0) {
        segments.push({ text: input, color: 'white' });
    }
    return segments;
}
// ===== پارسر آرگومان‌ها =====
function parseArgs(rest) {
    const result = {};
    for (let i = 0; i < rest.length; i++) {
        const token = rest[i];
        if (token === '-t' || token === '--to-id') {
            result.to_id = rest[++i] ?? '';
        }
        else if (token === '-m' || token === '--method') {
            result.method = rest[++i] ?? '';
        }
        else if (token === '-u' || token === '--url') {
            result.url = rest[++i] ?? '';
        }
        else if (token === '--key') {
            const key = rest[++i] ?? '';
            const value = rest[++i] ?? '';
            if (key)
                result[key] = value;
        }
    }
    return result;
}
// ===== کامپوننت اصلی =====
const App = () => {
    const { exit } = (0, ink_1.useApp)();
    const [input, setInput] = (0, react_1.useState)('');
    const [logs, setLogs] = (0, react_1.useState)([]);
    const [wsStatus, setWsStatus] = (0, react_1.useState)('connecting');
    const logIdRef = (0, react_1.useRef)(0);
    const wsRef = (0, react_1.useRef)(null);
    const logBoxRef = (0, react_1.useRef)(null);
    // ===== افزودن لاگ =====
    const addLog = (0, react_1.useCallback)((source, message) => {
        const entry = {
            id: logIdRef.current++,
            time: new Date().toLocaleTimeString('en-GB'),
            source,
            message,
        };
        setLogs(prev => [...prev.slice(-200), entry]);
    }, []);
    // ===== اتصال WebSocket =====
    (0, react_1.useEffect)(() => {
        addLog('SYS', `Connecting to ${WS_URL} ...`);
        let ws;
        try {
            ws = new ws_1.default(WS_URL);
        }
        catch (err) {
            addLog('ERR', `WS init failed: ${String(err)}`);
            setWsStatus('disconnected');
            return;
        }
        wsRef.current = ws;
        ws.on('open', () => {
            setWsStatus('connected');
            addLog('SYS', `WebSocket connected. ID=${XID}`);
            const payload = JSON.stringify({
                method: 'adminConnect',
                id: XID,
                device_name: 'admin',
                role: 'admin',
            });
            ws.send(payload);
            addLog('WS', `→ ${payload}`);
        });
        ws.on('message', (data) => {
            addLog('WS', `← ${data.toString()}`);
        });
        ws.on('close', () => {
            setWsStatus('disconnected');
            addLog('SYS', 'WebSocket closed');
        });
        ws.on('error', (err) => {
            addLog('ERR', `WebSocket error: ${err.message}`);
            setWsStatus('disconnected');
        });
        return () => {
            ws.removeAllListeners();
            ws.close();
        };
    }, [addLog]);
    // ===== HTTP helper =====
    const postJson = (0, react_1.useCallback)(async (path, body, label) => {
        const url = `${HTTP_BASE}${path}`;
        addLog('HTTP', `→ POST ${url} ${JSON.stringify(body)}`);
        try {
            const response = await axios_1.default.post(url, body, { timeout: 10000 });
            addLog('HTTP', `← ${response.status} ${JSON.stringify(response.data)}`);
        }
        catch (err) {
            if (err?.response) {
                addLog('ERR', `HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`);
            }
            else {
                addLog('ERR', `HTTP error (${label}): ${err?.message ?? String(err)}`);
            }
        }
    }, [addLog]);
    // ===== اجرای دستور =====
    const runCommand = (0, react_1.useCallback)(async (raw) => {
        const trimmed = raw.trim();
        if (!trimmed)
            return;
        const parts = trimmed.split(/\s+/);
        const cmd = parts[0];
        const args = parts.slice(1);
        // @send
        if (cmd === '@send') {
            const parsed = parseArgs(args);
            if (!parsed.to_id || !parsed.method) {
                addLog('ERR', '@send requires -t <to_id> and -m <method>');
                return;
            }
            const { to_id, method, ...extra } = parsed;
            const body = { id: XID, to_id, method, ...extra };
            await postJson('/sendMessage', body, '@send');
            return;
        }
        // @users
        if (cmd === '@users') {
            await postJson('/getOnlineClients', { spkey: '64CHARKEY' }, '@users');
            return;
        }
        // @download
        if (cmd === '@download') {
            const parsed = parseArgs(args);
            if (!parsed.to_id || !parsed.url) {
                addLog('ERR', '@download requires -t <to_id> and -u <url>');
                return;
            }
            const { to_id, url, ...extra } = parsed;
            const body = { id: XID, to_id, method: 'forceDownload', ...extra };
            addLog('SYS', `URL: ${url}`);
            await postJson('/sendMessage', body, '@download');
            return;
        }
        // @cd
        if (cmd === '@cd') {
            const parsed = parseArgs(args);
            if (!parsed.to_id) {
                addLog('ERR', '@cd requires -t <to_id>');
                return;
            }
            const everything_front = args.filter(a => !['-t', '--to-id', parsed.to_id].includes(a)).join(' ');
            const body = {
                id: XID,
                to_id: parsed.to_id,
                method: 'cd',
                to_dir: everything_front,
            };
            await postJson('/sendMessage', body, '@cd');
            return;
        }
        // @sh
        if (cmd === '@sh') {
            const parsed = parseArgs(args);
            if (!parsed.to_id) {
                addLog('ERR', '@sh requires -t <to_id>');
                return;
            }
            const shhh = args.filter(a => !['-t', '--to-id', parsed.to_id].includes(a)).join(' ');
            const body = {
                id: XID,
                to_id: parsed.to_id,
                method: 'shell',
                cmd: shhh,
            };
            addLog('SYS', `cmd: ${shhh}`);
            try {
                const response = await axios_1.default.post(`${HTTP_BASE}/sendMessage`, body, { timeout: 10000 });
                addLog('HTTP', `← ${response.status} ${JSON.stringify(response.data)}`);
                const data = response.data;
                if (data?.status === true) {
                    addLog('SYS', `Output: ${data.output}`);
                }
                else {
                    addLog('ERR', `Message: ${data?.message ?? 'unknown'}`);
                }
            }
            catch (err) {
                if (err?.response) {
                    addLog('ERR', `HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`);
                }
                else {
                    addLog('ERR', `HTTP error (@sh): ${err?.message ?? String(err)}`);
                }
            }
            return;
        }
        addLog('ERR', `Unknown command: ${cmd}`);
    }, [addLog, postJson]);
    // ===== ورودی =====
    (0, ink_1.useInput)((ch, key) => {
        if (key.ctrl && ch === 'c') {
            exit();
            return;
        }
        if (key.return) {
            const current = input;
            setInput('');
            void runCommand(current);
            return;
        }
        if (key.backspace || key.delete) {
            setInput(prev => prev.slice(0, -1));
            return;
        }
        if (ch && !key.ctrl && !key.meta) {
            setInput(prev => prev + ch);
        }
    });
    // ===== رندر =====
    const statusColor = wsStatus === 'connected' ? 'green' : wsStatus === 'connecting' ? 'yellow' : 'red';
    const segments = highlight(input);
    return ((0, jsx_runtime_1.jsxs)(ink_1.Box, { flexDirection: "column", width: "100%", children: [(0, jsx_runtime_1.jsxs)(ink_1.Box, { flexDirection: "column", borderStyle: "round", borderColor: "gray", paddingX: 1, height: 20, overflow: "hidden", children: [(0, jsx_runtime_1.jsx)(ink_1.Text, { bold: true, color: "magenta", children: "\u25C6 LOG WINDOW" }), (0, jsx_runtime_1.jsx)(ink_1.Text, { dimColor: true, children: '─'.repeat(60) }), logs.length === 0 ? ((0, jsx_runtime_1.jsx)(ink_1.Text, { dimColor: true, children: "No logs yet..." })) : (logs.slice(-18).map(entry => ((0, jsx_runtime_1.jsxs)(ink_1.Box, { children: [(0, jsx_runtime_1.jsxs)(ink_1.Text, { color: "gray", children: ["[", entry.time, "] "] }), (0, jsx_runtime_1.jsx)(ink_1.Text, { color: entry.source === 'WS'
                                    ? 'cyan'
                                    : entry.source === 'HTTP'
                                        ? 'yellow'
                                        : entry.source === 'ERR'
                                            ? 'red'
                                            : 'green', bold: true, children: entry.source.padEnd(4) }), (0, jsx_runtime_1.jsxs)(ink_1.Text, { color: "white", children: [" ", entry.message] })] }, entry.id))))] }), (0, jsx_runtime_1.jsxs)(ink_1.Box, { paddingX: 1, children: [(0, jsx_runtime_1.jsxs)(ink_1.Text, { color: statusColor, children: ["\u25CF ", wsStatus.toUpperCase()] }), (0, jsx_runtime_1.jsx)(ink_1.Text, { color: "gray", children: "  \u2502  " }), (0, jsx_runtime_1.jsx)(ink_1.Text, { color: "gray", children: "ID: " }), (0, jsx_runtime_1.jsx)(ink_1.Text, { color: "cyan", children: XID }), (0, jsx_runtime_1.jsx)(ink_1.Text, { color: "gray", children: "  \u2502  " }), (0, jsx_runtime_1.jsx)(ink_1.Text, { color: "gray", children: "Ctrl+C to exit" })] }), (0, jsx_runtime_1.jsxs)(ink_1.Box, { borderStyle: "round", borderColor: "cyan", paddingX: 1, children: [(0, jsx_runtime_1.jsx)(ink_1.Text, { bold: true, color: "cyan", children: "\u276F " }), segments.map((seg, i) => ((0, jsx_runtime_1.jsx)(ink_1.Text, { color: seg.color, children: seg.text }, i))), (0, jsx_runtime_1.jsx)(ink_1.Text, { color: "gray", children: "\u258C" })] })] }));
};
(0, ink_1.render)((0, jsx_runtime_1.jsx)(App, {}));
//# sourceMappingURL=cli.js.map