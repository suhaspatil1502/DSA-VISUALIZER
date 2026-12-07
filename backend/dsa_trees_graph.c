#include "dsa.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

/* =========================================================================
 * Module 7: Graph Traversal (BFS & DFS)
 * ========================================================================= */
void graph_init(Graph *g) {
    graph_load_preset(g, 1);
}

static void graph_clear_edges(Graph *g) {
    for (int i = 0; i < GRAPH_MAX_NODES; i++) {
        for (int j = 0; j < GRAPH_MAX_NODES; j++) {
            g->adj[i][j] = 0;
        }
    }
}

static void graph_add_undirected(Graph *g, int u, int v) {
    if (u >= 0 && u < g->n && v >= 0 && v < g->n && u != v) {
        g->adj[u][v] = 1;
        g->adj[v][u] = 1;
    }
}

void graph_load_preset(Graph *g, int preset_id) {
    graph_clear_edges(g);
    if (preset_id == 2) {
        g->n = 6;
        for (int i = 0; i < g->n; i++) {
            snprintf(g->labels[i], sizeof(g->labels[i]), "%c", 'A' + i);
        }
        graph_add_undirected(g, 0, 1);
        graph_add_undirected(g, 0, 2);
        graph_add_undirected(g, 1, 2);
        graph_add_undirected(g, 1, 3);
        graph_add_undirected(g, 2, 4);
        graph_add_undirected(g, 3, 5);
        graph_add_undirected(g, 4, 5);
    } else {
        g->n = 7;
        for (int i = 0; i < g->n; i++) {
            snprintf(g->labels[i], sizeof(g->labels[i]), "%c", 'A' + i);
        }
        graph_add_undirected(g, 0, 1);
        graph_add_undirected(g, 0, 2);
        graph_add_undirected(g, 1, 3);
        graph_add_undirected(g, 1, 4);
        graph_add_undirected(g, 2, 5);
        graph_add_undirected(g, 2, 6);
        graph_add_undirected(g, 3, 4);
        graph_add_undirected(g, 4, 5);
    }
}

int graph_toggle_edge(Graph *g, int u, int v, int add) {
    if (u < 0 || u >= g->n || v < 0 || v >= g->n || u == v) return 0;
    g->adj[u][v] = add ? 1 : 0;
    g->adj[v][u] = add ? 1 : 0;
    return 1;
}

void graph_to_json(const Graph *g, StrBuf *sb, int ok, const char *action, const char *message) {
    int edge_count = 0;
    for (int i = 0; i < g->n; i++) {
        for (int j = i + 1; j < g->n; j++) {
            if (g->adj[i][j]) edge_count++;
        }
    }

    sb_append(sb, "{\"ok\":");
    sb_append(sb, ok ? "true" : "false");
    sb_append(sb, ",\"backend\":\"C\"");
    if (action) {
        sb_append(sb, ",\"action\":");
        sb_append_json_str(sb, action);
    }
    if (message) {
        sb_append(sb, ",\"message\":");
        sb_append_json_str(sb, message);
    }
    sb_appendf(sb, ",\"vertexCount\":%d,\"edgeCount\":%d,\"labels\":[", g->n, edge_count);
    for (int i = 0; i < g->n; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_append_json_str(sb, g->labels[i]);
    }
    sb_append(sb, "],\"edges\":[");
    int first = 1;
    for (int i = 0; i < g->n; i++) {
        for (int j = i + 1; j < g->n; j++) {
            if (g->adj[i][j]) {
                if (!first) sb_append(sb, ",");
                first = 0;
                sb_appendf(sb, "[%d,%d]", i, j);
            }
        }
    }
    sb_append(sb, "]}");
}

static void append_int_array_json(StrBuf *sb, const int *arr, int len) {
    sb_append(sb, "[");
    for (int i = 0; i < len; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_appendf(sb, "%d", arr[i]);
    }
    sb_append(sb, "]");
}

static void append_graph_step(StrBuf *sb, int *step_count, int current,
                              const int *visited_flags, int n,
                              const int *frontier, int frontier_len,
                              const int *order, int order_len,
                              int edge_u, int edge_v, const char *narration) {
    if (*step_count > 0) sb_append(sb, ",");
    (*step_count)++;

    sb_appendf(sb, "{\"current\":%d,\"visited\":[", current);
    int vfirst = 1;
    for (int i = 0; i < n; i++) {
        if (visited_flags[i]) {
            if (!vfirst) sb_append(sb, ",");
            vfirst = 0;
            sb_appendf(sb, "%d", i);
        }
    }
    sb_append(sb, "],\"frontier\":");
    append_int_array_json(sb, frontier, frontier_len);
    sb_append(sb, ",\"order\":");
    append_int_array_json(sb, order, order_len);
    sb_append(sb, ",\"activeEdge\":");
    if (edge_u >= 0 && edge_v >= 0) sb_appendf(sb, "[%d,%d]", edge_u, edge_v);
    else sb_append(sb, "null");
    sb_append(sb, ",\"narration\":");
    sb_append_json_str(sb, narration);
    sb_append(sb, "}");
}

