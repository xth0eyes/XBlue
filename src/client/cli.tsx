import React, { useState, useEffect, useRef, useCallback } from 'react';
import { render, Box, Text, useInput, useApp } from 'ink';
import { randomUUID } from 'node:crypto';
import axios from 'axios';
import WebSocket from 'ws';

// ===== ID تولید شده =====
const XID = randomUUID().slice(0, 16);

// ===== API ها =====
const WS_URL = 'ws://127.0.0.1:5003';
const HTTP_BASE = 'http://127.0.0.1:6000';

// ===== انواع =====
type LogEntry = {
  id: number;
  time: string;
  source: 'WS' | 'HTTP' | 'SYS' | 'ERR';
  message: string;
};

// ===== Syntax Highlight =====
// کلمات کلیدی cyan، string ها سبز، اعداد نارنجی، بقیه سفید
const KEYWORDS = ['@download', '@users', '@cd', '@sh', '@send'];
const TOKEN_RE = /(@download|@users|@cd|@sh|@send)|("[^"]*"|'[^']*')|(\b\d+(?:\.\d+)?\b)/g;

type Segment = { text: string; color: string };

function highlight(input: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: input.slice(lastIndex, match.index), color: 'white' });
    }
    if (match[1]) {
      segments.push({ text: match[1], color: 'cyan' });
    } else if (match[2]) {
      segments.push({ text: match[2], color: 'green' });
    } else if (match[3]) {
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
function parseArgs(rest: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i]!;
    if (token === '-t' || token === '--to-id') {
      result.to_id = rest[++i] ?? '';
    } else if (token === '-m' || token === '--method') {
      result.method = rest[++i] ?? '';
    } else if (token === '-u' || token === '--url') {
      result.url = rest[++i] ?? '';
    } else if (token === '--key') {
      const key = rest[++i] ?? '';
      const value = rest[++i] ?? '';
      if (key) result[key] = value;
    }
  }
  return result;
}

// ===== کامپوننت اصلی =====
const App = () => {
  const { exit } = useApp();
  const [input, setInput] = useState('');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const logIdRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const logBoxRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ===== افزودن لاگ =====
  const addLog = useCallback((source: LogEntry['source'], message: string) => {
    const entry: LogEntry = {
      id: logIdRef.current++,
      time: new Date().toLocaleTimeString('en-GB'),
      source,
      message,
    };
    setLogs(prev => [...prev.slice(-200), entry]);
  }, []);

  // ===== اتصال WebSocket =====
  useEffect(() => {
    addLog('SYS', `Connecting to ${WS_URL} ...`);
    let ws: WebSocket;
    try {
      ws = new WebSocket(WS_URL);
    } catch (err) {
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

    ws.on('message', (data: WebSocket.RawData) => {
      addLog('WS', `← ${data.toString()}`);
    });

    ws.on('close', () => {
      setWsStatus('disconnected');
      addLog('SYS', 'WebSocket closed');
    });

    ws.on('error', (err: Error) => {
      addLog('ERR', `WebSocket error: ${err.message}`);
      setWsStatus('disconnected');
    });

    return () => {
      ws.removeAllListeners();
      ws.close();
    };
  }, [addLog]);

  // ===== HTTP helper =====
  const postJson = useCallback(
    async (path: string, body: unknown, label: string): Promise<void> => {
      const url = `${HTTP_BASE}${path}`;
      addLog('HTTP', `→ POST ${url} ${JSON.stringify(body)}`);
      try {
        const response = await axios.post(url, body, { timeout: 10000 });
        addLog('HTTP', `← ${response.status} ${JSON.stringify(response.data)}`);
      } catch (err: any) {
        if (err?.response) {
          addLog('ERR', `HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`);
        } else {
          addLog('ERR', `HTTP error (${label}): ${err?.message ?? String(err)}`);
        }
      }
    },
    [addLog],
  );

  // ===== اجرای دستور =====
  const runCommand = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;

      const parts = trimmed.split(/\s+/);
      const cmd = parts[0]!;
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
          const response = await axios.post(`${HTTP_BASE}/sendMessage`, body, { timeout: 10000 });
          addLog('HTTP', `← ${response.status} ${JSON.stringify(response.data)}`);
          const data = response.data;
          if (data?.status === true) {
            addLog('SYS', `Output: ${data.output}`);
          } else {
            addLog('ERR', `Message: ${data?.message ?? 'unknown'}`);
          }
        } catch (err: any) {
          if (err?.response) {
            addLog('ERR', `HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`);
          } else {
            addLog('ERR', `HTTP error (@sh): ${err?.message ?? String(err)}`);
          }
        }
        return;
      }

      addLog('ERR', `Unknown command: ${cmd}`);
    },
    [addLog, postJson],
  );

  // ===== ورودی =====
  useInput((ch, key) => {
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

  return (
    <Box flexDirection="column" width="100%">
      {/* ===== پنجره لاگ ===== */}
      <Box
        flexDirection="column"
        borderStyle="round"
        borderColor="gray"
        paddingX={1}
        height={20}
        overflow="hidden"
      >
        <Text bold color="magenta">◆ LOG WINDOW</Text>
        <Text dimColor>{'─'.repeat(60)}</Text>
        {logs.length === 0 ? (
          <Text dimColor>No logs yet...</Text>
        ) : (
          logs.slice(-18).map(entry => (
            <Box key={entry.id}>
              <Text color="gray">[{entry.time}] </Text>
              <Text
                color={
                  entry.source === 'WS'
                    ? 'cyan'
                    : entry.source === 'HTTP'
                    ? 'yellow'
                    : entry.source === 'ERR'
                    ? 'red'
                    : 'green'
                }
                bold
              >
                {entry.source.padEnd(4)}
              </Text>
              <Text color="white"> {entry.message}</Text>
            </Box>
          ))
        )}
      </Box>

      {/* ===== نوار وضعیت ===== */}
      <Box paddingX={1}>
        <Text color={statusColor}>● {wsStatus.toUpperCase()}</Text>
        <Text color="gray">  │  </Text>
        <Text color="gray">ID: </Text>
        <Text color="cyan">{XID}</Text>
        <Text color="gray">  │  </Text>
        <Text color="gray">Ctrl+C to exit</Text>
      </Box>

      {/* ===== Prompt ===== */}
      <Box
        borderStyle="round"
        borderColor="cyan"
        paddingX={1}
      >
        <Text bold color="cyan">❯ </Text>
        {segments.map((seg, i) => (
          <Text key={i} color={seg.color}>
            {seg.text}
          </Text>
        ))}
        <Text color="gray">▌</Text>
      </Box>
    </Box>
  );
};

render(<App />);