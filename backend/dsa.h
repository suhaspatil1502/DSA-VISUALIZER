#ifndef DSA_H
#define DSA_H

#include <stddef.h>

/* =========================================================================
 * Dynamic String Builder (Safe JSON serialization in pure C)
 * ========================================================================= */
typedef struct {
    char *data;
    size_t len;
    size_t cap;
} StrBuf;

void sb_init(StrBuf *sb, size_t initial_cap);
void sb_free(StrBuf *sb);
void sb_append(StrBuf *sb, const char *str);
void sb_appendf(StrBuf *sb, const char *fmt, ...);
void sb_append_json_str(StrBuf *sb, const char *str);

/* =========================================================================
 * Module 1 & 2: Core Stack (LIFO), Applications & Tower of Hanoi
 * ========================================================================= */
#define STACK_MAX_CAPACITY 6

typedef struct {
    int items[STACK_MAX_CAPACITY];
    int top; /* -1 when empty */
} Stack;

void stack_init(Stack *s);
int  stack_push(Stack *s, int val);
int  stack_pop(Stack *s, int *out_val);
int  stack_peek(const Stack *s, int *out_val);
void stack_clear(Stack *s);
void stack_to_json(const Stack *s, StrBuf *sb, int ok, const char *error,
                   int has_val, int val, const char *action);

void infix_to_postfix_json(const char *expr, StrBuf *sb);
void postfix_eval_json(const char *expr, StrBuf *sb);
void gcd_steps_json(int a, int b, StrBuf *sb);
void hanoi_moves_json(int n, StrBuf *sb);

/* =========================================================================
 * Module 3: The Queue (FIFO)
 * ========================================================================= */
#define QUEUE_MAX_CAPACITY 7

typedef struct {
    int items[QUEUE_MAX_CAPACITY]; /* index 0 = REAR, count-1 = FRONT */
    int count;
} Queue;

void queue_init(Queue *q);
int  queue_enqueue(Queue *q, int val);
int  queue_dequeue(Queue *q, int *out_val);
int  queue_peek_front(const Queue *q, int *out_val);
int  queue_peek_rear(const Queue *q, int *out_val);
void queue_clear(Queue *q);
void queue_to_json(const Queue *q, StrBuf *sb, int ok, const char *error,
                   int has_val, int val, const char *action);

/* =========================================================================
 * Module 4: Singly Linked List (SLL - Real malloc/free)
 * ========================================================================= */
#define LL_MAX_NODES 6

typedef struct LLNode {
    int data;
    struct LLNode *next;
} LLNode;

typedef struct {
    LLNode *head;
    int length;
} LinkedList;

void ll_init(LinkedList *ll);
void ll_seed_default(LinkedList *ll);
void ll_clear(LinkedList *ll);
int  ll_insert_head(LinkedList *ll, int val, char *out_addr, size_t addr_sz);
int  ll_insert_tail(LinkedList *ll, int val, char *out_addr, size_t addr_sz);
int  ll_insert_at(LinkedList *ll, int val, int index, char *out_addr, size_t addr_sz);
int  ll_delete_head(LinkedList *ll, int *out_val);
int  ll_delete_tail(LinkedList *ll, int *out_val);
int  ll_delete_value(LinkedList *ll, int val, int *out_index);
int  ll_search(const LinkedList *ll, int val, int *out_index, char *out_addr, size_t addr_sz);
void ll_to_json(const LinkedList *ll, StrBuf *sb, int ok, const char *error,
                const char *action, int extra_val, int extra_idx, const char *extra_addr);

/* =========================================================================
 * Module 5: Sparse Matrix (Triplet Representation + Fast Transpose)
 * ========================================================================= */
#define SPARSE_MAX_DIM 6

typedef struct {
    int row;
    int col;
    int val;
} SparseTriplet;

typedef struct {
    int rows;
    int cols;
    int grid[SPARSE_MAX_DIM][SPARSE_MAX_DIM];
} SparseMatrix;

void sparse_init(SparseMatrix *sm);
void sparse_load_preset(SparseMatrix *sm, int preset_id);
void sparse_clear(SparseMatrix *sm);
int  sparse_set(SparseMatrix *sm, int r, int c, int val);
void sparse_fast_transpose(SparseMatrix *sm);
void sparse_to_json(const SparseMatrix *sm, StrBuf *sb, int ok, const char *action,
                    const char *message, int search_val, int has_search);

