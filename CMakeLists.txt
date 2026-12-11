cmake_minimum_required(VERSION 3.16)

project(GraphTraversalToolkit VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_library(gtt_core
    src/graph/Graph.cpp
    src/traversal/Traversal.cpp
    src/generators/RandomGraphGenerator.cpp
)

target_include_directories(gtt_core
    PUBLIC
        ${CMAKE_CURRENT_SOURCE_DIR}/include
)

add_executable(graph_traversal_toolkit
    src/app/main.cpp
)
target_link_libraries(graph_traversal_toolkit PRIVATE gtt_core)

include(CTest)
if(BUILD_TESTING)
    add_executable(graph_traversal_tests
        tests/unit/test_traversal.cpp
    )
    target_link_libraries(graph_traversal_tests PRIVATE gtt_core)
    add_test(NAME graph_traversal_tests COMMAND graph_traversal_tests)
endif()

if(MSVC)
    target_compile_options(gtt_core PRIVATE /W4 /permissive-)
    target_compile_options(graph_traversal_toolkit PRIVATE /W4 /permissive-)
    if(BUILD_TESTING)
        target_compile_options(graph_traversal_tests PRIVATE /W4 /permissive-)
    endif()
else()
    target_compile_options(gtt_core PRIVATE -Wall -Wextra -Wpedantic)
    target_compile_options(graph_traversal_toolkit PRIVATE -Wall -Wextra -Wpedantic)
    if(BUILD_TESTING)
        target_compile_options(graph_traversal_tests PRIVATE -Wall -Wextra -Wpedantic)
    endif()
endif()
