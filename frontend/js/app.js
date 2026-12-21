document.addEventListener("DOMContentLoaded", () => {
    const vertexInput = document.getElementById("vertex-count");
    const edgeInput = document.getElementById("edge-list");
    const btnDfs = document.getElementById("btn-dfs");
    const btnBfs = document.getElementById("btn-bfs");
    const outputBox = document.getElementById("traversal-output");
    const canvas = document.getElementById("graph-canvas");
    const ctx = canvas.getContext("2d");

    let animTimer = null;

    // Đảm bảo canvas sắc nét theo kích thước thực
    function resizeCanvas() {
        const rect = canvas.parentElement.getBoundingClientRect();
        canvas.width = Math.max(rect.width, 300);
        canvas.height = Math.max(rect.height, 340);
    }

    // Parse input -> danh sách kề (adj)
    function parseGraph() {
        const V = parseInt(vertexInput.value, 10);
        if (isNaN(V) || V <= 0) {
            alert("Vui lòng nhập số lượng đỉnh (V) hợp lệ (>= 1).");
            return null;
        }

        const lines = edgeInput.value
            .split("\n")
            .map((l) => l.trim())
            .filter((l) => l.length > 0);

        const rawEdges = [];
        let minVertex = Infinity;

        for (const line of lines) {
            const parts = line.split(/\s+/);
            if (parts.length < 2) continue;
            const u = parseInt(parts[0], 10);
            const v = parseInt(parts[1], 10);
            if (isNaN(u) || isNaN(v)) continue;
            rawEdges.push([u, v]);
            minVertex = Math.min(minVertex, u, v);
        }

        // Hỗ trợ cả 0-indexed (0..V-1) và 1-indexed (1..V)
        const base = rawEdges.length > 0 && minVertex === 0 ? 0 : 1;

        const adj = Array.from({ length: V }, () => []);
        const edges = [];

        for (const [uRaw, vRaw] of rawEdges) {
            const u = uRaw - base;
            const v = vRaw - base;
            if (u < 0 || u >= V || v < 0 || v >= V) {
                alert(`Cạnh (${uRaw}, ${vRaw}) nằm ngoài phạm vi [${base}, ${base + V - 1}].`);
                return null;
            }
            // Đồ thị vô hướng (đổi thành chỉ push u->v nếu cần có hướng)
            adj[u].push(v);
            if (u !== v) adj[v].push(u);
            edges.push([u, v]);
        }

        // Sắp xếp danh sách kề tăng dần để thứ tự duyệt ổn định & khớp C++
        for (let i = 0; i < V; i++) {
            adj[i].sort((a, b) => a - b);
        }

        return { V, base, adj, edges };
    }

    // DFS dùng Stack (khớp yêu cầu Backend: order, parent, depth)
    function runDFS(V, adj, start = 0) {
        const visited = Array(V).fill(false);
        const parent = Array(V).fill(-1);
        const depth = Array(V).fill(-1);
        const order = [];

        const stack = [start];
        while (stack.length > 0) {
            const u = stack.pop();
            if (visited[u]) continue;

            visited[u] = true;
            order.push(u);
            if (depth[u] === -1) depth[u] = 0;

            // Đẩy ngược để đỉnh nhỏ hơn được pop trước
            for (let i = adj[u].length - 1; i >= 0; i--) {
                const v = adj[u][i];
                if (!visited[v]) {
                    if (parent[v] === -1 && v !== start) {
                        parent[v] = u;
                        depth[v] = depth[u] + 1;
                    }
                    stack.push(v);
                }
            }
        }

        return { order, parent, depth };
    }

    // BFS dùng Queue (trả về order, parent, depth)
    function runBFS(V, adj, start = 0) {
        const visited = Array(V).fill(false);
        const parent = Array(V).fill(-1);
        const depth = Array(V).fill(-1);
        const order = [];

        const queue = [start];
        visited[start] = true;
        depth[start] = 0;

        while (queue.length > 0) {
            const u = queue.shift();
            order.push(u);

            for (const v of adj[u]) {
                if (!visited[v]) {
                    visited[v] = true;
                    parent[v] = u;
                    depth[v] = depth[u] + 1;
                    queue.push(v);
                }
            }
        }

        return { order, parent, depth };
    }

    // Tính tọa độ các đỉnh theo vòng tròn
    function getPositions(V) {
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        const radius = Math.min(canvas.width, canvas.height) * 0.36;
        const pos = [];

        for (let i = 0; i < V; i++) {
            const angle = (2 * Math.PI * i) / V - Math.PI / 2;
            pos.push({
                x: cx + radius * Math.cos(angle),
                y: cy + radius * Math.sin(angle),
            });
        }
        return pos;
    }

    // Vẽ đồ thị lên Canvas
    function drawGraph(graph, visitedSet = new Set(), current = -1, accentColor = "#2563eb") {
        resizeCanvas();
        const { V, base, edges } = graph;
        const pos = getPositions(V);

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Vẽ cạnh
        ctx.lineWidth = 2;
        for (const [u, v] of edges) {
            ctx.beginPath();
            ctx.moveTo(pos[u].x, pos[u].y);
            ctx.lineTo(pos[v].x, pos[v].y);
            ctx.strokeStyle =
                visitedSet.has(u) && visitedSet.has(v) ? accentColor : "#94a3b8";
            ctx.stroke();
        }

        // Vẽ đỉnh
        const nodeRadius = V > 15 ? 14 : 20;
        for (let i = 0; i < V; i++) {
            ctx.beginPath();
            ctx.arc(pos[i].x, pos[i].y, nodeRadius, 0, 2 * Math.PI);

            if (i === current) {
                ctx.fillStyle = "#f59e0b"; // đỉnh đang thăm
            } else if (visitedSet.has(i)) {
                ctx.fillStyle = accentColor; // đỉnh đã thăm
            } else {
                ctx.fillStyle = "#ffffff";
            }
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = i === current ? "#d97706" : accentColor;
            ctx.stroke();

            // Nhãn đỉnh
            ctx.fillStyle = visitedSet.has(i) || i === current ? "#ffffff" : "#0f172a";
            ctx.font = `bold ${V > 15 ? 11 : 14}px Segoe UI, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(i + base), pos[i].x, pos[i].y);
        }
    }

    // Hiển thị kết quả order, parent, depth
    function renderResult(algoName, graph, result, color) {
        const { base } = graph;
        const orderText = result.order.map((u) => u + base).join(" → ");
        const details = result.order
            .map((u) => {
                const p = result.parent[u] === -1 ? "None" : result.parent[u] + base;
                return `${u + base} (parent: ${p}, depth: ${result.depth[u]})`;
            })
            .join(" | ");

        outputBox.innerHTML = `
            <div style="width: 100%; display: flex; flex-direction: column; gap: 6px;">
                <div><span style="color: ${color};">${algoName}:</span> ${orderText}</div>
                <div style="font-size: 12px; font-weight: 400; color: #475569;">${details}</div>
            </div>
        `;
    }

    // Chạy thuật toán + animation
    function execute(algoName, accentColor) {
        if (animTimer) clearInterval(animTimer);

        const graph = parseGraph();
        if (!graph) return;

        const result =
            algoName === "DFS"
                ? runDFS(graph.V, graph.adj, 0)
                : runBFS(graph.V, graph.adj, 0);

        renderResult(algoName, graph, result, accentColor);

        const visitedSet = new Set();
        let step = 0;

        drawGraph(graph, visitedSet, -1, accentColor);

        animTimer = setInterval(() => {
            if (step >= result.order.length) {
                clearInterval(animTimer);
                drawGraph(graph, visitedSet, -1, accentColor);
                return;
            }
            const current = result.order[step];
            visitedSet.add(current);
            drawGraph(graph, visitedSet, current, accentColor);
            step++;
        }, 450);
    }

    btnDfs.addEventListener("click", () => execute("DFS", "#2563eb"));
    btnBfs.addEventListener("click", () => execute("BFS", "#10b981"));

    // Vẽ lại khi resize cửa sổ
    window.addEventListener("resize", () => {
        if (vertexInput.value) {
            const graph = parseGraph();
            if (graph) drawGraph(graph);
        } else {
            resizeCanvas();
        }
    });

    // Khởi tạo canvas lần đầu
    resizeCanvas();
});