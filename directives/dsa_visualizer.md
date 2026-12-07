# Directive: Premium DSA Visualizer and Simulator

## 1. Goal & Overview
Build and maintain an interactive, production-grade Data Structures and Algorithms (DSA) visualizer featuring a modern creative agency aesthetic (dark slate containers, soft light background, glowing purple `#7B61FF` accents, extreme border radius, pill navigation, and agency-style list controls) powered by a **native C99 HTTP/1.1 backend server**.

## 2. Architecture
- **Backend (`backend/`)**: Zero-dependency C99 HTTP/1.1 server (Winsock2 on Windows, POSIX sockets on Linux/macOS) serving static assets and executing all DSA operations natively in compiled C:
  - `backend/dsa.h`: Data structures (`Stack`, `Queue`, `LinkedList`) and JSON serializer interfaces.
  - `backend/dsa_stack.c`: Stack (1.1), Shunting-Yard Infix-to-Postfix (1.2), Postfix Evaluation (1.3), Recursive Euclidean GCD (1.4), Recursive Tower of Hanoi (1.5).
  - `backend/dsa_queue_ll.c`: Queue (2) and Singly Linked List (3) with real `malloc`/`free` heap pointers.
  - `backend/server.c`: HTTP server, static file serving with path-traversal protection, and REST JSON API router (`/api/*`).
- **Frontend (`index.html`, `css/`, `js/`)**: Communicates with the C backend via `js/api.js` (displaying a live `● C BACKEND` status pill) with automatic client-side fallback if opened offline via `file://`.

## 3. REST API Endpoints (Native C)
- `GET  /api/health`
- **Stack (1.1)**: `GET /api/stack`, `POST /api/stack/push`, `POST /api/stack/pop`, `GET /api/stack/peek`, `POST /api/stack/clear`
- **Infix -> Postfix (1.2)**: `POST /api/infix-to-postfix`
- **Postfix Evaluation (1.3)**: `POST /api/postfix-eval`
- **Euclidean GCD (1.4)**: `POST /api/gcd`
- **Tower of Hanoi (1.5)**: `POST /api/hanoi`
- **Queue (2)**: `GET /api/queue`, `POST /api/queue/enqueue`, `POST /api/queue/dequeue`, `GET /api/queue/front`, `GET /api/queue/rear`, `POST /api/queue/clear`
- **Singly Linked List (3)**: `GET /api/ll`, `POST /api/ll/insert-head`, `POST /api/ll/insert-tail`, `POST /api/ll/insert-at`, `POST /api/ll/delete-head`, `POST /api/ll/delete-tail`, `POST /api/ll/delete-value`, `GET /api/ll/traverse`, `POST /api/ll/search`, `POST /api/ll/reset`

## 4. Build, Run & Test Commands
- **Build C Backend (Windows MinGW)**:
  ```powershell
  gcc -O2 -Wall -Wextra -std=c99 backend/server.c backend/dsa_stack.c backend/dsa_queue_ll.c -o backend/dsa_server.exe -lws2_32 -lm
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
