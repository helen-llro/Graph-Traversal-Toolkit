#include "generators/RandomGraphGenerator.h"

#include <cmath>
#include <random>
#include <stdexcept>
#include <vector>

namespace gtt::generators {

Graph GenerateErdosRenyi(int vertexCount, double probability, std::uint32_t seed) {
    if (vertexCount < 0) {
        throw std::invalid_argument("Vertex count cannot be negative.");
    }
    if (!std::isfinite(probability) || probability < 0.0 || probability > 1.0) {
        throw std::invalid_argument("Probability must be between 0 and 1.");
    }

    Graph graph(vertexCount);
    std::mt19937 engine(seed);
    std::bernoulli_distribution includeEdge(probability);

    for (int from = 0; from < vertexCount; ++from) {
        for (int to = from + 1; to < vertexCount; ++to) {
            if (includeEdge(engine)) {
                graph.AddEdge(from, to);
            }
        }
    }

    return graph;
}

Graph GenerateBarabasiAlbert(int vertexCount,
                             int initialVertices,
                             int edgesPerNewVertex,
                             std::uint32_t seed) {
    if (initialVertices < 2) {
        throw std::invalid_argument("Initial vertex count must be at least 2.");
    }
    if (vertexCount < initialVertices) {
        throw std::invalid_argument("Total vertex count must be >= initial vertex count.");
    }
    if (edgesPerNewVertex < 1 || edgesPerNewVertex > initialVertices) {
        throw std::invalid_argument("Edges per new vertex must be in [1, initialVertices].");
    }

    Graph graph(vertexCount);

    // Start with a complete graph on initialVertices vertices.
    std::vector<int> degree(static_cast<std::size_t>(vertexCount), 0);
    for (int from = 0; from < initialVertices; ++from) {
        for (int to = from + 1; to < initialVertices; ++to) {
            graph.AddEdge(from, to);
            ++degree[static_cast<std::size_t>(from)];
            ++degree[static_cast<std::size_t>(to)];
        }
    }

    std::mt19937 engine(seed);

    for (int newVertex = initialVertices; newVertex < vertexCount; ++newVertex) {
        std::vector<double> weights(static_cast<std::size_t>(newVertex));
        for (int candidate = 0; candidate < newVertex; ++candidate) {
            weights[static_cast<std::size_t>(candidate)] =
                static_cast<double>(degree[static_cast<std::size_t>(candidate)]);
        }

        // Rebuild the distribution after each selection to prevent selecting
        // the same existing vertex more than once for this new vertex.
        for (int edge = 0; edge < edgesPerNewVertex; ++edge) {
            std::discrete_distribution<int> chooseByDegree(weights.begin(), weights.end());
            const int selected = chooseByDegree(engine);

            graph.AddEdge(newVertex, selected);
            ++degree[static_cast<std::size_t>(newVertex)];
            ++degree[static_cast<std::size_t>(selected)];
            weights[static_cast<std::size_t>(selected)] = 0.0;
        }
    }

    return graph;
}

} // namespace gtt::generators