void graph_bfs_json(const Graph *g, int start, StrBuf *sb) {
    if (start < 0 || start >= g->n) start = 0;

    int visited[GRAPH_MAX_NODES] = {0};
    int queue[64];
    int q_front = 0, q_rear = 0;
    int order[GRAPH_MAX_NODES];
    int order_len = 0;
    int step_count = 0;
    char narr[512];

    sb_appendf(sb, "{\"ok\":true,\"backend\":\"C\",\"algorithm\":\"BFS\",\"start\":%d,\"steps\":[", start);

    visited[start] = 1;
    queue[q_rear++] = start;
    snprintf(narr, sizeof(narr),
             "BFS initialized in C at vertex <strong>%s</strong>. Marked visited and enqueued into Queue.",
             g->labels[start]);
    append_graph_step(sb, &step_count, start, visited, g->n,
                      queue + q_front, q_rear - q_front, order, order_len, -1, -1, narr);

    while (q_front < q_rear) {
        int u = queue[q_front++];
        order[order_len++] = u;
        snprintf(narr, sizeof(narr),
                 "Dequeued <strong>%s</strong> from front of BFS Queue. Scanning adjacent vertices.",
                 g->labels[u]);
        append_graph_step(sb, &step_count, u, visited, g->n,
                          queue + q_front, q_rear - q_front, order, order_len, -1, -1, narr);

        for (int v = 0; v < g->n; v++) {
            if (g->adj[u][v] && !visited[v]) {
                visited[v] = 1;
                queue[q_rear++] = v;
                snprintf(narr, sizeof(narr),
                         "Discovered unvisited neighbor <strong>%s</strong> via edge (%s-%s). Enqueued.",
                         g->labels[v], g->labels[u], g->labels[v]);
                append_graph_step(sb, &step_count, u, visited, g->n,
                                  queue + q_front, q_rear - q_front, order, order_len, u, v, narr);
            }
        }
    }

    snprintf(narr, sizeof(narr), "BFS traversal complete in C! Queue is empty.");
    append_graph_step(sb, &step_count, -1, visited, g->n,
                      queue + q_front, 0, order, order_len, -1, -1, narr);

    sb_append(sb, "],\"order\":");
    append_int_array_json(sb, order, order_len);
    sb_append(sb, "}");
}

void graph_dfs_json(const Graph *g, int start, StrBuf *sb) {
    if (start < 0 || start >= g->n) start = 0;

    int visited[GRAPH_MAX_NODES] = {0};
    int stack[64];
    int top = 0;
    int order[GRAPH_MAX_NODES];
    int order_len = 0;
    int step_count = 0;
    char narr[512];

    sb_appendf(sb, "{\"ok\":true,\"backend\":\"C\",\"algorithm\":\"DFS\",\"start\":%d,\"steps\":[", start);

    stack[top++] = start;
    snprintf(narr, sizeof(narr),
             "DFS initialized in C at vertex <strong>%s</strong>. Pushed onto explicit C Stack.",
             g->labels[start]);
    append_graph_step(sb, &step_count, start, visited, g->n,
                      stack, top, order, order_len, -1, -1, narr);

    while (top > 0) {
        int u = stack[--top];
        if (visited[u]) continue;

        visited[u] = 1;
        order[order_len++] = u;
        snprintf(narr, sizeof(narr),
                 "Popped and visited <strong>%s</strong> from DFS Stack. Pushing unvisited neighbors.",
                 g->labels[u]);
        append_graph_step(sb, &step_count, u, visited, g->n,
                          stack, top, order, order_len, -1, -1, narr);

        /* Push neighbors in reverse alphabetical order so lowest letter pops first */
        for (int v = g->n - 1; v >= 0; v--) {
            if (g->adj[u][v] && !visited[v]) {
                stack[top++] = v;
                snprintf(narr, sizeof(narr),
                         "Pushed neighbor <strong>%s</strong> along edge (%s-%s) onto DFS Stack.",
                         g->labels[v], g->labels[u], g->labels[v]);
                append_graph_step(sb, &step_count, u, visited, g->n,
                                  stack, top, order, order_len, u, v, narr);
            }
        }
    }

    snprintf(narr, sizeof(narr), "DFS traversal complete in C! Stack is empty.");
    append_graph_step(sb, &step_count, -1, visited, g->n,
                      stack, 0, order, order_len, -1, -1, narr);

    sb_append(sb, "],\"order\":");
    append_int_array_json(sb, order, order_len);
    sb_append(sb, "}");
}

