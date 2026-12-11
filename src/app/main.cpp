#include "graph/Graph.h"
#include "traversal/Traversal.h"

#include <iostream>
#include <string>
#include <vector>

namespace {

void PrintValues(const std::string& label, const std::vector<int>& values) {
    std::cout << label;
    for (const int value : values) {
        std::cout << value << ' ';
    }
    std::cout << '\n';
}

void PrintResult(const std::string& title, const gtt::TraversalResult& result) {
    std::cout << "\n" << title << '\n';
    PrintValues("Order:  ", result.order);
    PrintValues("Parent: ", result.parent);
    PrintValues("Depth:  ", result.depth);
    std::cout << "Visited: " << result.VisitedCount() << '\n';
}

} // namespace

int main() {
    gtt::Graph graph(6);
    graph.AddEdge(0, 1);
    graph.AddEdge(0, 2);
    graph.AddEdge(1, 3);
    graph.AddEdge(1, 4);
    graph.AddEdge(2, 5);

    std::cout << "Graph Traversal Toolkit\n"
              << "Vertices: " << graph.VertexCount() << '\n'
              << "Edges: " << graph.EdgeCount() << '\n';

    const auto dfs = gtt::DepthFirstSearch(graph, 0);
    const auto bfs = gtt::BreadthFirstSearch(graph, 0);
    PrintResult("Depth-First Search (DFS)", dfs);
    PrintResult("Breadth-First Search (BFS)", bfs);
    return 0;
}
