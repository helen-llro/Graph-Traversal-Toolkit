### Individual Self-Explanation — Nguyễn Thanh Thảo (25110057)

**1. My Role & Front-end Architecture (`frontend/`)**

My primary responsibility in this project was building the web interface (`index.html`, `style.css`, and `js/app.js`) that connects to the C++17 core through the Python HTTP bridge (`backend/server.py` running at `127.0.0.1:8000`).

When the user inputs the vertex count, edge list, starting vertex, directed/undirected flag, and algorithm choice (DFS or BFS), `app.js` sends a `POST /api/traverse` request with the graph payload.

The backend invokes the compiled C++ executable in `--api` mode, returning a JSON object containing `order`, `parent`, `depth`, and `visitedCount`.

On the client side, `app.js` parses this response, displays the traversal order, parent/depth table, and connection status, and animates the graph on the canvas using blue for DFS and green for BFS.

Invalid or out-of-range edges are rejected by the backend (`AddEdge` returns `false`), and the front-end surfaces the error message clearly instead of crashing.

**2. Core Graph Representation & Traversal Logic (`include/`, `src/`)**

The graph is stored as an **adjacency list** (`std::vector<std::vector<int>> adjacencyList_`) paired with a per-vertex `std::unordered_set<int> edgeLookup_` for \(O(1)\) average-time duplicate-edge rejection while preserving insertion order.

This representation keeps memory usage at \(O(V + E)\) for sparse graphs.

- **DFS (`DepthFirstSearch`)** uses an explicit stack (`std::vector<Frame>`) storing `{vertex, nextNeighborIndex}` rather than recursion. This avoids stack-overflow risks on deep graphs and preserves the neighbor scan index across backtracking so each edge is examined once.

- **BFS (`BreadthFirstSearch`)** uses a FIFO `std::queue<int>`. Each vertex is marked `visited[nextIndex] = true` immediately upon being enqueued rather than when dequeued, preventing duplicate queue entries.

  Because BFS explores vertices level by level, it guarantees minimum-edge shortest paths on unweighted graphs.

Both traversals run in \(O(V + E)\) time because every reachable vertex is pushed/popped at most once (\(O(V)\)) and every adjacency entry is scanned at most once (\(O(E)\)).

**3. Final-Round Experiments & Real-World Application (`src/app/benchmark_app.cpp`)**

In addition to the 8/8 automated invariant tests (`evidence/invariant_test_log.txt`, covering 1,000 Erdős–Rényi and 1,000 Barabási–Albert graphs), I ran `benchmark_app.cpp` (`evidence/benchmark_and_app_log.txt`) to satisfy the remaining final-round requirements:

- **Erdős–Rényi (\(n=200, p=0.05\), seed `2026`):** `E = 1028`, `visited = 200`, `maxFrontier = 137`, `bfsHeight = 3`, `dfsHeight = 174`.

- **Barabási–Albert (\(n=200, m_0=4, m=3\), seed `12345`):** `E = 594`, `visited = 200`, `maxFrontier = 138`, `bfsHeight = 3`, `dfsHeight = 85`.

Even though the BA graph has nearly half as many edges as the ER graph (`594` vs. `1028`), its `maxFrontier` is virtually identical (`138` vs. `137`) and its `bfsHeight` is also `3`.

This happens because preferential attachment creates high-degree hub vertices; once BFS reaches a hub, many neighbors enter the queue simultaneously, causing the frontier to spike rapidly.

In both models, the spanning-tree height invariant `bfsHeight <= dfsHeight` holds.

- **Real-world application:** On a self-constructed 8-person undirected social network (`Thao`, `Thanh`, `An`, `Binh`, `Chi`, `Dung`, `Em`, `Phuc`), BFS from `Thao` to `Phuc` returned the shortest unweighted path `Thao -> Thanh -> Binh -> Dung -> Em -> Phuc` (`dist = 5`).

### 10 Anticipated Defense Questions & Answers

**1. How does your front-end (`app.js`) communicate with the C++ traversal engine?**

It sends a `POST` request to `http://127.0.0.1:8000/api/traverse` handled by `backend/server.py`, passing the algorithm name, vertex count, starting vertex, directed flag, and edge list.

The Python bridge runs the C++ binary with `--api` and returns JSON containing `order`, `parent`, `depth`, and `visitedCount`, which `app.js` renders on the canvas and in the result table.

**2. What happens if a user enters an out-of-range vertex or a duplicate edge?**

`Graph::AddEdge` checks `IsValidVertex(from)` and `IsValidVertex(to)` and tests insertion in `edgeLookup_[fromIndex]`.

If invalid or duplicate, it returns `false` without incrementing `edgeCount_`.

The Python API responds with an error message, and `app.js` displays that error without breaking the UI.

**3. Why did the team choose an adjacency list instead of an adjacency matrix?**

Most real-world networks and the test graphs we analyze are sparse.

An adjacency matrix requires \(O(V^2)\) memory and scans all \(V\) possible neighbors per vertex, making traversal \(O(V^2)\).

An adjacency list uses \(O(V + E)\) space and iterates only over actual edges, achieving \(O(V + E)\) traversal time.

**4. Why does `DepthFirstSearch` use `std::vector<Frame>` instead of recursion?**

Recursion risks stack overflow on deep or linear graphs.

An explicit stack on the heap eliminates that risk, and storing `nextNeighborIndex` inside each `Frame` allows DFS to resume checking the remaining neighbors after backtracking without re-scanning earlier edges.

**5. Why is `visited[nextIndex] = true` set when enqueueing in BFS rather than when dequeueing?**

If a vertex were only marked when dequeued, multiple vertices on the same level could push that same neighbor into the queue before it is popped.

Marking on enqueue guarantees every vertex enters the queue at most once, keeping queue operations \(O(V)\).

**6. Why does BFS guarantee shortest paths on unweighted graphs while DFS does not?**

Because BFS uses a FIFO queue, it explores all vertices at distance \(d\) before any vertex at distance \(d+1\).

The first time a target is reached, it must be via the minimum number of edges.

DFS explores deep along one branch using LIFO order, so the first path it finds may be much longer.

**7. Why did the BA graph have almost the same `maxFrontier` as ER despite having far fewer edges?**

In our run (`n = 200`), BA had `E = 594` vs. ER's `E = 1028`, yet `maxFrontier` was `138` vs. `137`.

Barabási–Albert preferential attachment creates high-degree hubs; expanding a hub pushes a huge batch of neighbors into the BFS queue at once, creating a wide frontier even with fewer total edges.

**8. What does the inequality `bfsHeight <= dfsHeight` demonstrate in your experiments?**

On connected unweighted graphs from the same start vertex, BFS produces a minimum-height spanning tree (`3` in both ER and BA), whereas DFS dives deeply along single branches (`174` in ER and `85` in BA).

**9. What are the time complexities of the ER and BA generators in this repository?**

`GenerateErdosRenyi` inspects every unordered vertex pair \((u, v)\) with \(u < v\), so it runs in \(O(V^2)\) time.

`GenerateBarabasiAlbert` builds a degree-weight vector and rebuilds `std::discrete_distribution` for each of the \(m\) edges per new vertex, which costs \(O(V^2 \cdot m)\) time in the current implementation.

**10. If you had two more weeks, what would you improve in the project?**

On the front-end, I would add controls to generate ER/BA random graphs directly from the UI and plot the BFS frontier size step by step.

On the algorithmic side, I would optimize BA generation using a repeated-vertex pool for \(O(V \cdot m)\) sampling and add weighted shortest paths (Dijkstra's algorithm).