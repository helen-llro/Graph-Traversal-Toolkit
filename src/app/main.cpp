#include "graph/Graph.h"
#include "traversal/Traversal.h"

#include <iostream>
#include <string>
#include <vector>

namespace {

void PrintArray(const char* name, const std::vector<int>& values) {
    std::cout << "\"" << name << "\":[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i) std::cout << ',';
        std::cout << values[i];
    }
    std::cout << ']';
}

int RunApiMode() {
    // Input protocol: ALGORITHM V START DIRECTED E, followed by E pairs.
    std::string algorithm;
    int vertexCount = 0;
    int start = 0;
    int directed = 0;
    int edgeCount = 0;
    if (!(std::cin >> algorithm >> vertexCount >> start >> directed >> edgeCount)) {
        std::cerr << "Invalid request header.";
        return 2;
    }
    if (vertexCount <= 0 || edgeCount < 0 ||
        start < 0 || start >= vertexCount ||
        (directed != 0 && directed != 1) ||
        (algorithm != "DFS" && algorithm != "BFS")) {
        std::cerr << "Invalid graph or algorithm parameters.";
        return 2;
    }

    gtt::Graph graph(vertexCount, directed == 1);
    for (int i = 0; i < edgeCount; ++i) {
        int from = 0;
        int to = 0;
        if (!(std::cin >> from >> to)) {
            std::cerr << "Invalid edge data.";
            return 2;
        }
        if (!graph.AddEdge(from, to)) {
            std::cerr << "Invalid or duplicate edge: " << from << ' ' << to;
            return 2;
        }
    }

    std::string trailing;
    if (std::cin >> trailing) {
        std::cerr << "Unexpected trailing input data.";
        return 2;
    }

    const auto result = algorithm == "DFS"
        ? gtt::DepthFirstSearch(graph, start)
        : gtt::BreadthFirstSearch(graph, start);

    std::cout << '{';
    PrintArray("order", result.order);
    std::cout << ',';
    PrintArray("parent", result.parent);
    std::cout << ',';
    PrintArray("depth", result.depth);
    std::cout << ",\"visitedCount\":" << result.VisitedCount() << "}\n";
    std::cout.flush();
    return 0;
}

void PrintValues(const std::string& label, const std::vector<int>& values) {
    std::cout << label;
    for (const int value : values) std::cout << value << ' ';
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

int main(int argc, char* argv[]) {
    try {
        if (argc > 1 && std::string(argv[1]) == "--api") return RunApiMode();

        gtt::Graph graph(6);
        graph.AddEdge(0, 1);
        graph.AddEdge(0, 2);
        graph.AddEdge(1, 3);
        graph.AddEdge(1, 4);
        graph.AddEdge(2, 5);

        std::cout << "Graph Traversal Toolkit\n"
                  << "Vertices: " << graph.VertexCount() << '\n'
                  << "Edges: " << graph.EdgeCount() << '\n';
        PrintResult("Depth-First Search (DFS)", gtt::DepthFirstSearch(graph, 0));
        PrintResult("Breadth-First Search (BFS)", gtt::BreadthFirstSearch(graph, 0));
        return 0;
    } catch (const std::exception& error) {
        std::cerr << error.what();
        return 1;
    }
}
