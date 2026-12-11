#pragma once

#include "graph/Graph.h"

#include <cstdint>

namespace gtt::generators {

// Generates an undirected simple graph G(n, p).
// Each possible edge is independently included with probability p.
Graph GenerateErdosRenyi(int vertexCount, double probability, std::uint32_t seed);

// Generates an undirected Barabasi-Albert graph.
// The initialVertices form a complete graph; each later vertex adds
// edgesPerNewVertex edges to distinct existing vertices, chosen
// proportionally to their current degrees.
Graph GenerateBarabasiAlbert(int vertexCount,
                             int initialVertices,
                             int edgesPerNewVertex,
                             std::uint32_t seed);

} // namespace gtt::generators
