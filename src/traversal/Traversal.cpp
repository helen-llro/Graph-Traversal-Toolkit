#include "traversal/Traversal.h"

#include <queue>
#include <stdexcept>
#include <vector>

namespace gtt {
namespace {

TraversalResult CreateEmptyResult(const Graph& graph) {
    const auto count = static_cast<std::size_t>(graph.VertexCount());
    return TraversalResult{
        {},
        std::vector<int>(count, -1),
        std::vector<int>(count, -1)
    };
}

void ValidateStartVertex(const Graph& graph, int startVertex) {
    if (!graph.IsValidVertex(startVertex)) {
        throw std::out_of_range("Start vertex is out of range.");
    }
}

} // namespace

std::size_t TraversalResult::VisitedCount() const noexcept {
    return order.size();
}

TraversalResult DepthFirstSearch(const Graph& graph, int startVertex) {
    ValidateStartVertex(graph, startVertex);

    TraversalResult result = CreateEmptyResult(graph);
    std::vector<bool> visited(static_cast<std::size_t>(graph.VertexCount()), false);

    struct Frame {
        int vertex;
        std::size_t nextNeighborIndex;
    };

    std::vector<Frame> stack;
    visited[static_cast<std::size_t>(startVertex)] = true;
    result.depth[static_cast<std::size_t>(startVertex)] = 0;
    result.order.push_back(startVertex);
    stack.push_back({startVertex, 0});

    while (!stack.empty()) {
        Frame& frame = stack.back();
        const auto& neighbors = graph.Neighbors(frame.vertex);

        if (frame.nextNeighborIndex >= neighbors.size()) {
            stack.pop_back();
            continue;
        }

        const int next = neighbors[frame.nextNeighborIndex++];
        const auto nextIndex = static_cast<std::size_t>(next);
        if (visited[nextIndex]) {
            continue;
        }

        visited[nextIndex] = true;
        result.parent[nextIndex] = frame.vertex;
        result.depth[nextIndex] = result.depth[static_cast<std::size_t>(frame.vertex)] + 1;
        result.order.push_back(next);
        stack.push_back({next, 0});
    }

    return result;
}

TraversalResult BreadthFirstSearch(const Graph& graph, int startVertex) {
    ValidateStartVertex(graph, startVertex);

    TraversalResult result = CreateEmptyResult(graph);
    std::vector<bool> visited(static_cast<std::size_t>(graph.VertexCount()), false);
    std::queue<int> pending;

    visited[static_cast<std::size_t>(startVertex)] = true;
    result.depth[static_cast<std::size_t>(startVertex)] = 0;
    pending.push(startVertex);

    while (!pending.empty()) {
        const int current = pending.front();
        pending.pop();
        result.order.push_back(current);

        for (const int next : graph.Neighbors(current)) {
            const auto nextIndex = static_cast<std::size_t>(next);
            // Mark when enqueued, so every vertex enters the queue at most once.
            if (visited[nextIndex]) {
                continue;
            }

            visited[nextIndex] = true;
            result.parent[nextIndex] = current;
            result.depth[nextIndex] = result.depth[static_cast<std::size_t>(current)] + 1;
            pending.push(next);
        }
    }

    return result;
}

} // namespace gtt
