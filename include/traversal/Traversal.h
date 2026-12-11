#pragma once

#include "graph/Graph.h"

#include <cstddef>
#include <vector>

namespace gtt {

struct TraversalResult {
    std::vector<int> order;
    std::vector<int> parent;
    std::vector<int> depth;

    std::size_t VisitedCount() const noexcept;
};

// Visits only vertices reachable from startVertex.
// Uses an explicit stack of frames to preserve recursive DFS neighbor order.
TraversalResult DepthFirstSearch(const Graph& graph, int startVertex);

// Visits only vertices reachable from startVertex, level by level.
TraversalResult BreadthFirstSearch(const Graph& graph, int startVertex);

} // namespace gtt