/* =========================================================================
 * Shared Binary Tree Utilities (BT, BST, AVL)
 * ========================================================================= */
static void tree_format_addr(const void *ptr, char *buf, size_t sz) {
    if (!buf || sz == 0) return;
    if (!ptr) {
        snprintf(buf, sz, "NULL");
        return;
    }
    uintptr_t raw = (uintptr_t)ptr;
    snprintf(buf, sz, "0x%04X", (unsigned int)(raw & 0xFFFFU));
}

static TreeNode *tree_create_node(int val) {
    TreeNode *node = (TreeNode *)malloc(sizeof(TreeNode));
    if (!node) return NULL;
    node->data = val;
    node->height = 1;
    node->left = NULL;
    node->right = NULL;
    return node;
}

static void tree_free_all(TreeNode *node) {
    if (!node) return;
    tree_free_all(node->left);
    tree_free_all(node->right);
    free(node);
}

static int tree_height(const TreeNode *node) {
    if (!node) return 0;
    int lh = tree_height(node->left);
    int rh = tree_height(node->right);
    return (lh > rh ? lh : rh) + 1;
}

static int tree_leaf_count(const TreeNode *node) {
    if (!node) return 0;
    if (!node->left && !node->right) return 1;
    return tree_leaf_count(node->left) + tree_leaf_count(node->right);
}

static void tree_node_to_json(const TreeNode *node, StrBuf *sb) {
    if (!node) {
        sb_append(sb, "null");
        return;
    }
    int lh = tree_height(node->left);
    int rh = tree_height(node->right);
    int bf = lh - rh;
    int h = (lh > rh ? lh : rh) + 1;
    char addr_buf[32];
    tree_format_addr(node, addr_buf, sizeof(addr_buf));

    sb_appendf(sb, "{\"data\":%d,\"height\":%d,\"bf\":%d,\"addr\":", node->data, h, bf);
    sb_append_json_str(sb, addr_buf);
    sb_append(sb, ",\"left\":");
    tree_node_to_json(node->left, sb);
    sb_append(sb, ",\"right\":");
    tree_node_to_json(node->right, sb);
    sb_append(sb, "}");
}

typedef struct {
    int values[64];
    char addrs[64][32];
    int len;
} TreeSeq;

static void seq_push(TreeSeq *seq, const TreeNode *node) {
    if (!node || seq->len >= 64) return;
    seq->values[seq->len] = node->data;
    tree_format_addr(node, seq->addrs[seq->len], sizeof(seq->addrs[seq->len]));
    seq->len++;
}

static void trav_inorder(const TreeNode *node, TreeSeq *seq) {
    if (!node) return;
    trav_inorder(node->left, seq);
    seq_push(seq, node);
    trav_inorder(node->right, seq);
}

static void trav_preorder(const TreeNode *node, TreeSeq *seq) {
    if (!node) return;
    seq_push(seq, node);
    trav_preorder(node->left, seq);
    trav_preorder(node->right, seq);
}

static void trav_postorder(const TreeNode *node, TreeSeq *seq) {
    if (!node) return;
    trav_postorder(node->left, seq);
    trav_postorder(node->right, seq);
    seq_push(seq, node);
}

static void trav_levelorder(const TreeNode *root, TreeSeq *seq) {
    if (!root) return;
    const TreeNode *q[64];
    int f = 0, r = 0;
    q[r++] = root;
    while (f < r) {
        const TreeNode *curr = q[f++];
        seq_push(seq, curr);
        if (curr->left && r < 64) q[r++] = curr->left;
        if (curr->right && r < 64) q[r++] = curr->right;
    }
}