/* =========================================================================
 * Module 6: Circular Singly Linked List (CSLL - Real malloc/free)
 * ========================================================================= */
#define CSLL_MAX_NODES 6

typedef struct CSLLNode {
    int data;
    struct CSLLNode *next;
} CSLLNode;

typedef struct {
    CSLLNode *head;
    CSLLNode *tail;
    int length;
} CircularList;

void csll_init(CircularList *cl);
void csll_seed_default(CircularList *cl);
void csll_clear(CircularList *cl);
int  csll_insert_head(CircularList *cl, int val, char *out_addr, size_t addr_sz);
int  csll_insert_tail(CircularList *cl, int val, char *out_addr, size_t addr_sz);
int  csll_insert_at(CircularList *cl, int val, int index, char *out_addr, size_t addr_sz);
int  csll_delete_head(CircularList *cl, int *out_val);
int  csll_delete_tail(CircularList *cl, int *out_val);
int  csll_delete_value(CircularList *cl, int val, int *out_index);
int  csll_search(const CircularList *cl, int val, int *out_index, char *out_addr, size_t addr_sz);
void csll_to_json(const CircularList *cl, StrBuf *sb, int ok, const char *error,
                  const char *action, int extra_val, int extra_idx, const char *extra_addr);

/* =========================================================================
 * Module 7: Graph Traversal (BFS & DFS)
 * ========================================================================= */
#define GRAPH_MAX_NODES 8

typedef struct {
    int n;
    char labels[GRAPH_MAX_NODES][8];
    int adj[GRAPH_MAX_NODES][GRAPH_MAX_NODES];
} Graph;

void graph_init(Graph *g);
void graph_load_preset(Graph *g, int preset_id);
int  graph_toggle_edge(Graph *g, int u, int v, int add);
void graph_to_json(const Graph *g, StrBuf *sb, int ok, const char *action, const char *message);
void graph_bfs_json(const Graph *g, int start, StrBuf *sb);
void graph_dfs_json(const Graph *g, int start, StrBuf *sb);

/* =========================================================================
 * Modules 8, 9, 10: Binary Tree (BT), BST, and AVL Self-Balancing Tree
 * ========================================================================= */
#define TREE_MAX_NODES 15

typedef struct TreeNode {
    int data;
    int height;
    struct TreeNode *left;
    struct TreeNode *right;
} TreeNode;

typedef struct {
    TreeNode *root;
    int count;
} BinaryTree;

void bt_init(BinaryTree *bt);
void bt_seed_default(BinaryTree *bt);
void bt_clear(BinaryTree *bt);
int  bt_insert(BinaryTree *bt, int val);
int  bt_delete(BinaryTree *bt, int val);
void bt_to_json(const BinaryTree *bt, StrBuf *sb, int ok, const char *error,
                const char *action, const char *message);
void bt_traverse_json(const BinaryTree *bt, const char *order, StrBuf *sb);

typedef struct {
    TreeNode *root;
    int count;
} BST;

void bst_init(BST *bst);
void bst_seed_default(BST *bst);
void bst_clear(BST *bst);
void bst_insert_json(BST *bst, int val, StrBuf *sb);
void bst_search_json(const BST *bst, int val, StrBuf *sb);
void bst_delete_json(BST *bst, int val, StrBuf *sb);
void bst_minmax_json(const BST *bst, StrBuf *sb);
void bst_to_json(const BST *bst, StrBuf *sb, int ok, const char *error,
                 const char *action, const char *message);
void bst_traverse_json(const BST *bst, const char *order, StrBuf *sb);

typedef struct {
    TreeNode *root;
    int count;
} AVLTree;

void avl_init(AVLTree *avl);
void avl_seed_default(AVLTree *avl);
void avl_clear(AVLTree *avl);
void avl_insert_json(AVLTree *avl, int val, StrBuf *sb);
void avl_delete_json(AVLTree *avl, int val, StrBuf *sb);
void avl_search_json(const AVLTree *avl, int val, StrBuf *sb);
void avl_to_json(const AVLTree *avl, StrBuf *sb, int ok, const char *error,
                 const char *action, const char *rotation, int pivot, const char *message);
void avl_traverse_json(const AVLTree *avl, const char *order, StrBuf *sb);

#endif /* DSA_H */
