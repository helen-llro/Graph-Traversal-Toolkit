#include "graph/Graph.h"

#include <stdexcept>

namespace gtt {

Graph::Graph(int vertexCount, bool directed)
    : directed_(directed) {
    if (vertexCount < 0) {
        throw std::invalid_argument("Vertex count cannot be negative.");
    }

    const auto count = static_cast<std::size_t>(vertexCount);
    adjacencyList_.resize(count);
    edgeLookup_.resize(count);
}

int Graph::VertexCount() const noexcept {
    return static_cast<int>(adjacencyList_.size());
}

int Graph::EdgeCount() const noexcept {
    return edgeCount_;
}

bool Graph::IsDirected() const noexcept {
    return directed_;
}

bool Graph::IsValidVertex(int vertex) const noexcept {
    return vertex >= 0 && static_cast<std::size_t>(vertex) < adjacencyList_.size();
}

bool Graph::AddEdge(int from, int to) {
    if (!IsValidVertex(from) || !IsValidVertex(to)) {
        return false;
    }

    const auto fromIndex = static_cast<std::size_t>(from);
    const auto toIndex = static_cast<std::size_t>(to);

    const auto inserted = edgeLookup_[fromIndex].insert(to).second;
    if (!inserted) {
        return false;
    }

    adjacencyList_[fromIndex].push_back(to);

    if (!directed_ && from != to) {
        edgeLookup_[toIndex].insert(from);
        adjacencyList_[toIndex].push_back(from);
    }

    // For an undirected graph, one logical edge is counted once.
    // For a directed graph, each directed arc is counted once.
    ++edgeCount_;
    return true;
}

const std::vector<int>& Graph::Neighbors(int vertex) const {
    if (!IsValidVertex(vertex)) {
        throw std::out_of_range("Vertex is out of range.");
    }

    return adjacencyList_[static_cast<std::size_t>(vertex)];
}

} // namespace gtt
