#pragma once

#include <cstddef>
#include <unordered_set>
#include <vector>

namespace gtt {

/**
 * Unweighted graph using an adjacency list.
 * Vertices are numbered from 0 to VertexCount() - 1.
 * The graph is undirected by default; pass directed=true for a directed graph.
 */
class Graph {
public:
    explicit Graph(int vertexCount, bool directed = false);

    int VertexCount() const noexcept;
    int EdgeCount() const noexcept;
    bool IsDirected() const noexcept;
    bool IsValidVertex(int vertex) const noexcept;

    // Returns false for invalid vertices or an edge that already exists.
    bool AddEdge(int from, int to);

    // Throws std::out_of_range when vertex is invalid.
    const std::vector<int>& Neighbors(int vertex) const;

private:
    std::vector<std::vector<int>> adjacencyList_;
    // Used only for fast duplicate detection; vectors preserve insertion order.
    std::vector<std::unordered_set<int>> edgeLookup_;
    int edgeCount_{0};
    bool directed_{false};
};

} // namespace gtt