static void tree_emit_traversal_json(const TreeNode *root, const char *order, StrBuf *sb) {
    TreeSeq seq;
    seq.len = 0;
    const char *ord = (order && order[0]) ? order : "inorder";

    if (strcmp(ord, "preorder") == 0) trav_preorder(root, &seq);
    else if (strcmp(ord, "postorder") == 0) trav_postorder(root, &seq);
    else if (strcmp(ord, "levelorder") == 0) trav_levelorder(root, &seq);
    else {
        ord = "inorder";
        trav_inorder(root, &seq);
    }

    sb_append(sb, "{\"ok\":true,\"backend\":\"C\",\"order\":");
    sb_append_json_str(sb, ord);
    sb_append(sb, ",\"sequence\":[");
    for (int i = 0; i < seq.len; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_appendf(sb, "%d", seq.values[i]);
    }
    sb_append(sb, "],\"steps\":[");
    for (int i = 0; i < seq.len; i++) {
        if (i > 0) sb_append(sb, ",");
        char narr[256];
        snprintf(narr, sizeof(narr),
                 "%s step [%d/%d]: Visiting node <strong>%d</strong> (%s).",
                 ord, i + 1, seq.len, seq.values[i], seq.addrs[i]);
        sb_appendf(sb, "{\"value\":%d,\"addr\":", seq.values[i]);
        sb_append_json_str(sb, seq.addrs[i]);
        sb_append(sb, ",\"narration\":");
        sb_append_json_str(sb, narr);
        sb_append(sb, "}");
    }
    sb_append(sb, "]}");
}

/* =========================================================================
 * Module 8: Binary Tree (BT - Level-Order Insertion & Deepest Replacement)
 * ========================================================================= */
void bt_init(BinaryTree *bt) {
    bt->root = NULL;
    bt->count = 0;
}

void bt_clear(BinaryTree *bt) {
    tree_free_all(bt->root);
    bt->root = NULL;
    bt->count = 0;
}

void bt_seed_default(BinaryTree *bt) {
    bt_clear(bt);
    int vals[] = {10, 20, 30, 40, 50, 60, 70};
    for (int i = 0; i < 7; i++) {
        bt_insert(bt, vals[i]);
    }
}

int bt_insert(BinaryTree *bt, int val) {
    if (bt->count >= TREE_MAX_NODES) return 0;
    TreeNode *node = tree_create_node(val);
    if (!node) return 0;

    if (!bt->root) {
        bt->root = node;
        bt->count = 1;
        return 1;
    }

    TreeNode *q[64];
    int f = 0, r = 0;
    q[r++] = bt->root;
    while (f < r) {
        TreeNode *curr = q[f++];
        if (!curr->left) {
            curr->left = node;
            bt->count++;
            return 1;
        }
        q[r++] = curr->left;
        if (!curr->right) {
            curr->right = node;
            bt->count++;
            return 1;
        }
        q[r++] = curr->right;
    }
    free(node);
    return 0;
}

int bt_delete(BinaryTree *bt, int val) {
    if (!bt->root) return -1; /* Empty */
    if (!bt->root->left && !bt->root->right) {
        if (bt->root->data == val) {
            free(bt->root);
            bt->root = NULL;
            bt->count = 0;
            return 1;
        }
        return 0;
    }

    TreeNode *q[64];
    TreeNode *parent_q[64];
    int f = 0, r = 0;
    q[r] = bt->root;
    parent_q[r] = NULL;
    r++;

    TreeNode *target = NULL;
    TreeNode *deepest = NULL;
    TreeNode *deepest_parent = NULL;

    while (f < r) {
        deepest = q[f];
        deepest_parent = parent_q[f];
        f++;
        if (deepest->data == val && !target) {
            target = deepest;
        }
        if (deepest->left) {
            q[r] = deepest->left;
            parent_q[r] = deepest;
            r++;
        }
        if (deepest->right) {
            q[r] = deepest->right;
            parent_q[r] = deepest;
            r++;
        }
    }

    if (!target) return 0; /* Not found */

    target->data = deepest->data;
    if (deepest_parent) {
        if (deepest_parent->right == deepest) deepest_parent->right = NULL;
        else if (deepest_parent->left == deepest) deepest_parent->left = NULL;
    }
    free(deepest);
    bt->count--;
    return 1;
}

void bt_to_json(const BinaryTree *bt, StrBuf *sb, int ok, const char *error,
                const char *action, const char *message) {
    sb_append(sb, "{\"ok\":");
    sb_append(sb, ok ? "true" : "false");
    sb_append(sb, ",\"backend\":\"C\"");
    if (action) {
        sb_append(sb, ",\"action\":");
        sb_append_json_str(sb, action);
    }
    if (error) {
        sb_append(sb, ",\"error\":");
        sb_append_json_str(sb, error);
    }
    if (message) {
        sb_append(sb, ",\"message\":");
        sb_append_json_str(sb, message);
    }
    sb_appendf(sb, ",\"count\":%d,\"maxNodes\":%d,\"height\":%d,\"leafCount\":%d,\"tree\":",
               bt->count, TREE_MAX_NODES, tree_height(bt->root), tree_leaf_count(bt->root));
    tree_node_to_json(bt->root, sb);
    sb_append(sb, "}");
}

