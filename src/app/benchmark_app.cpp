#include "generators/RandomGraphGenerator.h"
#include "graph/Graph.h"
#include "traversal/Traversal.h"

#include <algorithm>
#include <iostream>
#include <queue>
#include <string>
#include <vector>

struct BfsMetrics
{
    int maxFrontier = 0;
    int maxDepth = 0;
    int visited = 0;
};

BfsMetrics MeasureBfs(const gtt::Graph &graph, int start)
{
    const int n = graph.VertexCount();
    std::vector<bool> visited(n, false);
    std::vector<int> depth(n, -1);
    std::queue<int> q;

    visited[start] = true;
    depth[start] = 0;
    q.push(start);

    BfsMetrics m;
    m.maxFrontier = 1;

    while (!q.empty())
    {
        m.maxFrontier = std::max(m.maxFrontier, static_cast<int>(q.size()));
        int u = q.front();
        q.pop();
        ++m.visited;
        m.maxDepth = std::max(m.maxDepth, depth[u]);

        for (int v : graph.Neighbors(u))
        {
            if (!visited[v])
            {
                visited[v] = true;
                depth[v] = depth[u] + 1;
                q.push(v);
            }
        }
    }
    return m;
}

int MaxDepth(const gtt::TraversalResult &r)
{
    int d = 0;
    for (int x : r.depth)
        d = std::max(d, x);
    return d;
}

void PrintShortestPath(const gtt::Graph &g, int s, int t, const std::vector<std::string> &names)
{
    auto bfs = gtt::BreadthFirstSearch(g, s);
    if (bfs.depth[t] == -1)
    {
        std::cout << "No path from " << names[s] << " to " << names[t] << '\n';
        return;
    }
    std::vector<int> path;
    for (int cur = t; cur != -1; cur = bfs.parent[cur])
        path.push_back(cur);
    std::reverse(path.begin(), path.end());

    std::cout << "Shortest path (" << names[s] << " -> " << names[t] << ", dist=" << bfs.depth[t] << "): ";
    for (std::size_t i = 0; i < path.size(); ++i)
    {
        if (i)
            std::cout << " -> ";
        std::cout << names[path[i]];
    }
    std::cout << '\n';
}

int main()
{
    std::cout << "=== 1. BFS FRONTIER & TREE HEIGHT INVARIANT ===\n";
    auto er = gtt::generators::GenerateErdosRenyi(200, 0.05, 2026);
    auto erBfs = MeasureBfs(er, 0);
    auto erDfs = gtt::DepthFirstSearch(er, 0);
    std::cout << "[ER n=200, p=0.05, seed=2026] E=" << er.EdgeCount()
              << " | visited=" << erBfs.visited
              << " | maxFrontier=" << erBfs.maxFrontier
              << " | bfsHeight=" << erBfs.maxDepth
              << " | dfsHeight=" << MaxDepth(erDfs) << '\n';

    auto ba = gtt::generators::GenerateBarabasiAlbert(200, 4, 3, 12345);
    auto baBfs = MeasureBfs(ba, 0);
    auto baDfs = gtt::DepthFirstSearch(ba, 0);
    std::cout << "[BA n=200, m0=4, m=3, seed=12345] E=" << ba.EdgeCount()
              << " | visited=" << baBfs.visited
              << " | maxFrontier=" << baBfs.maxFrontier
              << " | bfsHeight=" << baBfs.maxDepth
              << " | dfsHeight=" << MaxDepth(baDfs) << '\n';

    std::cout << "\n=== 2. REAL-WORLD APPLICATION: SOCIAL NETWORK SHORTEST PATH ===\n";
    // Data: self-constructed 8-person friendship network
    std::vector<std::string> people = {"Thao", "Thanh", "An", "Binh", "Chi", "Dung", "Em", "Phuc"};
    gtt::Graph social(static_cast<int>(people.size()));
    social.AddEdge(0, 1);
    social.AddEdge(0, 2);
    social.AddEdge(1, 3);
    social.AddEdge(2, 4);
    social.AddEdge(3, 5);
    social.AddEdge(4, 5);
    social.AddEdge(5, 6);
    social.AddEdge(6, 7);
    PrintShortestPath(social, 0, 7, people);
    return 0;
}