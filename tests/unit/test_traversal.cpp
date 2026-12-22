#include "generators/RandomGraphGenerator.h"
#include "graph/Graph.h"
#include "traversal/Traversal.h"

#include <algorithm>
#include <exception>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

void Check(bool condition, const std::string& message) {
    if (!condition) {
        throw std::runtime_error(message);
    }
}

void TestGraphBasics() {
    gtt::Graph graph(3);
    Check(graph.VertexCount() == 3, "Graph vertex count should be 3.");
    Check(graph.EdgeCount() == 0, "New graph should have no edges.");
    Check(graph.AddEdge(0, 1), "First edge should be inserted.");
    Check(graph.EdgeCount() == 1, "Undirected edge should be counted once.");
    Check(graph.Neighbors(0).size() == 1, "Undirected reverse adjacency is missing.");
    Check(graph.Neighbors(1).size() == 1, "Undirected reverse adjacency is missing.");
    Check(!graph.AddEdge(0, 1), "Duplicate edge should be rejected.");
    Check(!graph.AddEdge(1, 0), "Reverse duplicate should be rejected.");
    Check(!graph.AddEdge(0, 3), "Invalid endpoint should be rejected.");
    Check(graph.EdgeCount() == 1, "Rejected edges must not change edge count.");
}

void TestDirectedGraph() {
    gtt::Graph graph(3, true);
    Check(graph.IsDirected(), "Directed flag should be true.");
    Check(graph.AddEdge(0, 1), "Directed edge should be inserted.");
    Check(graph.Neighbors(0).size() == 1, "Directed source adjacency is missing.");
    Check(graph.Neighbors(1).empty(), "Directed edge must not add reverse adjacency.");
    Check(graph.EdgeCount() == 1, "Directed arc should count as one edge.");
}

void TestTraversalOrderAndMetadata() {
    gtt::Graph graph(6);
    graph.AddEdge(0, 1);
    graph.AddEdge(0, 2);
    graph.AddEdge(1, 3);
    graph.AddEdge(1, 4);
    graph.AddEdge(2, 5);

    const auto dfs = gtt::DepthFirstSearch(graph, 0);
    const auto bfs = gtt::BreadthFirstSearch(graph, 0);

    Check(dfs.order == std::vector<int>({0, 1, 3, 4, 2, 5}), "DFS order mismatch.");
    Check(bfs.order == std::vector<int>({0, 1, 2, 3, 4, 5}), "BFS order mismatch.");
    Check(bfs.parent == std::vector<int>({-1, 0, 0, 1, 1, 2}), "BFS parent mismatch.");
    Check(bfs.depth == std::vector<int>({0, 1, 1, 2, 2, 2}), "BFS depth mismatch.");
    Check(dfs.VisitedCount() == 6 && bfs.VisitedCount() == 6, "Visited count mismatch.");
}

void TestDisconnectedGraphAndCycle() {
    gtt::Graph graph(5);
    graph.AddEdge(0, 1);
    graph.AddEdge(1, 2);
    graph.AddEdge(2, 0); // Cycle in the first component.
    graph.AddEdge(3, 4); // Separate component.

    const auto dfs = gtt::DepthFirstSearch(graph, 0);
    const auto bfs = gtt::BreadthFirstSearch(graph, 0);
    Check(dfs.VisitedCount() == 3, "DFS should visit only the reachable component.");
    Check(bfs.VisitedCount() == 3, "BFS should visit only the reachable component.");
    Check(bfs.parent[3] == -1 && bfs.depth[3] == -1, "Unreachable vertex metadata should be -1.");
}

void TestInvalidInputs() {
    bool negativeCountThrown = false;
    try {
        gtt::Graph invalid(-1);
        (void)invalid;
    } catch (const std::invalid_argument&) {
        negativeCountThrown = true;
    }
    Check(negativeCountThrown, "Negative graph size should throw invalid_argument.");

    gtt::Graph empty(0);
    bool invalidStartThrown = false;
    try {
        (void)gtt::BreadthFirstSearch(empty, 0);
    } catch (const std::out_of_range&) {
        invalidStartThrown = true;
    }
    Check(invalidStartThrown, "Traversal on empty graph should reject start vertex.");
}

void TestErdosRenyiGenerator() {
    const auto first = gtt::generators::GenerateErdosRenyi(30, 0.25, 2026);
    const auto second = gtt::generators::GenerateErdosRenyi(30, 0.25, 2026);
    Check(first.VertexCount() == 30, "ER generator vertex count mismatch.");
    Check(first.EdgeCount() == second.EdgeCount(), "ER generator should be reproducible for the same seed.");
    for (int vertex = 0; vertex < first.VertexCount(); ++vertex) {
        Check(first.Neighbors(vertex) == second.Neighbors(vertex), "ER adjacency should be reproducible for the same seed.");
    }
}

