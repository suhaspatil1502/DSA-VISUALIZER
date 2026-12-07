# Directive: Premium DSA Visualizer and Simulator (10 Lab Modules)

## 1. Goal & Overview
Build and maintain an interactive, production-grade Data Structures and Algorithms (DSA) visualizer covering all 10 BAML24304 Data Structures lab syllabus modules with a modern creative agency aesthetic (dark slate containers, soft light background, glowing purple `#7B61FF` accents, extreme border radius, pill navigation, and agency-style list controls) powered by a **native C99 HTTP/1.1 backend server**.

## 2. Architecture
- **Backend (`backend/`)**: Zero-dependency C99 HTTP/1.1 server (Winsock2 on Windows, POSIX sockets on Linux/macOS) serving static assets and executing all 10 DSA modules natively in compiled C:
  - `backend/dsa.h`: Structs (`Stack`, `Queue`, `LinkedList`, `SparseMatrix`, `CircularList`, `Graph`, `BinaryTree`, `BST`, `AVLTree`) and JSON serializer interfaces.
  - `backend/dsa_stack.c`: Stack (1.1), Shunting-Yard Infix-to-Postfix (1.2), Postfix Evaluation (1.3), Recursive Euclidean GCD (1.4), Tower of Hanoi (Module 2 / 1.5).
  - `backend/dsa_queue_ll.c`: Queue (Module 3) and Singly Linked List (Module 4) with real `malloc`/`free` heap pointers.
  - `backend/dsa_sparse_csll.c`: Sparse Matrix with Triplet representation & Fast Transpose (Module 5) and Circular Singly Linked List with `tail->next == head` (Module 6).
  - `backend/dsa_trees_graph.c`: Graph BFS & DFS Traversal (Module 7), Binary Tree (Module 8), Binary Search Tree (Module 9), and AVL Self-Balancing Tree with LL/RR/LR/RL rotations (Module 10).
  - `backend/server.c`: HTTP server, static file serving with path-traversal protection, and REST JSON API router (`/api/*`).
- **Frontend (`index.html`, `css/`, `js/`)**: Communicates with the C backend via `js/api.js` (displaying a live `● C BACKEND` status pill) with automatic client-side fallback if opened offline via `file://`.

## 3. REST API Endpoints (Native C)
- `GET  /api/health`
- **01 Stack**: `GET /api/stack`, `POST /api/stack/push`, `POST /api/stack/pop`, `GET /api/stack/peek`, `POST /api/stack/clear`, `POST /api/infix-to-postfix`, `POST /api/postfix-eval`, `POST /api/gcd`
- **02 TOH**: `POST /api/hanoi`
- **03 Queue**: `GET /api/queue`, `POST /api/queue/enqueue`, `POST /api/queue/dequeue`, `GET /api/queue/front`, `GET /api/queue/rear`, `POST /api/queue/clear`
- **04 SLL**: `GET /api/ll`, `POST /api/ll/insert-head`, `POST /api/ll/insert-tail`, `POST /api/ll/insert-at`, `POST /api/ll/delete-head`, `POST /api/ll/delete-tail`, `POST /api/ll/delete-value`, `GET /api/ll/traverse`, `POST /api/ll/search`, `POST /api/ll/reset`
- **05 Sparse**: `GET /api/sparse`, `POST /api/sparse/set`, `POST /api/sparse/transpose`, `POST /api/sparse/search`, `POST /api/sparse/preset`, `POST /api/sparse/clear`
- **06 CSLL**: `GET /api/csll`, `POST /api/csll/insert-head`, `POST /api/csll/insert-tail`, `POST /api/csll/insert-at`, `POST /api/csll/delete-head`, `POST /api/csll/delete-tail`, `POST /api/csll/delete-value`, `GET /api/csll/traverse`, `POST /api/csll/search`, `POST /api/csll/reset`
- **07 Traversal (BFS/DFS)**: `GET /api/graph`, `POST /api/graph/edge`, `POST /api/graph/preset`, `POST /api/graph/bfs`, `POST /api/graph/dfs`
- **08 BT**: `GET /api/bt`, `POST /api/bt/insert`, `POST /api/bt/delete`, `POST /api/bt/traverse`, `POST /api/bt/reset`, `POST /api/bt/clear`
- **09 BST**: `GET /api/bst`, `POST /api/bst/insert`, `POST /api/bst/search`, `POST /api/bst/delete`, `POST /api/bst/traverse`, `GET /api/bst/minmax`, `POST /api/bst/reset`, `POST /api/bst/clear`
- **10 AVL**: `GET /api/avl`, `POST /api/avl/insert`, `POST /api/avl/delete`, `POST /api/avl/search`, `POST /api/avl/traverse`, `POST /api/avl/reset`, `POST /api/avl/clear`

## 4. Build, Run & Test Commands
- **Build C Backend (Windows MinGW)**:
  ```powershell
  gcc -O2 -Wall -Wextra -std=c99 backend/server.c backend/dsa_stack.c backend/dsa_queue_ll.c backend/dsa_sparse_csll.c backend/dsa_trees_graph.c -o backend/dsa_server.exe -lws2_32 -lm
  ```
  Or run `.\execution\build_c.ps1 -Run` (or `make -C backend` on Linux/macOS).
- **Run C Backend Server**:
  ```powershell
  .\backend\dsa_server.exe 3000
  ```
  Then open `http://localhost:3000`.
- **Run Integration Tests**:
  ```powershell
  node execution/test_c_backend.js
  ```

## 5. Known Environment Notes
- On Windows with `C:\MinGW\bin\gcc.exe` (MinGW.org GCC 6.3.0 32-bit), compile with `-lws2_32 -lm` and run outside restricted sandbox contexts if DLL relocation errors occur.
