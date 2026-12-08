# Premium DSA Visualizer & Simulator

[![Open Live Website](https://img.shields.io/badge/🚀%20Open%20Live%20Website-suhaspatil1502.github.io%2FDSA--VISUALIZER-7B61FF?style=for-the-badge)](https://suhaspatil1502.github.io/DSA-VISUALIZER/)

### 👉 **[Click here to open the Live Interactive Website](https://suhaspatil1502.github.io/DSA-VISUALIZER/)**

An interactive **10-Module Data Structures & Algorithms (DSA) Visualizer** (**BAML24304**) featuring a modern creative agency dark-canvas UI/UX (`#0C0E15` / `#7B61FF`), dual-mode execution (**Instant Web Mode** on GitHub Pages + **Native C99 HTTP/1.1 Backend** locally), Web Audio tactile micro-feedback, and a multi-language Code Inspector (`C`, `C++`, `Python`, `JavaScript`).

---

## 📚 All 10 Interactive Lab Modules

| # | Module | Features & Visuals |
|---|---|---|
| **01** | **The Stack (LIFO)** | Core Operations (`Push`, `Pop`, `Peek`, `Overflow`/`Underflow` shakes), **Infix → Postfix** (Shunting-Yard), **Suffix Evaluation** (merge flash chamber), & **Euclidean GCD** recursion call stack |
| **02** | **Tower of Hanoi (TOH)** | 3 minimalist pegs, gradient violet disks ($3$–$6$), step-by-step playback, & optimal $2^n - 1$ auto-solver |
| **03** | **The Queue (FIFO)** | Horizontal track with left-entry `REAR`, right-exit `FRONT`, floating pointer badges, & overflow/underflow validation |
| **04** | **Singly Linked List (SLL)** | Data cards `[Data | Next •]` with hex memory addresses (`malloc`/`free` in C backend), insert head/tail/index, delete, search, & animated traversal |
| **05** | **Sparse Matrix** | Clickable 2D matrix grid paired with 3-Tuple Triplet array, space-savings meter, value search, & **Fast Transpose** |
| **06** | **Circular Singly Linked List (CSLL)** | Dynamic circular chain with SVG wrap-around `tail->next = HEAD` return loop & full-cycle traversal |
| **07** | **Graph Traversal (BFS & DFS)** | Interactive SVG graph canvas, live **Queue (BFS)** / **Stack (DFS)** frontier & visit order tapes, edge editor, & presets |
| **08** | **Binary Tree (BT)** | Level-order insertion, deepest-rightmost deletion, & animated **Inorder / Preorder / Postorder / Level-Order** traversals |
| **09** | **Binary Search Tree (BST)** | Path-animated search & insert, **3-case deletion** (0, 1, or 2 children), Min/Max highlight, & sorted Inorder check |
| **10** | **AVL Self-Balancing Tree** | Live Balance Factor (`BF = h(L) - h(R)`) badges on every node + automatic **LL, RR, LR, RL** rotations & demos |

---

## 🚀 Running Locally with the Native C99 Backend

When hosted on GitHub Pages, the app runs seamlessly in **Web Engine** mode directly in your browser.  
To run locally with the **compiled C99 HTTP/1.1 backend** (executing `malloc`/`free` pointers, Shunting-Yard, BFS/DFS, BST, and AVL rotations natively in C):

### Windows (MinGW GCC)
```powershell
gcc -O2 -Wall -Wextra -std=c99 backend/server.c backend/dsa_stack.c backend/dsa_queue_ll.c backend/dsa_sparse_csll.c backend/dsa_trees_graph.c -o backend/dsa_server.exe -lws2_32 -lm
.\backend\dsa_server.exe 3000
```

### Linux / macOS
```bash
make -C backend
./backend/dsa_server 3000
```

Then open **http://localhost:3000** — the top navbar indicator will automatically show **`● C BACKEND`**.