void bt_traverse_json(const BinaryTree *bt, const char *order, StrBuf *sb) {
    tree_emit_traversal_json(bt->root, order, sb);
}

/* =========================================================================
 * Module 9: Binary Search Tree (BST)
 * ========================================================================= */
void bst_init(BST *bst) {
    bst->root = NULL;
    bst->count = 0;
}

void bst_clear(BST *bst) {
    tree_free_all(bst->root);
    bst->root = NULL;
    bst->count = 0;
}

static int bst_insert_raw(BST *bst, int val, int *path, int *path_len) {
    if (path_len) *path_len = 0;
    if (bst->count >= TREE_MAX_NODES) return -2; /* Overflow */

    if (!bst->root) {
        bst->root = tree_create_node(val);
        if (!bst->root) return 0;
        bst->count = 1;
        if (path && path_len) path[(*path_len)++] = val;
        return 1;
    }

    TreeNode *curr = bst->root;
    TreeNode *parent = NULL;
    while (curr) {
        if (path && path_len && *path_len < 32) {
            path[(*path_len)++] = curr->data;
        }
        parent = curr;
        if (val == curr->data) return -1; /* Duplicate */
        else if (val < curr->data) curr = curr->left;
        else curr = curr->right;
    }

    TreeNode *node = tree_create_node(val);
    if (!node) return 0;
    if (val < parent->data) parent->left = node;
    else parent->right = node;
    bst->count++;
    return 1;
}

void bst_seed_default(BST *bst) {
    bst_clear(bst);
    int vals[] = {50, 30, 70, 20, 40, 60, 80};
    for (int i = 0; i < 7; i++) {
        bst_insert_raw(bst, vals[i], NULL, NULL);
    }
}

void bst_to_json(const BST *bst, StrBuf *sb, int ok, const char *error,
                 const char *action, const char *message) {
    sb_append(sb, "{\"ok\":");
    sb_append(sb, ok ? "true" : "false");
    sb_append(sb, ",\"backend\":\"C\"");
    if (action) {
        sb_append(sb, ",\"action\":");
        sb_append_json_str(sb, action);
    }
    if (error) {
        sb_append(sb, ",\"error\":");
        sb_append_json_str(sb, error);
    }
    if (message) {
        sb_append(sb, ",\"message\":");
        sb_append_json_str(sb, message);
    }
    sb_appendf(sb, ",\"count\":%d,\"maxNodes\":%d,\"height\":%d,\"leafCount\":%d,\"tree\":",
               bst->count, TREE_MAX_NODES, tree_height(bst->root), tree_leaf_count(bst->root));
    tree_node_to_json(bst->root, sb);
    sb_append(sb, "}");
}

void bst_insert_json(BST *bst, int val, StrBuf *sb) {
    int path[32];
    int path_len = 0;
    int rc = bst_insert_raw(bst, val, path, &path_len);
    char msg[256];

    if (rc == 1) {
        snprintf(msg, sizeof(msg), "Inserted <strong>%d</strong> into C BST.", val);
        sb_append(sb, "{\"ok\":true,\"backend\":\"C\",\"action\":\"insert\",\"value\":");
        sb_appendf(sb, "%d,\"path\":", val);
        append_int_array_json(sb, path, path_len);
        sb_append(sb, ",\"message\":");
        sb_append_json_str(sb, msg);
        sb_appendf(sb, ",\"count\":%d,\"maxNodes\":%d,\"height\":%d,\"leafCount\":%d,\"tree\":",
                   bst->count, TREE_MAX_NODES, tree_height(bst->root), tree_leaf_count(bst->root));
        tree_node_to_json(bst->root, sb);
        sb_append(sb, "}");
    } else if (rc == -1) {
        snprintf(msg, sizeof(msg), "Value %d already exists in BST (duplicates disallowed).", val);
        bst_to_json(bst, sb, 0, "DUPLICATE", "insert", msg);
    } else {
        snprintf(msg, sizeof(msg), "BST max visualization capacity (%d) reached!", TREE_MAX_NODES);
        bst_to_json(bst, sb, 0, "OVERFLOW", "insert", msg);
    }
}

