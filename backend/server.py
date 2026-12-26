"""Small local HTTP bridge from the browser UI to the compiled C++17 backend."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse
import json
import os
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build"
CANDIDATES = [
    BUILD / "graph_traversal_toolkit.exe",
    BUILD / "graph_traversal_toolkit",
    BUILD / "Release" / "graph_traversal_toolkit.exe",
    BUILD / "Debug" / "graph_traversal_toolkit.exe",
]

MAX_BODY_BYTES = 1_000_000
MAX_VERTICES = 500
MAX_EDGES = 10_000
PROCESS_TIMEOUT_SECONDS = 10

_probe_lock = threading.Lock()
_probe_cache = None  # tuple: (cache_key, ok, error_message)


class ApiError(Exception):
    """Structured API error carrying an HTTP status code."""

    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


def _configure_stdio() -> None:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def find_executable() -> Path:
    for candidate in CANDIDATES:
        if candidate.is_file():
            return candidate
    raise ApiError(
        503,
        "Chưa tìm thấy file thực thi C++ (build/graph_traversal_toolkit.exe). "
        "Hãy build project bằng CMake trước.",
    )


def validate_traversal_payload(result: object, expected_vertices: int) -> dict:
    if not isinstance(result, dict):
        raise ApiError(502, "Dữ liệu trả về từ C++ backend không đúng định dạng JSON object.")

    order = result.get("order")
    parent = result.get("parent")
    depth = result.get("depth")
    visited_count = result.get("visitedCount")

    if (
        not isinstance(order, list)
        or not isinstance(parent, list)
        or not isinstance(depth, list)
        or isinstance(visited_count, bool)
        or not isinstance(visited_count, int)
    ):
        raise ApiError(502, "Kết quả từ C++ backend thiếu trường dữ liệu hợp lệ (order/parent/depth/visitedCount).")

    if len(parent) != expected_vertices or len(depth) != expected_vertices:
        raise ApiError(502, "Kích thước mảng parent/depth từ C++ backend không khớp số lượng đỉnh.")

    if visited_count != len(order):
        raise ApiError(502, "Giá trị visitedCount từ C++ backend không khớp độ dài thứ tự duyệt.")

    return {
        "order": order,
        "parent": parent,
        "depth": depth,
        "visitedCount": visited_count,
    }


def run_cpp_backend(exe: Path, stdin_text: str, expected_vertices: int) -> dict:
    try:
        completed = subprocess.run(
            [str(exe), "--api"],
            input=stdin_text,
            text=True,
            encoding="utf-8",
            errors="replace",
            capture_output=True,
            cwd=ROOT,
            timeout=PROCESS_TIMEOUT_SECONDS,
            check=False,
        )
    except subprocess.TimeoutExpired:
        raise ApiError(504, f"C++ backend vượt quá thời gian xử lý ({PROCESS_TIMEOUT_SECONDS}s).")
    except OSError as exc:
        raise ApiError(503, f"Không thể khởi chạy C++ executable ({exe.name}): {exc}")

    if completed.returncode != 0:
        detail = (completed.stderr or "").strip()
        if completed.returncode == 2:
            raise ApiError(400, detail or "Dữ liệu đồ thị không hợp lệ theo kiểm tra từ C++ backend.")
        raise ApiError(500, detail or f"C++ backend dừng bất thường (mã thoát {completed.returncode}).")

    stdout = (completed.stdout or "").strip()
    if not stdout:
        raise ApiError(
            502,
            "C++ backend không trả về dữ liệu. Hãy đảm bảo đã build lại phiên bản hỗ trợ --api bằng CMake.",
        )

    try:
        raw_result = json.loads(stdout)
    except json.JSONDecodeError:
        raise ApiError(
            502,
            "C++ backend trả về output không phải JSON hợp lệ "
            "(có thể bản build cũ chưa hỗ trợ tham số --api). Hãy build lại bằng CMake.",
        )

    return validate_traversal_payload(raw_result, expected_vertices)


def verify_executable(exe: Path) -> None:
    """Verify the compiled C++ binary genuinely supports --api and emits valid JSON."""
    global _probe_cache
    try:
        stat = exe.stat()
    except OSError as exc:
        raise ApiError(503, f"Không thể truy cập file thực thi C++ ({exe.name}): {exc}")

    cache_key = (str(exe.resolve()), stat.st_mtime_ns, stat.st_size)
    with _probe_lock:
        if _probe_cache is not None and _probe_cache[0] == cache_key:
            _, ok, message = _probe_cache
            if not ok:
                raise ApiError(503, message)
            return

    ok = False
    message = ""
    try:
        probe = run_cpp_backend(exe, "BFS 1 0 0 0\n", 1)
        if probe["order"] == [0] and probe["parent"] == [-1] and probe["depth"] == [0] and probe["visitedCount"] == 1:
            ok = True
        else:
            message = "C++ backend phản hồi kiểm tra --api không đúng kết quả mong đợi. Hãy build lại bằng CMake."
    except ApiError as exc:
        message = exc.message

    with _probe_lock:
        _probe_cache = (cache_key, ok, message)

    if not ok:
        raise ApiError(503, message)


def parse_strict_int(value: object, label: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int):
        raise ApiError(400, f"{label} phải là số nguyên hợp lệ.")
    return value


def parse_traverse_request(raw_body: bytes) -> tuple[str, int, int, bool, list[tuple[int, int]]]:
    try:
        text = raw_body.decode("utf-8")
    except UnicodeDecodeError:
        raise ApiError(400, "Dữ liệu gửi lên phải sử dụng mã hóa UTF-8.")

    if not text.strip():
        raise ApiError(400, "Request body trống.")

    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        raise ApiError(400, "Request body không phải định dạng JSON hợp lệ.")

    if not isinstance(data, dict):
        raise ApiError(400, "Request body phải là một JSON object.")

    raw_algo = data.get("algorithm", "")
    if not isinstance(raw_algo, str):
        raise ApiError(400, "Thuật toán phải là chuỗi 'DFS' hoặc 'BFS'.")
    algorithm = raw_algo.strip().upper()
    if algorithm not in ("DFS", "BFS"):
        raise ApiError(400, "Thuật toán phải là DFS hoặc BFS.")

    vertices = parse_strict_int(data.get("vertices"), "Số lượng đỉnh")
    start = parse_strict_int(data.get("start"), "Đỉnh bắt đầu")
    directed = data.get("directed", False)
    if not isinstance(directed, bool):
        raise ApiError(400, "Trường 'directed' phải là true hoặc false.")

    if not 1 <= vertices <= MAX_VERTICES:
        raise ApiError(400, f"Số lượng đỉnh phải nằm trong khoảng 1–{MAX_VERTICES}.")
    if not 0 <= start < vertices:
        raise ApiError(400, f"Đỉnh bắt đầu ({start}) nằm ngoài phạm vi 0–{vertices - 1}.")

    edges = data.get("edges", [])
    if not isinstance(edges, list):
        raise ApiError(400, "Danh sách cạnh phải là một mảng.")
    if len(edges) > MAX_EDGES:
        raise ApiError(400, f"Danh sách cạnh vượt quá giới hạn tối đa ({MAX_EDGES} cạnh).")

    normalized: list[tuple[int, int]] = []
    seen: set[tuple[int, int]] = set()
    for idx, edge in enumerate(edges, start=1):
        if not isinstance(edge, list) or len(edge) != 2:
            raise ApiError(400, f"Cạnh thứ {idx} phải gồm đúng 2 đỉnh [u, v].")
        u = parse_strict_int(edge[0], f"Đỉnh u của cạnh thứ {idx}")
        v = parse_strict_int(edge[1], f"Đỉnh v của cạnh thứ {idx}")
        if not (0 <= u < vertices and 0 <= v < vertices):
            raise ApiError(400, f"Cạnh ({u}, {v}) nằm ngoài phạm vi đỉnh 0–{vertices - 1}.")
        key = (u, v) if directed else (min(u, v), max(u, v))
        if key in seen:
            raise ApiError(400, f"Cạnh ({u}, {v}) bị trùng lặp.")
        seen.add(key)
        normalized.append((u, v))

    return algorithm, vertices, start, directed, normalized


class Handler(BaseHTTPRequestHandler):
    def _send_cors_headers(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self._send_cors_headers()
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_cors_headers()
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/":
            self.send_json(
                200,
                {
                    "service": "Graph Traversal Toolkit API Bridge",
                    "endpoints": {"health": "GET /health", "traverse": "POST /api/traverse"},
                },
            )
            return

        if path == "/health":
            try:
                exe = find_executable()
                verify_executable(exe)
                self.send_json(
                    200,
                    {
                        "ok": True,
                        "backend": "C++17",
                        "executable": exe.name,
                        "apiVerified": True,
                    },
                )
            except ApiError as exc:
                self.send_json(exc.status, {"ok": False, "error": exc.message})
            return

        self.send_json(404, {"ok": False, "error": "Không tìm thấy endpoint."})

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path != "/api/traverse":
            self.send_json(404, {"ok": False, "error": "Không tìm thấy endpoint."})
            return

        try:
            length_header = self.headers.get("Content-Length", "")
            try:
                length = int(length_header)
            except ValueError:
                raise ApiError(400, "Header Content-Length không hợp lệ.")
            if length <= 0 or length > MAX_BODY_BYTES:
                raise ApiError(400, "Kích thước request body không hợp lệ.")

            raw_body = self.rfile.read(length)
            algorithm, vertices, start, directed, normalized = parse_traverse_request(raw_body)

            exe = find_executable()
            verify_executable(exe)

            lines = [f"{algorithm} {vertices} {start} {1 if directed else 0} {len(normalized)}"]
            lines.extend(f"{u} {v}" for u, v in normalized)
            result = run_cpp_backend(exe, "\n".join(lines) + "\n", vertices)

            self.send_json(
                200,
                {
                    "ok": True,
                    "backend": "C++17",
                    "algorithm": algorithm,
                    "directed": directed,
                    "start": start,
                    "vertices": vertices,
                    "edgeCount": len(normalized),
                    **result,
                },
            )
        except ApiError as exc:
            self.send_json(exc.status, {"ok": False, "error": exc.message})
        except Exception as exc:
            print(f"[API][ERROR] Unexpected error: {exc}", file=sys.stderr)
            self.send_json(500, {"ok": False, "error": "Lỗi nội bộ tại API bridge."})

    def log_message(self, fmt: str, *args) -> None:
        print("[API] " + (fmt % args))


def main() -> None:
    _configure_stdio()
    host = os.environ.get("GTT_HOST", "127.0.0.1")
    port = int(os.environ.get("GTT_PORT", "8000"))

    print(f"Graph Traversal Toolkit API: http://{host}:{port}")
    try:
        exe = find_executable()
        verify_executable(exe)
        print(f"[OK] Đã xác minh C++ backend (--api): {exe}")
    except ApiError as exc:
        print(f"[WARN] C++ backend chưa sẵn sàng: {exc}")
    print("Nhấn Ctrl+C để dừng server.")

    server = ThreadingHTTPServer((host, port), Handler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nĐã dừng server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
