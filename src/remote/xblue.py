import json
import socket
import subprocess
import threading
import time
import requests
import websocket
import os
from rich import print

XID = "mostafacomputer"
SERVER_URL = "http://127.0.0.1:6000"
WS_URL = "ws://127.0.0.1:5003"

def get_hostname():
    return socket.gethostname()

def exec_cmd(cmd):
    try:
        result = subprocess.run(
            cmd, shell=True, capture_output=True, text=True, timeout=30
        )
        return result.stdout + result.stderr, True
    except Exception as e:
        return str(e), False

def download_file(url, filepath):
    try:
        headers = {
            "Accept-Encoding": "identity",
            "User-Agent": "Mozilla/5.0",
        }
        r = requests.get(url, stream=True, timeout=60, headers=headers, allow_redirects=True)

        if r.status_code != 200:
            return False, f"HTTP {r.status_code}"

        expected_len = r.headers.get("Content-Length")
        expected_len = int(expected_len) if expected_len and expected_len.isdigit() else None
        
        written = 0
        with open(filepath, "wb") as f:
            for chunk in r.iter_content(chunk_size=64 * 1024):
                if chunk:
                    f.write(chunk)
                    written += len(chunk)

        if expected_len is not None and written != expected_len:
            return False, f"incomplete: {written}/{expected_len} bytes"
        
        return True, f"ok ({written} bytes)"
    
    except requests.exceptions.RequestException as e:
        return False, f"request error: {e}"
    except OSError as e:
        return False, f"file error: {e}"

def send_message(payload):
    payload["id"] = XID
    try:
        requests.post(
            f"{SERVER_URL}/sendMessage",
            data=json.dumps(payload),
            headers={"Content-Type": "application/json"},
            timeout=5
        )
        return 0
    except Exception as e:
        print(f"send error: {e}")
        return 1

def on_open(ws):
    print("connected")
    ws.send(json.dumps({"device_name": get_hostname(), "method": "connect", "id": XID}))

def on_message(ws, raw):
    try:
        msg = json.loads(raw)
        print("received", msg)
    except json.JSONDecodeError:
        return

    method = msg.get("method", "")
    to_id = msg.get("id", "")

    if method == "shell":
        cmd = msg.get("cmd", "")
        output, ok = exec_cmd(cmd)
        send_message({
            "to_id": to_id,
            "method": "shell",
            "status": ok,
            "output": output,
            "cmd": cmd,
        })

    elif method == "forceDownload":
        url = msg.get("url", "")
        filepath = msg.get("filepath", "x.txt")
        if not url:
            return
        try:
            download_file(url, filepath)
            send_message({
                "to_id": to_id,
                "method": "forceDownload",
                "status": True,
                "filepath": filepath,
            })
        except Exception as e:
            send_message({
                "to_id": to_id,
                "method": "forceDownload",
                "status": False,
                "message": str(e),
            })

    elif method == "forceUpload":
        to = msg.get("to_id", "")
        filename = msg.get("filename", "x.txt")
        filepath = msg.get("filepath", "C:\\")
        mimetype = msg.get("mimetype", "application/octet-stream")
        try:
            with open(filepath, "rb") as f:
                files = {"file": (filename, f, mimetype)}
                data = {"id": XID, "to_id": to}
                r = requests.post(f"{SERVER_URL}/upload", data=data, files=files, timeout=30)
            send_message({
                "method": "forceUpload",
                "to_id": to,
                "status": r.status_code == 200,
                "filename": filename,
                "filepath": filepath,
                "mimetype": mimetype,
            })
        except Exception as e:
            send_message({
                "method": "forceUpload",
                "to_id": to,
                "status": False,
                "message": str(e),
            })
    elif method == "cd":
        to_dir = msg.get("to_dir", "")
        os.chdir(to_dir)
        send_message({
            "to_id": to_id,
            "method": "cd",
            "status": True,
            "to_dir": to_dir
        })

def on_error(ws, err):
    print(f"error: {err}")

def on_close(ws, code, reason):
    print("closed")

def run_ws():
    while True:
        try:
            ws = websocket.WebSocketApp(
                WS_URL,
                on_open=on_open,
                on_message=on_message,
                on_error=on_error,
                on_close=on_close,
            )
            ws.run_forever()
        except Exception as e:
            print(f"ws loop: {e}")
        time.sleep(2)

if __name__ == "__main__":
    t = threading.Thread(target=run_ws, daemon=True)
    t.start()

    try:
        while True:
            time.sleep(2)
    except KeyboardInterrupt:
        print("exit")