void bst_search_json(const BST *bst, int val, StrBuf *sb) {
    int path[32];
    int path_len = 0;
    const TreeNode *curr = bst->root;
    int found = 0;

    while (curr) {
        if (path_len < 32) path[path_len++] = curr->data;
        if (val == curr->data) {
            found = 1;
            break;
        }
        curr = (val < curr->data) ? curr->left : curr->right;
    }

    char msg[256];
    if (found) snprintf(msg, sizeof(msg), "Found <strong>%d</strong> in %d comparison(s).", val, path_len);
    else snprintf(msg, sizeof(msg), "Value <strong>%d</strong> not found after %d comparison(s).", val, path_len);

    sb_appendf(sb, "{\"ok\":%s,\"backend\":\"C\",\"action\":\"search\",\"found\":%s,\"value\":%d,\"path\":",
               found ? "true" : "false", found ? "true" : "false", val);
    append_int_array_json(sb, path, path_len);
    sb_append(sb, ",\"message\":");
    sb_append_json_str(sb, msg);
    sb_append(sb, "}");
}

static TreeNode *bst_delete_rec(TreeNode *root, int val, int *deleted, int *case_type) {
    if (!root) return NULL;
    if (val < root->data) {
        root->left = bst_delete_rec(root->left, val, deleted, case_type);
    } else if (val > root->data) {
        root->right = bst_delete_rec(root->right, val, deleted, case_type);
    } else {
        *deleted = 1;
        if (!root->left && !root->right) {
            *case_type = 1; /* Leaf */
            free(root);
            return NULL;
        } else if (!root->left || !root->right) {
            *case_type = 2; /* Single Child */
            TreeNode *child = root->left ? root->left : root->right;
            free(root);
            return child;
        } else {
            *case_type = 3; /* Two Children -> Inorder Successor */
            TreeNode *succ = root->right;
            while (succ->left) succ = succ->left;
            root->data = succ->data;
            int dummy_del = 0, dummy_case = 0;
            root->right = bst_delete_rec(root->right, succ->data, &dummy_del, &dummy_case);
        }
    }
    return root;
}

void bst_delete_json(BST *bst, int val, StrBuf *sb) {
    if (!bst->root) {
        bst_to_json(bst, sb, 0, "UNDERFLOW", "delete", "BST is empty.");
        return;
    }
    int deleted = 0, case_type = 0;
    bst->root = bst_delete_rec(bst->root, val, &deleted, &case_type);
    if (!deleted) {
        char msg[128];
        snprintf(msg, sizeof(msg), "Value %d not found in BST.", val);
        bst_to_json(bst, sb, 0, "NOT_FOUND", "delete", msg);
        return;
    }
    bst->count--;
    char msg[256];
    if (case_type == 1) snprintf(msg, sizeof(msg), "Deleted leaf node <strong>%d</strong> (Case 1: 0 children).", val);
    else if (case_type == 2) snprintf(msg, sizeof(msg), "Deleted node <strong>%d</strong> and promoted child (Case 2: 1 child).", val);
    else snprintf(msg, sizeof(msg), "Deleted node <strong>%d</strong> via Inorder Successor replacement (Case 3: 2 children).", val);

    bst_to_json(bst, sb, 1, NULL, "delete", msg);
}

void bst_minmax_json(const BST *bst, StrBuf *sb) {
    if (!bst->root) {
        sb_append(sb, "{\"ok\":false,\"backend\":\"C\",\"error\":\"UNDERFLOW\"}");
        return;
    }
    int min_path[32], max_path[32];
    int min_len = 0, max_len = 0;

    const TreeNode *curr = bst->root;
    while (curr) {
        if (min_len < 32) min_path[min_len++] = curr->data;
        if (!curr->left) break;
        curr = curr->left;
    }
    int min_val = curr->data;

    curr = bst->root;
    while (curr) {
        if (max_len < 32) max_path[max_len++] = curr->data;
        if (!curr->right) break;
        curr = curr->right;
    }
    int max_val = curr->data;

    sb_appendf(sb, "{\"ok\":true,\"backend\":\"C\",\"min\":%d,\"max\":%d,\"minPath\":", min_val, max_val);
    append_int_array_json(sb, min_path, min_len);
    sb_append(sb, ",\"maxPath\":");
    append_int_array_json(sb, max_path, max_len);
    sb_append(sb, "}");
}

void bst_traverse_json(const BST *bst, const char *order, StrBuf *sb) {
    tree_emit_traversal_json(bst->root, order, sb);
}

/* =========================================================================
 * Module 10: AVL Self-Balancing Tree (LL, RR, LR, RL Rotations)
 * ========================================================================= */
static int avl_node_h(const TreeNode *n) {
    return n ? n->height : 0;
}

static void avl_update_h(TreeNode *n) {
    if (!n) return;
    int lh = avl_node_h(n->left);
    int rh = avl_node_h(n->right);
    n->height = (lh > rh ? lh : rh) + 1;
}

static int avl_bf(const TreeNode *n) {
    return n ? (avl_node_h(n->left) - avl_node_h(n->right)) : 0;
}

