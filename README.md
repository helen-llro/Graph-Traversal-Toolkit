# Graph Traversal Toolkit – Week 2 starter

## Included work

- `Graph`: unweighted adjacency-list graph, undirected by default, optional directed mode.
- `DepthFirstSearch`: iterative DFS using explicit stack frames to preserve recursive neighbor order.
- `BreadthFirstSearch`: BFS using `std::queue`.
- Both traversals return order, parent, and depth. Unreachable vertices keep parent/depth = -1.
- Initial Erdos–Renyi G(n,p) and Barabasi–Albert generator implementations are included as Week 2 starting points. Week 3 must add statistical validation and 1,000-graph invariant tests.
- CMake builds a core library, demo executable, and CTest test target.

## Build, run and test

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Debug
cmake --build build -j
./build/graph_traversal_toolkit
ctest --test-dir build --output-on-failure
```

## Complexity

With adjacency lists, DFS and BFS each take O(V + E) time and O(V) auxiliary traversal space (excluding the graph storage). `Graph::AddEdge` uses an adjacency vector to preserve insertion order and a hash set for average O(1) duplicate detection.

## Important continuation note

This package is a new Week 2 implementation, not a verified copy of the Round 1 baseline. Before submission, the team must obtain the original DFS/BFS source and commit/repository reference from the Round 1 team (MSSV 25110025 and 25110039), compare the bug fix, and document whether/how that baseline is migrated into this repository.
