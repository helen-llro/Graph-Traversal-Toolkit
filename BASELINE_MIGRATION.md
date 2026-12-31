# BASELINE MIGRATION (Round 1 -> Final Round)

## 1. Thông tin đội Round 1 & Đội hiện tại
- **Đội Round 1 (baseline gốc):** Vũ Thành Huy, Lê Thiện Luân — repo `DSA---PROJECT-CK` (mã đề ghi MSSV: 25110025, 25110039).
- **Đội hiện tại (Final Round):** Lưu Nhật Thành (25110056), Nguyễn Thanh Thảo (25110057) — repo `Graph-Traversal-Toolkit`.
- **Trạng thái kế thừa:** Đã đối chiếu đầy đủ 5 bằng chứng gốc từ báo cáo và repository của đội Round 1. Đội hiện tại tái cấu trúc sang kiến trúc C++17 tách module (`Graph`, `Traversal`, `RandomGraphGenerator`), bổ sung CTest, cầu nối Python (`backend/server.py`) và giao diện Web (`frontend/`).

## 2. Năm (5) bằng chứng gốc từ Round 1
1. **Mã nguồn & báo cáo gốc:** Repository `DSA---PROJECT-CK` gồm `src/main.cpp` (Adjacency List, Iterative DFS dùng `std::stack` + `inStack`, BFS dùng `std::queue` + `parent[]`) và 4 báo cáo `WEEKLY_REPORT_1.md` đến `WEEKLY_REPORT_4.md`.
2. **Các mốc commit chính của Round 1:**
   - Tuần 3: `137a149` (tối ưu DFS), `ce68a96` (sửa lỗi $O(V^2)$ trong `buildStarGraph`), `56f0d5c` (dataset & benchmark BFS).
   - Tuần 4: `d2076ce` (`DoThi.png` & hạn chế), `bb8b5c6` (mapping yêu cầu -> code), `6b10ba3` (10 câu Q&A & Reflection).
   - Ảnh minh chứng console: `b944265` (`docs/images/Week3_DFS_benchmark.jpg`).
3. **Kết quả Unit Test & Edge cases:**
   - Đồ thị 6 đỉnh Tuần 1: BFS order `A -> B -> C -> D -> F -> E`, shortest path `A -> C -> F (2 edges)`, DFS order `A -> B -> D -> E -> F -> C`, phát hiện back-edge `D -> B`.
   - Edge cases BFS: đồ thị rỗng `V = 0`, `A -> A` (0 edges), `F -> A` không tới được đều `[PASS]`.
   - DAG test: `Cycle Detected: NO`.
4. **Dữ liệu thực tế đã chạy ở Round 1:**
   - Mạng xã hội 6 người (Huy, Luan, Kha, Alice, Bob, Charlie): BFS từ Huy đến Bob trả về `Huy -> Luan -> Alice -> Bob` (khoảng cách 3).
   - Đồ thị tiên quyết môn học (Course Prerequisites): kịch bản hợp lệ (DAG) pass, kịch bản lỗi bắt được deadlock `KLTN -> NMLT`.
5. **Số liệu Benchmark & Tối ưu bộ nhớ (`std::vector` + `reserve(V)`):**
   - Star Graph `V = 500,000` (BFS): `18,929 us` (`std::queue`) -> `5,883 us` (tối ưu) *(ảnh `Week3_DFS_benchmark.jpg` ghi `74,732 us` -> `33,123 us`)*.
   - Linear Graph `V = 200,000` (DFS, Max Stack Depth `200,000 / 200,000`): `21,056 us` (`std::stack`) -> `14,054 us` (tối ưu).

## 3. Liên kết kiểm thử hiện tại (Final Round)
- Đã chạy kiểm thử tự động trên kiến trúc mới: **8/8 tests passed** (bao gồm invariant trên 1.000 đồ thị ER + 1.000 đồ thị BA).
- Log kết quả lưu tại: `evidence/invariant_test_log.txt`.