static TreeNode *avl_rotate_right(TreeNode *y) {
    TreeNode *x = y->left;
    TreeNode *T2 = x->right;
    x->right = y;
    y->left = T2;
    avl_update_h(y);
    avl_update_h(x);
    return x;
}

static TreeNode *avl_rotate_left(TreeNode *x) {
    TreeNode *y = x->right;
    TreeNode *T2 = y->left;
    y->left = x;
    x->right = T2;
    avl_update_h(x);
    avl_update_h(y);
    return y;
}

static TreeNode *avl_insert_rec(TreeNode *node, int val, int *status, char *rot_out, int *pivot_out) {
    if (!node) {
        *status = 1;
        return tree_create_node(val);
    }
    if (val < node->data) {
        node->left = avl_insert_rec(node->left, val, status, rot_out, pivot_out);
    } else if (val > node->data) {
        node->right = avl_insert_rec(node->right, val, status, rot_out, pivot_out);
    } else {
        *status = -1; /* Duplicate */
        return node;
    }

    avl_update_h(node);
    int balance = avl_bf(node);

    /* Left Heavy */
    if (balance > 1) {
        if (val < node->left->data) {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "LL");
                if (pivot_out) *pivot_out = node->data;
            }
            return avl_rotate_right(node);
        } else {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "LR");
                if (pivot_out) *pivot_out = node->data;
            }
            node->left = avl_rotate_left(node->left);
            return avl_rotate_right(node);
        }
    }

    /* Right Heavy */
    if (balance < -1) {
        if (val > node->right->data) {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "RR");
                if (pivot_out) *pivot_out = node->data;
            }
            return avl_rotate_left(node);
        } else {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "RL");
                if (pivot_out) *pivot_out = node->data;
            }
            node->right = avl_rotate_right(node->right);
            return avl_rotate_left(node);
        }
    }

    return node;
}

static TreeNode *avl_delete_rec(TreeNode *root, int val, int *deleted, char *rot_out, int *pivot_out) {
    if (!root) return NULL;
    if (val < root->data) {
        root->left = avl_delete_rec(root->left, val, deleted, rot_out, pivot_out);
    } else if (val > root->data) {
        root->right = avl_delete_rec(root->right, val, deleted, rot_out, pivot_out);
    } else {
        *deleted = 1;
        if (!root->left || !root->right) {
            TreeNode *temp = root->left ? root->left : root->right;
            free(root);
            return temp;
        } else {
            TreeNode *succ = root->right;
            while (succ->left) succ = succ->left;
            root->data = succ->data;
            int dummy = 0;
            root->right = avl_delete_rec(root->right, succ->data, &dummy, rot_out, pivot_out);
        }
    }

    avl_update_h(root);
    int balance = avl_bf(root);

    if (balance > 1) {
        if (avl_bf(root->left) >= 0) {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "LL");
                if (pivot_out) *pivot_out = root->data;
            }
            return avl_rotate_right(root);
        } else {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "LR");
                if (pivot_out) *pivot_out = root->data;
            }
            root->left = avl_rotate_left(root->left);
            return avl_rotate_right(root);
        }
    }

    if (balance < -1) {
        if (avl_bf(root->right) <= 0) {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "RR");
                if (pivot_out) *pivot_out = root->data;
            }
            return avl_rotate_left(root);
        } else {
            if (rot_out && strcmp(rot_out, "NONE") == 0) {
                strcpy(rot_out, "RL");
                if (pivot_out) *pivot_out = root->data;
            }
            root->right = avl_rotate_right(root->right);
            return avl_rotate_left(root);
        }
    }

    return root;
}

void avl_init(AVLTree *avl) {
    avl->root = NULL;
    avl->count = 0;
}

void avl_clear(AVLTree *avl) {
    tree_free_all(avl->root);
    avl->root = NULL;
    avl->count = 0;
}

void avl_seed_default(AVLTree *avl) {
    avl_clear(avl);
    int vals[] = {30, 20, 40, 10, 25};
    for (int i = 0; i < 5; i++) {
        int status = 0, pivot = 0;
        char rot[16] = "NONE";
        avl->root = avl_insert_rec(avl->root, vals[i], &status, rot, &pivot);
        if (status == 1) avl->count++;
    }
}

