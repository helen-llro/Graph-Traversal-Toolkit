document.addEventListener("DOMContentLoaded", () => {
  const API_URL = "http://127.0.0.1:8000";
  const REQUEST_TIMEOUT_MS = 12000;

  const THEME = {
    DFS: { primary: "#2563eb", soft: "#eff6ff", edge: "#2563eb", label: "DFS" },
    BFS: { primary: "#10b981", soft: "#ecfdf5", edge: "#10b981", label: "BFS" },
  };

  const SAMPLES = {
    tree: {
      vertices: 6,
      start: 0,
      directed: false,
      base: 0,
      edges: "0 1\n0 2\n1 3\n1 4\n2 5",
    },
    cycle: {
      vertices: 7,
      start: 0,
      directed: false,
      base: 0,
      edges: "0 1\n0 2\n1 3\n2 3\n2 4\n4 5\n5 6\n3 5",
    },
    disconnected: {
      vertices: 7,
      start: 0,
      directed: false,
      base: 0,
      edges: "0 1\n1 2\n2 0\n2 3\n4 5\n5 6",
    },
    directed: {
      vertices: 6,
      start: 0,
      directed: true,
      base: 0,
      edges: "0 1\n0 2\n1 3\n2 1\n2 4\n3 5\n4 3",
    },
  };

  // DOM References
  const statusBtn = document.getElementById("backend-status");
  const statusText = document.getElementById("backend-status-text");
  const vertexInput = document.getElementById("vertex-count");
  const startInput = document.getElementById("start-vertex");
  const edgeInput = document.getElementById("edge-list");
  const indexBaseSelect = document.getElementById("index-base");
  const modeUndirectedBtn = document.getElementById("mode-undirected");
  const modeDirectedBtn = document.getElementById("mode-directed");
  const graphMetaBadge = document.getElementById("graph-meta-badge");
  const inputHint = document.getElementById("input-hint");
  const sampleSelect = document.getElementById("sample-select");
  const btnSample = document.getElementById("btn-sample");
  const btnClear = document.getElementById("btn-clear");
  const btnDfs = document.getElementById("btn-dfs");
  const btnBfs = document.getElementById("btn-bfs");
  const btnReset = document.getElementById("btn-reset");

  const vizSubtitle = document.getElementById("viz-subtitle");
  const canvasContainer = document.getElementById("canvas-container");
  const canvas = document.getElementById("graph-canvas");
  const canvasEmpty = document.getElementById("canvas-empty");
  const ctx = canvas.getContext("2d");

  const btnStepPrev = document.getElementById("btn-step-prev");
  const btnPlayPause = document.getElementById("btn-play-pause");
  const iconPlay = document.getElementById("icon-play");
  const iconPause = document.getElementById("icon-pause");
  const btnStepNext = document.getElementById("btn-step-next");
  const stepIndicator = document.getElementById("step-indicator");
  const stepSlider = document.getElementById("step-slider");
  const animSpeedSelect = document.getElementById("anim-speed");

  const runBadge = document.getElementById("run-badge");
  const alertBox = document.getElementById("alert-box");
  const metricAlgo = document.getElementById("metric-algo");
  const metricStart = document.getElementById("metric-start");
  const metricVisited = document.getElementById("metric-visited");
  const metricEngine = document.getElementById("metric-engine");
  const traversalOrderBox = document.getElementById("traversal-order");
  const detailsTbody = document.getElementById("details-tbody");

  // Application State (no JS DFS/BFS implementation — results come strictly from C++)
  const state = {
    directed: false,
    isLoading: false,
    previewGraph: null,
    activeRun: null, // { algorithm, graph, result }
    step: 0, // 0..order.length
    isPlaying: false,
    timerId: null,
  };

  function getBase() {
    return Number.parseInt(indexBaseSelect.value, 10) === 1 ? 1 : 0;
  }

  function parseStrictInt(raw, label) {
    const trimmed = String(raw).trim();
    if (!/^-?\d+$/.test(trimmed)) {
      throw new Error(`${label} phải là một số nguyên hợp lệ.`);
    }
    const num = Number(trimmed);
    if (!Number.isSafeInteger(num)) {
      throw new Error(`${label} nằm ngoài phạm vi số nguyên an toàn.`);
    }
    return num;
  }

  function parseGraphInput() {
    const base = getBase();
    const V = parseStrictInt(vertexInput.value, "Số lượng đỉnh");
    if (V < 1 || V > 500) {
      throw new Error("Số lượng đỉnh (V) phải nằm trong khoảng 1–500.");
    }

    const startLabel = parseStrictInt(startInput.value, "Đỉnh bắt đầu");
    const start = startLabel - base;
    if (start < 0 || start >= V) {
      const rangeText = base === 0 ? `0–${V - 1}` : `1–${V}`;
      throw new Error(`Đỉnh bắt đầu (${startLabel}) nằm ngoài phạm vi ${rangeText}.`);
    }

    const lines = edgeInput.value.split(/\r?\n/);
    const edges = [];
    const seen = new Set();

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!trimmed) continue;

      const parts = trimmed.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => /^-?\d+$/.test(p))) {
        throw new Error(`Dòng ${i + 1}: hãy nhập đúng 2 số nguyên cách nhau bởi dấu cách.`);
      }

      const rawU = Number(parts[0]);
      const rawV = Number(parts[1]);
      const u = rawU - base;
      const v = rawV - base;
      if (u < 0 || u >= V || v < 0 || v >= V) {
        const rangeText = base === 0 ? `0–${V - 1}` : `1–${V}`;
        throw new Error(`Dòng ${i + 1}: cạnh (${rawU}, ${rawV}) nằm ngoài phạm vi ${rangeText}.`);
      }

      const key = state.directed ? `${u}:${v}` : `${Math.min(u, v)}:${Math.max(u, v)}`;
      if (seen.has(key)) {
        throw new Error(`Dòng ${i + 1}: cạnh (${rawU}, ${rawV}) bị trùng lặp.`);
      }
      seen.add(key);
      edges.push([u, v]);
    }

    if (edges.length > 10000) {
      throw new Error("Danh sách cạnh vượt quá giới hạn 10.000 cạnh.");
    }

    return { V, base, start, directed: state.directed, edges };
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function setAlert(message) {
    if (!message) {
      alertBox.hidden = true;
      alertBox.textContent = "";
      return;
    }
    alertBox.textContent = message;
    alertBox.hidden = false;
  }

  function setBackendStatus(kind, text, title) {
    statusBtn.classList.remove("status-online", "status-offline", "status-checking");
    statusBtn.classList.add(`status-${kind}`);
    statusText.textContent = text;
    if (title) statusBtn.title = title;
  }

  async function fetchJsonSafe(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      const rawText = await response.text();
      let payload = null;
      if (rawText.trim()) {
        try {
          payload = JSON.parse(rawText);
        } catch {
          throw new Error(
            `API trả về phản hồi không hợp lệ (HTTP ${response.status}). ` +
            "Hãy kiểm tra server Python và rebuild C++ Backend bằng CMake."
          );
        }
      }
      return { response, payload };
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("Quá thời gian chờ phản hồi từ Backend. Hãy kiểm tra server Python đang chạy.");
      }
      if (error instanceof TypeError) {
        throw new Error("Không thể kết nối đến Backend tại http://127.0.0.1:8000. Hãy chạy: python backend/server.py");
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  async function checkBackendHealth() {
    setBackendStatus("checking", "Đang kiểm tra Backend…", "Đang gửi yêu cầu kiểm tra tới /health");
    try {
      const { response, payload } = await fetchJsonSafe(`${API_URL}/health`, { method: "GET" });
      if (response.ok && payload && payload.ok === true && payload.apiVerified === true) {
        setBackendStatus(
          "online",
          `Backend Online (${payload.backend || "C++"})`,
          `Đã xác minh ${payload.executable || "graph_traversal_toolkit.exe"} (--api). Nhấn để kiểm tra lại.`
        );
        return true;
      }
      const errMsg = (payload && payload.error) || "C++ Backend chưa sẵn sàng.";
      setBackendStatus("offline", "Backend Offline", errMsg);
      return false;
    } catch (error) {
      setBackendStatus("offline", "Backend Offline", error.message);
      return false;
    }
  }

  function stopAnimation() {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    state.isPlaying = false;
    updatePlaybackControls();
  }

  function startAnimation() {
    if (!state.activeRun) return;
    const total = state.activeRun.result.order.length;
    if (total === 0) return;

    if (state.step >= total) {
      state.step = 0;
    }
    stopAnimation();
    state.isPlaying = true;
    const interval = Number.parseInt(animSpeedSelect.value, 10) || 500;
    updateViewForCurrentStep();

    state.timerId = setInterval(() => {
      if (!state.activeRun) {
        stopAnimation();
        return;
      }
      if (state.step >= state.activeRun.result.order.length) {
        stopAnimation();
        return;
      }
      state.step += 1;
      updateViewForCurrentStep();
      if (state.step >= state.activeRun.result.order.length) {
        stopAnimation();
      }
    }, interval);

    updatePlaybackControls();
  }

  function updatePlaybackControls() {
    const hasRun = Boolean(state.activeRun);
    const total = hasRun ? state.activeRun.result.order.length : 0;

    btnStepPrev.disabled = !hasRun || state.step <= 0;
    btnStepNext.disabled = !hasRun || state.step >= total;
    btnPlayPause.disabled = !hasRun || total === 0;
    stepSlider.disabled = !hasRun || total === 0;
    stepSlider.max = String(total);
    stepSlider.value = String(state.step);
    stepIndicator.textContent = `Bước ${state.step} / ${total}`;

    iconPlay.hidden = state.isPlaying;
    iconPause.hidden = !state.isPlaying;
  }

  function getCanvasSize() {
    const width = Math.max(canvasContainer.clientWidth, 240);
    const height = Math.max(canvasContainer.clientHeight, 240);
    return { width, height };
  }

  function resizeCanvas() {
    const { width, height } = getCanvasSize();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height };
  }

  function computeNodePositions(V, width, height) {
    if (V === 1) {
      return [{ x: width / 2, y: height / 2 }];
    }
    const cx = width / 2;
    const cy = height / 2;
    const pad = V > 20 ? 32 : 46;
    const rx = Math.max(40, width / 2 - pad);
    const ry = Math.max(40, height / 2 - pad);
    const radius = Math.min(rx, ry);
    return Array.from({ length: V }, (_, i) => {
      const angle = (2 * Math.PI * i) / V - Math.PI / 2;
      return {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      };
    });
  }

  function drawArrowHead(x1, y1, x2, y2, nodeRadius, color) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-3) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const tipX = x2 - ux * (nodeRadius + 2);
    const tipY = y2 - uy * (nodeRadius + 2);
    const headLen = 9;
    const headAngle = Math.PI / 7;

    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(
      tipX - headLen * Math.cos(Math.atan2(dy, dx) - headAngle),
      tipY - headLen * Math.sin(Math.atan2(dy, dx) - headAngle)
    );
    ctx.lineTo(
      tipX - headLen * Math.cos(Math.atan2(dy, dx) + headAngle),
      tipY - headLen * Math.sin(Math.atan2(dy, dx) + headAngle)
    );
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawGraph() {
    const { width, height } = resizeCanvas();
    ctx.clearRect(0, 0, width, height);

    const run = state.activeRun;
    const graph = run ? run.graph : state.previewGraph;
    if (!graph || graph.V <= 0) {
      canvasEmpty.hidden = false;
      return;
    }
    canvasEmpty.hidden = true;

    const { V, base, edges, directed, start } = graph;
    const pos = computeNodePositions(V, width, height);
    const nodeRadius = V > 40 ? 9 : V > 24 ? 12 : V > 14 ? 16 : 20;

    // Build traversal visualization sets strictly from C++ result
    const visited = new Set();
    const treeEdges = new Set();
    let current = -1;
    let color = THEME.DFS.primary;

    if (run) {
      color = THEME[run.algorithm].primary;
      const limit = Math.min(state.step, run.result.order.length);
      for (let i = 0; i < limit; i++) {
        const v = run.result.order[i];
        visited.add(v);
        const p = run.result.parent[v];
        if (p !== -1) {
          treeEdges.add(directed ? `${p}:${v}` : `${Math.min(p, v)}:${Math.max(p, v)}`);
        }
      }
      if (limit > 0 && state.step < run.result.order.length) {
        current = run.result.order[limit - 1];
      } else if (limit > 0 && state.isPlaying) {
        current = run.result.order[limit - 1];
      } else if (limit > 0 && state.step > 0 && state.step === run.result.order.length && !state.isPlaying) {
        // At final step, show all visited clearly without leaving an ambiguous active ring
        current = -1;
      }
    }

    // Track opposite directed arcs so bidirectional edges curve slightly apart
    const edgeSet = new Set(edges.map(([u, v]) => `${u}:${v}`));

    // Draw non-tree edges first, then traversal tree edges on top
    const drawSingleEdge = (u, v, isTreeEdge) => {
      const strokeColor = isTreeEdge ? color : "#94a3b8";
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = isTreeEdge ? 3 : 1.75;

      if (u === v) {
        // Self-loop
        const cx = width / 2;
        const cy = height / 2;
        const angle = V === 1 ? -Math.PI / 2 : Math.atan2(pos[u].y - cy, pos[u].x - cx);
        const loopX = pos[u].x + Math.cos(angle) * (nodeRadius + 10);
        const loopY = pos[u].y + Math.sin(angle) * (nodeRadius + 10);
        ctx.beginPath();
        ctx.arc(loopX, loopY, 12, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }

      const hasOpposite = directed && edgeSet.has(`${v}:${u}`);
      if (hasOpposite) {
        const mx = (pos[u].x + pos[v].x) / 2;
        const my = (pos[u].y + pos[v].y) / 2;
        const dx = pos[v].x - pos[u].x;
        const dy = pos[v].y - pos[u].y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const offset = 18;
        const cpx = mx + nx * offset;
        const cpy = my + ny * offset;

        ctx.beginPath();
        ctx.moveTo(pos[u].x, pos[u].y);
        ctx.quadraticCurveTo(cpx, cpy, pos[v].x, pos[v].y);
        ctx.stroke();
        drawArrowHead(cpx, cpy, pos[v].x, pos[v].y, nodeRadius, strokeColor);
      } else {
        ctx.beginPath();
        ctx.moveTo(pos[u].x, pos[u].y);
        ctx.lineTo(pos[v].x, pos[v].y);
        ctx.stroke();
        if (directed) {
          drawArrowHead(pos[u].x, pos[u].y, pos[v].x, pos[v].y, nodeRadius, strokeColor);
        }
      }
    };

    for (const [u, v] of edges) {
      const key = directed ? `${u}:${v}` : `${Math.min(u, v)}:${Math.max(u, v)}`;
      if (!treeEdges.has(key)) drawSingleEdge(u, v, false);
    }
    for (const [u, v] of edges) {
      const key = directed ? `${u}:${v}` : `${Math.min(u, v)}:${Math.max(u, v)}`;
      if (treeEdges.has(key)) drawSingleEdge(u, v, true);
    }

    // Draw nodes
    for (let i = 0; i < V; i++) {
      const p = pos[i];
      const isCurrent = i === current;
      const isVisited = visited.has(i);
      const isStart = i === start;

      if (isCurrent) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, nodeRadius + 6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
        ctx.fill();
      } else if (isStart && !run) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, nodeRadius + 4, 0, Math.PI * 2);
        ctx.strokeStyle = "#2563eb";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, nodeRadius, 0, Math.PI * 2);
      if (isCurrent) {
        ctx.fillStyle = "#f59e0b";
        ctx.strokeStyle = "#d97706";
      } else if (isVisited) {
        ctx.fillStyle = color;
        ctx.strokeStyle = color;
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#64748b";
      }
      ctx.lineWidth = isCurrent ? 2.5 : 2;
      ctx.fill();
      ctx.stroke();

      if (V <= 60) {
        ctx.fillStyle = isCurrent || isVisited ? "#ffffff" : "#0f172a";
        ctx.font = `700 ${V > 24 ? 10 : V > 14 ? 12 : 13}px 'Segoe UI', system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i + base), p.x, p.y + 0.5);
      }
    }
  }

  function renderOrderStrip() {
    if (!state.activeRun) {
      traversalOrderBox.innerHTML =
        '<span class="placeholder-text">Chưa có dữ liệu. Nhấn <strong>Chạy DFS</strong> hoặc <strong>Chạy BFS</strong> để thực thi trên C++ Backend.</span>';
      return;
    }

    const { algorithm, graph, result } = state.activeRun;
    if (result.order.length === 0) {
      traversalOrderBox.innerHTML = '<span class="placeholder-text">Không có đỉnh nào được thăm.</span>';
      return;
    }

    const clsVisited = algorithm === "DFS" ? "is-visited-dfs" : "is-visited-bfs";
    const fragments = [];
    result.order.forEach((v, idx) => {
      if (idx > 0) fragments.push('<span class="order-arrow" aria-hidden="true">→</span>');
      const classes = ["order-chip"];
      if (idx < state.step) classes.push(clsVisited);
      if (idx === state.step - 1 && state.step < result.order.length) classes.push("is-current");
      if (idx === state.step - 1 && state.isPlaying) classes.push("is-current");
      fragments.push(
        `<button type="button" class="${classes.join(" ")}" data-step="${idx + 1}" title="Xem bước ${idx + 1}">${v + graph.base}</button>`
      );
    });
    traversalOrderBox.innerHTML = fragments.join("");
  }

  function renderDetailsTable() {
    if (!state.activeRun) {
      detailsTbody.innerHTML = '<tr><td colspan="5" class="table-empty">Chưa có kết quả traversal.</td></tr>';
      return;
    }

    const { algorithm, graph, result } = state.activeRun;
    const visitStepMap = new Map();
    result.order.forEach((v, idx) => visitStepMap.set(v, idx + 1));

    const statusCls = algorithm === "DFS" ? "row-status-visited-dfs" : "row-status-visited-bfs";
    const currentVertex = state.step > 0 && state.step <= result.order.length
      ? result.order[state.step - 1]
      : -1;

    const rows = [];
    for (let v = 0; v < graph.V; v++) {
      const visitIdx = visitStepMap.get(v);
      const isReachable = visitIdx !== undefined;
      const isCurrentRow = v === currentVertex && (state.step < result.order.length || state.isPlaying);
      const rowClasses = [];
      if (isCurrentRow) rowClasses.push("is-current-row");
      if (!isReachable) rowClasses.push("is-unreachable");

      const parentText = result.parent[v] === -1 ? "—" : String(result.parent[v] + graph.base);
      const depthText = result.depth[v] === -1 ? "—" : String(result.depth[v]);
      const statusBadge = isReachable
        ? `<span class="row-status ${statusCls}">Đã thăm</span>`
        : '<span class="row-status row-status-unreachable">Không tới được</span>';

      rows.push(
        `<tr class="${rowClasses.join(" ")}">` +
        `<td><strong>${v + graph.base}</strong></td>` +
        `<td>${statusBadge}</td>` +
        `<td>${parentText}</td>` +
        `<td>${depthText}</td>` +
        `<td>${isReachable ? `#${visitIdx}` : "—"}</td>` +
        `</tr>`
      );
    }
    detailsTbody.innerHTML = rows.join("");
  }

  function renderMetrics() {
    if (!state.activeRun) {
      runBadge.textContent = "Chưa chạy";
      metricAlgo.textContent = "—";
      metricStart.textContent = "—";
      metricVisited.textContent = "—";
      metricEngine.textContent = "—";
      vizSubtitle.textContent = "Xem trước cấu trúc đồ thị. Nhấn Chạy DFS hoặc BFS để gửi lên C++ Backend.";
      return;
    }

    const { algorithm, graph, result } = state.activeRun;
    const typeLabel = graph.directed ? "Có hướng" : "Vô hướng";
    runBadge.textContent = `${algorithm} · ${typeLabel}`;
    metricAlgo.textContent = `${algorithm} (${typeLabel})`;
    metricAlgo.style.color = THEME[algorithm].primary;
    metricStart.textContent = String(graph.start + graph.base);
    metricVisited.textContent = `${result.visitedCount} / ${graph.V}`;
    metricEngine.textContent = result.backend || "C++17";
    vizSubtitle.textContent = `Đang hiển thị kết quả ${algorithm} từ C++ Backend (${result.visitedCount}/${graph.V} đỉnh có thể đi tới từ đỉnh ${graph.start + graph.base}).`;
  }

  function updateViewForCurrentStep() {
    updatePlaybackControls();
    drawGraph();
    renderOrderStrip();
    renderDetailsTable();
  }

  function refreshPreviewFromInputs() {
    try {
      const graph = parseGraphInput();
      state.previewGraph = graph;
      const typeLabel = graph.directed ? "Có hướng" : "Vô hướng";
      graphMetaBadge.textContent = `${graph.V} đỉnh · ${graph.edges.length} cạnh · ${typeLabel}`;
      inputHint.textContent = `Phạm vi hợp lệ: ${graph.base === 0 ? `0..${graph.V - 1}` : `1..${graph.V}`}.`;
      inputHint.classList.remove("is-error");
    } catch (error) {
      state.previewGraph = null;
      graphMetaBadge.textContent = "Dữ liệu chưa hợp lệ";
      inputHint.textContent = error.message;
      inputHint.classList.add("is-error");
    }
    if (!state.activeRun) {
      drawGraph();
    }
  }

  function resetTraversal() {
    stopAnimation();
    state.activeRun = null;
    state.step = 0;
    setAlert("");
    metricAlgo.style.color = "";
    renderMetrics();
    renderOrderStrip();
    renderDetailsTable();
    updatePlaybackControls();
    refreshPreviewFromInputs();
  }

  function setLoading(loading, activeAlgo = null) {
    state.isLoading = loading;
    btnDfs.disabled = loading;
    btnBfs.disabled = loading;
    btnReset.disabled = loading;
    btnDfs.classList.toggle("is-loading", loading && activeAlgo === "DFS");
    btnBfs.classList.toggle("is-loading", loading && activeAlgo === "BFS");
  }

  function setDirected(directed) {
    state.directed = Boolean(directed);
    modeUndirectedBtn.classList.toggle("is-active", !state.directed);
    modeDirectedBtn.classList.toggle("is-active", state.directed);
    modeUndirectedBtn.setAttribute("aria-checked", String(!state.directed));
    modeDirectedBtn.setAttribute("aria-checked", String(state.directed));
    if (state.activeRun) resetTraversal();
    else refreshPreviewFromInputs();
  }

  async function executeTraversal(algorithm) {
    stopAnimation();
    setAlert("");

    let graph;
    try {
      graph = parseGraphInput();
    } catch (error) {
      setAlert(error.message);
      return;
    }

    state.previewGraph = graph;
    setLoading(true, algorithm);

    try {
      const { response, payload } = await fetchJsonSafe(`${API_URL}/api/traverse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          algorithm,
          vertices: graph.V,
          start: graph.start,
          directed: graph.directed,
          edges: graph.edges,
        }),
      });

      if (!response.ok || !payload || payload.ok !== true) {
        const message = (payload && payload.error) || `Yêu cầu thất bại (HTTP ${response.status}).`;
        if (response.status >= 502) {
          setBackendStatus("offline", "Backend Offline", message);
        }
        throw new Error(message);
      }

      if (
        !Array.isArray(payload.order) ||
        !Array.isArray(payload.parent) ||
        !Array.isArray(payload.depth) ||
        typeof payload.visitedCount !== "number"
      ) {
        throw new Error("C++ Backend trả về dữ liệu traversal không đầy đủ.");
      }

      setBackendStatus(
        "online",
        `Backend Online (${payload.backend || "C++17"})`,
        "C++ Backend đang hoạt động bình thường."
      );

      state.activeRun = {
        algorithm,
        graph,
        result: payload,
      };
      state.step = 0;
      renderMetrics();
      updateViewForCurrentStep();
      startAnimation();
    } catch (error) {
      if (error.message.includes("127.0.0.1:8000")) {
        setBackendStatus("offline", "Backend Offline", error.message);
      }
      setAlert(error.message);
    } finally {
      setLoading(false, null);
    }
  }

  // Event Listeners
  statusBtn.addEventListener("click", checkBackendHealth);

  modeUndirectedBtn.addEventListener("click", () => setDirected(false));
  modeDirectedBtn.addEventListener("click", () => setDirected(true));

  indexBaseSelect.addEventListener("change", () => {
    const newBase = getBase();
    const oldBase = newBase === 1 ? 0 : 1;
    // Shift start vertex & edges cleanly if they are valid integers so switching base feels effortless
    if (/^-?\d+$/.test(startInput.value.trim())) {
      const shiftedStart = Number(startInput.value.trim()) - oldBase + newBase;
      startInput.value = String(shiftedStart);
    }
    const rawLines = edgeInput.value.split(/\r?\n/);
    edgeInput.value = rawLines.map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      const parts = trimmed.split(/[\s,]+/);
      if (parts.length === 2 && parts.every((p) => /^-?\d+$/.test(p))) {
        return `${Number(parts[0]) - oldBase + newBase} ${Number(parts[1]) - oldBase + newBase}`;
      }
      return line;
    }).join("\n");
    startInput.min = String(newBase);
    resetTraversal();
  });

  [vertexInput, startInput, edgeInput].forEach((el) => {
    el.addEventListener("input", () => {
      if (state.activeRun) {
        stopAnimation();
        state.activeRun = null;
        state.step = 0;
        metricAlgo.style.color = "";
        renderMetrics();
        renderOrderStrip();
        renderDetailsTable();
        updatePlaybackControls();
      }
      refreshPreviewFromInputs();
    });
  });

  btnSample.addEventListener("click", () => {
    const preset = SAMPLES[sampleSelect.value] || SAMPLES.tree;
    indexBaseSelect.value = String(preset.base);
    vertexInput.value = String(preset.vertices);
    startInput.min = String(preset.base);
    startInput.value = String(preset.start);
    edgeInput.value = preset.edges;
    setDirected(preset.directed);
    resetTraversal();
  });

  btnClear.addEventListener("click", () => {
    edgeInput.value = "";
    resetTraversal();
  });

  btnDfs.addEventListener("click", () => executeTraversal("DFS"));
  btnBfs.addEventListener("click", () => executeTraversal("BFS"));
  btnReset.addEventListener("click", resetTraversal);

  btnStepPrev.addEventListener("click", () => {
    if (!state.activeRun || state.step <= 0) return;
    stopAnimation();
    state.step -= 1;
    updateViewForCurrentStep();
  });

  btnStepNext.addEventListener("click", () => {
    if (!state.activeRun || state.step >= state.activeRun.result.order.length) return;
    stopAnimation();
    state.step += 1;
    updateViewForCurrentStep();
  });

  btnPlayPause.addEventListener("click", () => {
    if (!state.activeRun) return;
    if (state.isPlaying) {
      stopAnimation();
    } else {
      startAnimation();
    }
  });

  stepSlider.addEventListener("input", () => {
    if (!state.activeRun) return;
    stopAnimation();
    state.step = Number.parseInt(stepSlider.value, 10) || 0;
    updateViewForCurrentStep();
  });

  animSpeedSelect.addEventListener("change", () => {
    if (state.isPlaying) {
      startAnimation();
    }
  });

  traversalOrderBox.addEventListener("click", (event) => {
    const chip = event.target.closest(".order-chip");
    if (!chip || !state.activeRun) return;
    const targetStep = Number.parseInt(chip.dataset.step, 10);
    if (Number.isInteger(targetStep)) {
      stopAnimation();
      state.step = targetStep;
      updateViewForCurrentStep();
    }
  });

  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(() => drawGraph());
    observer.observe(canvasContainer);
  } else {
    window.addEventListener("resize", () => drawGraph());
  }

  // Initial load
  refreshPreviewFromInputs();
  updatePlaybackControls();
  checkBackendHealth();
});