void TestBarabasiAlbertGenerator() {
    constexpr int n = 40;
    constexpr int m0 = 4;
    constexpr int m = 2;
    const auto graph = gtt::generators::GenerateBarabasiAlbert(n, m0, m, 12345);

    const int expectedEdges = (m0 * (m0 - 1)) / 2 + (n - m0) * m;
    Check(graph.VertexCount() == n, "BA generator vertex count mismatch.");
    Check(graph.EdgeCount() == expectedEdges, "BA generator edge count mismatch.");
    Check(gtt::BreadthFirstSearch(graph, 0).VisitedCount() == n, "BA graph should be connected.");

    for (int vertex = 0; vertex < n; ++vertex) {
        const auto& neighbors = graph.Neighbors(vertex);
        std::set<int> unique(neighbors.begin(), neighbors.end());
        Check(unique.size() == neighbors.size(), "BA graph must not contain duplicate neighbors.");
        Check(unique.count(vertex) == 0, "BA graph must not contain self-loops.");
    }
}


void CheckSimpleUndirectedGraph(const gtt::Graph& graph,
                                const std::string& label) {
    int degreeSum = 0;

    for (int vertex = 0; vertex < graph.VertexCount(); ++vertex) {
        const auto& neighbors = graph.Neighbors(vertex);

        std::set<int> uniqueNeighbors(
            neighbors.begin(), neighbors.end());

        Check(uniqueNeighbors.size() == neighbors.size(),
              label + ": duplicate edge detected.");

        Check(uniqueNeighbors.count(vertex) == 0,
              label + ": self-loop detected.");

        degreeSum += static_cast<int>(neighbors.size());

        for (int neighbor : neighbors) {
            Check(graph.IsValidVertex(neighbor),
                  label + ": invalid neighbor.");

            const auto& reverse = graph.Neighbors(neighbor);

            Check(std::find(reverse.begin(), reverse.end(), vertex)
                      != reverse.end(),
                  label + ": adjacency is not symmetric.");
        }
    }

    Check(degreeSum == 2 * graph.EdgeCount(),
          label + ": sum of degrees must equal 2E.");
}

void TestGeneratorInvariantsOn1000Graphs() {
    constexpr int sampleCount = 1000;

    // Test 1000 Erdos-Renyi graphs.
    for (int i = 0; i < sampleCount; ++i) {
        const double p = 0.05 + 0.40 * (i % 20) / 19.0;

        const auto graph =
            gtt::generators::GenerateErdosRenyi(
                30, p, static_cast<std::uint32_t>(10000 + i));

        Check(graph.VertexCount() == 30,
              "ER: incorrect vertex count.");

        CheckSimpleUndirectedGraph(
            graph, "ER graph " + std::to_string(i));
    }

    // Test 1000 Barabasi-Albert graphs.
    for (int i = 0; i < sampleCount; ++i) {
        constexpr int n = 40;
        constexpr int m0 = 4;
        constexpr int m = 2;

        const auto graph =
            gtt::generators::GenerateBarabasiAlbert(
                n, m0, m, static_cast<std::uint32_t>(20000 + i));

        const int expectedEdges =
            m0 * (m0 - 1) / 2 + (n - m0) * m;

        Check(graph.VertexCount() == n,
              "BA: incorrect vertex count.");

        Check(graph.EdgeCount() == expectedEdges,
              "BA: incorrect edge count.");

        CheckSimpleUndirectedGraph(
            graph, "BA graph " + std::to_string(i));

        const auto bfs = gtt::BreadthFirstSearch(graph, 0);

        Check(bfs.VisitedCount() == n,
              "BA: graph must be connected.");
    }
}

} // namespace

int main() {
    
const std::vector<std::pair<std::string, void (*)()>> tests = {
    {"Graph basics", TestGraphBasics},
    {"Directed graph", TestDirectedGraph},
    {"DFS/BFS order and metadata", TestTraversalOrderAndMetadata},
    {"Disconnected graph and cycle", TestDisconnectedGraphAndCycle},
    {"Invalid inputs", TestInvalidInputs},
    {"Erdos-Renyi generator smoke test", TestErdosRenyiGenerator},
    {"Barabasi-Albert generator smoke test", TestBarabasiAlbertGenerator},
    {"Generator invariants on 1000 ER + 1000 BA graphs",TestGeneratorInvariantsOn1000Graphs}
};

    int failed = 0;
    for (const auto& test : tests) {
        try {
            test.second();
            std::cout << "[PASS] " << test.first << '\n';
        } catch (const std::exception& error) {
            ++failed;
            std::cerr << "[FAIL] " << test.first << ": " << error.what() << '\n';
        }
    }

    std::cout << "\n" << (tests.size() - static_cast<std::size_t>(failed))
              << "/" << tests.size() << " tests passed.\n";
    return failed == 0 ? 0 : 1;
}
