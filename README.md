# Graph Traversal Toolkit — C++17 Backend & Web Visualizer

Ứng dụng trực quan hóa thuật toán **Depth-First Search (DFS)** và **Breadth-First Search (BFS)** với toàn bộ phần thực thi thuật toán chạy bằng **C++17** thông qua cầu nối HTTP **Python 3**.

## Luồng xử lý

`Browser (frontend/js/app.js)` → `POST http://127.0.0.1:8000/api/traverse` → `backend/server.py` → `build/graph_traversal_toolkit.exe --api` → `gtt::DepthFirstSearch` / `gtt::BreadthFirstSearch` → JSON → Giao diện.

- Python chỉ làm HTTP bridge và xác thực dữ liệu đầu vào.
- Không có thuật toán DFS/BFS giả lập bằng JavaScript ở Frontend.
- Endpoint `GET /health` kiểm tra thực tế binary C++ bằng lệnh `--api` trước khi báo **Backend Online**.

## Cách chạy trên Windows PowerShell

Mở PowerShell tại thư mục gốc `C:\DSA\Graph-Traversal-Toolkit`:

### 1. Build và chạy Unit Tests (CMake + Ninja)

```powershell
if (Test-Path build) { Remove-Item -Recurse -Force build }
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Debug
cmake --build build
ctest --test-dir build --output-on-failure
```

### 2. Chạy Python API Bridge (Terminal 1)

```powershell
python backend/server.py
```

*(Nếu máy chưa thêm Python vào PATH hoặc trỏ vào Microsoft Store alias, dùng đường dẫn đầy đủ:)*

```powershell
& "C:\Users\luuba\AppData\Local\Programs\Python\Python311\python.exe" backend/server.py
```

Kiểm tra trạng thái API: `http://127.0.0.1:8000/health`

### 3. Mở Frontend (Terminal 2)

```powershell
python -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

Sau đó mở trình duyệt tại `http://127.0.0.1:5500` (hoặc dùng **Open with Live Server** trên `frontend/index.html` trong VS Code).

## Tính năng chính

- DFS và BFS thực thi bằng C++17 trên đồ thị **vô hướng** và **có hướng**.
- Chọn **đỉnh bắt đầu** tùy ý và chuyển đổi đánh số **0-based (0..V-1)** / **1-based (1..V)**.
- Hỗ trợ đồ thị không liên thông, chu trình, cạnh ngược hai chiều (có hướng) và self-loop đơn.
- Đồ thị mẫu có sẵn: Cây 6 đỉnh, Có chu trình, Không liên thông, Có hướng.
- Bảng chi tiết **Parent**, **Depth**, trạng thái thăm và thứ tự duyệt của từng đỉnh.
- Điều khiển animation: Phát / Tạm dừng, Bước trước / Bước tiếp, thanh kéo, tốc độ và nhấn chip đỉnh để nhảy bước.
- Giữ nguyên bộ sinh đồ thị ngẫu nhiên **Erdos-Renyi** và **Barabasi-Albert** trong thư viện C++ (`gtt_core`).