void avl_to_json(const AVLTree *avl, StrBuf *sb, int ok, const char *error,
                 const char *action, const char *rotation, int pivot, const char *message) {
    sb_append(sb, "{\"ok\":");
    sb_append(sb, ok ? "true" : "false");
    sb_append(sb, ",\"backend\":\"C\"");
    if (action) {
        sb_append(sb, ",\"action\":");
        sb_append_json_str(sb, action);
    }
    if (error) {
        sb_append(sb, ",\"error\":");
        sb_append_json_str(sb, error);
    }
    sb_append(sb, ",\"rotation\":");
    sb_append_json_str(sb, rotation ? rotation : "NONE");
    sb_appendf(sb, ",\"pivot\":%d", pivot);
    if (message) {
        sb_append(sb, ",\"message\":");
        sb_append_json_str(sb, message);
    }
    sb_appendf(sb, ",\"count\":%d,\"maxNodes\":%d,\"height\":%d,\"leafCount\":%d,\"tree\":",
               avl->count, TREE_MAX_NODES, tree_height(avl->root), tree_leaf_count(avl->root));
    tree_node_to_json(avl->root, sb);
    sb_append(sb, "}");
}

void avl_insert_json(AVLTree *avl, int val, StrBuf *sb) {
    if (avl->count >= TREE_MAX_NODES) {
        avl_to_json(avl, sb, 0, "OVERFLOW", "insert", "NONE", 0, "AVL max visualization capacity reached!");
        return;
    }
    int status = 0, pivot = 0;
    char rot[16] = "NONE";
    avl->root = avl_insert_rec(avl->root, val, &status, rot, &pivot);
    if (status == -1) {
        char msg[128];
        snprintf(msg, sizeof(msg), "Value %d already exists in AVL Tree.", val);
        avl_to_json(avl, sb, 0, "DUPLICATE", "insert", "NONE", 0, msg);
        return;
    }
    avl->count++;
    char msg[256];
    if (strcmp(rot, "NONE") != 0) {
        snprintf(msg, sizeof(msg),
                 "Inserted <strong>%d</strong> -> Rebalanced via <strong>%s Rotation</strong> at pivot <strong>%d</strong>.",
                 val, rot, pivot);
    } else {
        snprintf(msg, sizeof(msg), "Inserted <strong>%d</strong>. Tree remains AVL-balanced (|BF| <= 1).", val);
    }
    avl_to_json(avl, sb, 1, NULL, "insert", rot, pivot, msg);
}

void avl_delete_json(AVLTree *avl, int val, StrBuf *sb) {
    if (!avl->root) {
        avl_to_json(avl, sb, 0, "UNDERFLOW", "delete", "NONE", 0, "AVL Tree is empty.");
        return;
    }
    int deleted = 0, pivot = 0;
    char rot[16] = "NONE";
    avl->root = avl_delete_rec(avl->root, val, &deleted, rot, &pivot);
    if (!deleted) {
        char msg[128];
        snprintf(msg, sizeof(msg), "Value %d not found in AVL Tree.", val);
        avl_to_json(avl, sb, 0, "NOT_FOUND", "delete", "NONE", 0, msg);
        return;
    }
    avl->count--;
    char msg[256];
    if (strcmp(rot, "NONE") != 0) {
        snprintf(msg, sizeof(msg),
                 "Deleted <strong>%d</strong> -> Rebalanced via <strong>%s Rotation</strong> at pivot <strong>%d</strong>.",
                 val, rot, pivot);
    } else {
        snprintf(msg, sizeof(msg), "Deleted <strong>%d</strong>. Tree remains AVL-balanced.", val);
    }
    avl_to_json(avl, sb, 1, NULL, "delete", rot, pivot, msg);
}

void avl_search_json(const AVLTree *avl, int val, StrBuf *sb) {
    int path[32];
    int path_len = 0;
    const TreeNode *curr = avl->root;
    int found = 0;

    while (curr) {
        if (path_len < 32) path[path_len++] = curr->data;
        if (val == curr->data) {
            found = 1;
            break;
        }
        curr = (val < curr->data) ? curr->left : curr->right;
    }

    char msg[256];
    if (found) snprintf(msg, sizeof(msg), "Found <strong>%d</strong> in %d step(s) (guaranteed O(log n)).", val, path_len);
    else snprintf(msg, sizeof(msg), "Value <strong>%d</strong> not found in AVL Tree.", val);

    sb_appendf(sb, "{\"ok\":%s,\"backend\":\"C\",\"action\":\"search\",\"found\":%s,\"value\":%d,\"path\":",
               found ? "true" : "false", found ? "true" : "false", val);
    append_int_array_json(sb, path, path_len);
    sb_append(sb, ",\"message\":");
    sb_append_json_str(sb, msg);
    sb_append(sb, "}");
}

void avl_traverse_json(const AVLTree *avl, const char *order, StrBuf *sb) {
    tree_emit_traversal_json(avl->root, order, sb);
}
