# Front-end scope – Weeks 2 and 3

Owner: Front-end member (Nguyen Thanh Thao, MSSV 25110057).

## Week 2
- Build a static interface prototype.
- Provide controls for graph size, edge input, start vertex, and DFS/BFS selection.
- Provide a graph visualization area and a traversal-result panel.
- Use sample/mock data only; do not claim C++ integration yet.
- Agree with the Backend member on vertex numbering (0..V-1), edge input format, and traversal result fields (order, parent, depth).

## Week 3
- Connect the interface to the C++ core after the team chooses and documents one communication method.
- Keep the C++ implementation as the source of truth for DFS/BFS results.

Important: a browser page cannot directly call a normal C++ executable. The team must explicitly choose a bridge (for example, a local HTTP API or WebAssembly) before claiming full Front-end/Backend integration.
