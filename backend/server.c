/**
 * Premium DSA Visualizer - Native C HTTP/1.1 Backend Server
 * Cross-platform: Winsock2 on Windows, POSIX sockets on Linux/macOS.
 * Serves static frontend assets AND executes all DSA algorithms natively in C.
 */

#ifdef _WIN32
  #define _WIN32_WINNT 0x0600
  #include <winsock2.h>
  #include <ws2tcpip.h>
  typedef SOCKET sock_t;
  #define CLOSE_SOCK(s) closesocket(s)
  #define SOCK_INVALID INVALID_SOCKET
#else
  #include <sys/types.h>
  #include <sys/socket.h>
  #include <netinet/in.h>
  #include <arpa/inet.h>
  #include <unistd.h>
  typedef int sock_t;
  #define CLOSE_SOCK(s) close(s)
  #define SOCK_INVALID (-1)
#endif

#include "dsa.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <time.h>

#define DEFAULT_PORT 3000
#define REQ_BUF_SIZE 16384

/* Global in-memory C data structures */
static Stack        g_stack;
static Queue        g_queue;
static LinkedList   g_ll;
static SparseMatrix g_sparse;
static CircularList g_csll;
static Graph        g_graph;
static BinaryTree   g_bt;
static BST          g_bst;
static AVLTree      g_avl;
static char         g_web_root[512] = ".";

/* =========================================================================
 * Lightweight Safe JSON Request Body Parsers
 * ========================================================================= */
static const char *find_json_value(const char *json, const char *key) {
    if (!json || !key) return NULL;
    char pattern[128];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *p = strstr(json, pattern);
    if (!p) return NULL;
    p += strlen(pattern);
    while (*p && (isspace((unsigned char)*p) || *p == ':')) p++;
    return p;
}

static int json_get_int(const char *json, const char *key, int *out_val) {
    const char *p = find_json_value(json, key);
    if (!p || !*p) return 0;
    if (*p == '"') p++; /* also accept numeric strings like "42" */
    if (*p == 'n' || *p == '"' || *p == '\0') return 0; /* null or empty string */
    char *end = NULL;
    long v = strtol(p, &end, 10);
    if (end == p) return 0;
    if (out_val) *out_val = (int)v;
    return 1;
}

static int json_get_string(const char *json, const char *key, char *out, size_t out_sz) {
    if (!out || out_sz == 0) return 0;
    out[0] = '\0';
    const char *p = find_json_value(json, key);
    if (!p || *p != '"') return 0;
    p++; /* skip opening quote */
    size_t i = 0;
    while (*p && *p != '"' && i + 1 < out_sz) {
        if (*p == '\\' && *(p + 1)) {
            p++;
            if (*p == 'n') out[i++] = '\n';
            else if (*p == 'r') out[i++] = '\r';
            else if (*p == 't') out[i++] = '\t';
            else out[i++] = *p;
        } else {
            out[i++] = *p;
        }
        p++;
    }
    out[i] = '\0';
    return 1;
}

/* =========================================================================
 * HTTP Response Helpers
 * ========================================================================= */
static void send_all(sock_t client, const char *data, size_t len) {
    size_t sent = 0;
    while (sent < len) {
        int n = (int)send(client, data + sent, (int)(len - sent), 0);
        if (n <= 0) break;
        sent += (size_t)n;
    }
}

static void send_response(sock_t client, int status, const char *status_text,
                          const char *content_type, const char *body, size_t body_len) {
    char header[1024];
    int hlen = snprintf(header, sizeof(header),
        "HTTP/1.1 %d %s\r\n"
        "Content-Type: %s\r\n"
        "Content-Length: %lu\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
        "Access-Control-Allow-Headers: Content-Type\r\n"
        "Cache-Control: no-cache, no-store, must-revalidate\r\n"
        "X-Powered-By: Native-C-DSA-Backend\r\n"
        "Connection: close\r\n"
        "\r\n",
        status, status_text, content_type, (unsigned long)body_len);

    send_all(client, header, (size_t)hlen);
    if (body && body_len > 0) {
        send_all(client, body, body_len);
    }
}

static void send_json(sock_t client, int status, const char *status_text, const char *json) {
    send_response(client, status, status_text, "application/json; charset=utf-8",
                  json, strlen(json));
}

static const char *get_mime_type(const char *path) {
    const char *dot = strrchr(path, '.');
    if (!dot) return "application/octet-stream";
    if (strcmp(dot, ".html") == 0) return "text/html; charset=utf-8";
    if (strcmp(dot, ".css") == 0)  return "text/css; charset=utf-8";
    if (strcmp(dot, ".js") == 0)   return "application/javascript; charset=utf-8";
    if (strcmp(dot, ".json") == 0) return "application/json; charset=utf-8";
    if (strcmp(dot, ".svg") == 0)  return "image/svg+xml";
    if (strcmp(dot, ".png") == 0)  return "image/png";
    if (strcmp(dot, ".jpg") == 0 || strcmp(dot, ".jpeg") == 0) return "image/jpeg";
    if (strcmp(dot, ".ico") == 0)  return "image/x-icon";
    if (strcmp(dot, ".woff2") == 0) return "font/woff2";
    return "application/octet-stream";
}

static void serve_static_file(sock_t client, const char *req_path) {
    char clean_path[512];
    if (strcmp(req_path, "/") == 0 || req_path[0] == '\0') {
        snprintf(clean_path, sizeof(clean_path), "/index.html");
    } else {
        snprintf(clean_path, sizeof(clean_path), "%s", req_path);
    }

    /* Security: block directory traversal and hidden/backend files */
    if (strstr(clean_path, "..") != NULL || strstr(clean_path, "\\") != NULL ||
        strncmp(clean_path, "/backend", 8) == 0 || strncmp(clean_path, "/.git", 5) == 0 ||
        strncmp(clean_path, "/.env", 5) == 0) {
        send_response(client, 403, "Forbidden", "text/plain", "403 Forbidden", 13);
        return;
    }

    char full_path[1024];
    snprintf(full_path, sizeof(full_path), "%s%s", g_web_root, clean_path);

    FILE *f = fopen(full_path, "rb");
    if (!f) {
        send_response(client, 404, "Not Found", "text/plain", "404 Not Found", 13);
        return;
    }

    fseek(f, 0, SEEK_END);
    long fsize = ftell(f);
    fseek(f, 0, SEEK_SET);

    if (fsize < 0 || fsize > 10 * 1024 * 1024) {
        fclose(f);
        send_response(client, 500, "Internal Server Error", "text/plain", "File error", 10);
        return;
    }

    char *buf = (char *)malloc((size_t)fsize + 1);
    if (!buf) {
        fclose(f);
        send_response(client, 500, "Internal Server Error", "text/plain", "Out of memory", 13);
        return;
    }

    size_t read_bytes = fread(buf, 1, (size_t)fsize, f);
    fclose(f);

    send_response(client, 200, "OK", get_mime_type(full_path), buf, read_bytes);
    free(buf);
}

/* =========================================================================
 * REST API Router
 * ========================================================================= */
static void handle_api(sock_t client, const char *method, const char *path, const char *body) {
    StrBuf sb;
    sb_init(&sb, 1024);

    /* Health check */
    if (strcmp(path, "/api/health") == 0) {
        sb_append(&sb, "{\"ok\":true,\"backend\":\"C\",\"engine\":\"Native C99 HTTP Server\",\"status\":\"running\"}");
        send_json(client, 200, "OK", sb.data);
        sb_free(&sb);
        return;
    }

    /* ---------------- MODULE 1.1: CORE STACK ---------------- */
    if (strcmp(path, "/api/stack") == 0 && strcmp(method, "GET") == 0) {
        stack_to_json(&g_stack, &sb, 1, NULL, 0, 0, "state");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/stack/push") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            val = (rand() % 90) + 10;
        }
        if (stack_push(&g_stack, val)) {
            stack_to_json(&g_stack, &sb, 1, NULL, 1, val, "push");
            send_json(client, 200, "OK", sb.data);
        } else {
            stack_to_json(&g_stack, &sb, 0, "OVERFLOW", 1, val, "push");
            send_json(client, 200, "OK", sb.data);
        }
    } else if (strcmp(path, "/api/stack/pop") == 0 && strcmp(method, "POST") == 0) {
        int popped = 0;
        if (stack_pop(&g_stack, &popped)) {
            stack_to_json(&g_stack, &sb, 1, NULL, 1, popped, "pop");
            send_json(client, 200, "OK", sb.data);
        } else {
            stack_to_json(&g_stack, &sb, 0, "UNDERFLOW", 0, 0, "pop");
            send_json(client, 200, "OK", sb.data);
        }
    } else if (strcmp(path, "/api/stack/peek") == 0) {
        int top_val = 0;
        if (stack_peek(&g_stack, &top_val)) {
            stack_to_json(&g_stack, &sb, 1, NULL, 1, top_val, "peek");
            send_json(client, 200, "OK", sb.data);
        } else {
            stack_to_json(&g_stack, &sb, 0, "UNDERFLOW", 0, 0, "peek");
            send_json(client, 200, "OK", sb.data);
        }
    } else if (strcmp(path, "/api/stack/clear") == 0 && strcmp(method, "POST") == 0) {
        stack_clear(&g_stack);
        stack_to_json(&g_stack, &sb, 1, NULL, 0, 0, "clear");
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 1.2: INFIX TO POSTFIX ---------------- */
    else if (strcmp(path, "/api/infix-to-postfix") == 0 && strcmp(method, "POST") == 0) {
        char expr[256];
        if (!json_get_string(body, "expression", expr, sizeof(expr)) || expr[0] == '\0') {
            snprintf(expr, sizeof(expr), "(A+B)*(C-D)");
        }
        infix_to_postfix_json(expr, &sb);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 1.3: POSTFIX EVALUATION ---------------- */
    else if (strcmp(path, "/api/postfix-eval") == 0 && strcmp(method, "POST") == 0) {
        char expr[256];
        if (!json_get_string(body, "expression", expr, sizeof(expr)) || expr[0] == '\0') {
            snprintf(expr, sizeof(expr), "5 3 + 8 2 - *");
        }
        postfix_eval_json(expr, &sb);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 1.4: EUCLIDEAN GCD ---------------- */
    else if (strcmp(path, "/api/gcd") == 0 && strcmp(method, "POST") == 0) {
        int a = 48, b = 18;
        json_get_int(body, "a", &a);
        json_get_int(body, "b", &b);
        gcd_steps_json(a, b, &sb);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 1.5: TOWER OF HANOI ---------------- */
    else if (strcmp(path, "/api/hanoi") == 0 && strcmp(method, "POST") == 0) {
        int disks = 3;
        json_get_int(body, "disks", &disks);
        hanoi_moves_json(disks, &sb);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 2: QUEUE (FIFO) ---------------- */
    else if (strcmp(path, "/api/queue") == 0 && strcmp(method, "GET") == 0) {
        queue_to_json(&g_queue, &sb, 1, NULL, 0, 0, "state");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/queue/enqueue") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            val = (rand() % 90) + 10;
        }
        if (queue_enqueue(&g_queue, val)) {
            queue_to_json(&g_queue, &sb, 1, NULL, 1, val, "enqueue");
            send_json(client, 200, "OK", sb.data);
        } else {
            queue_to_json(&g_queue, &sb, 0, "OVERFLOW", 1, val, "enqueue");
            send_json(client, 200, "OK", sb.data);
        }
    } else if (strcmp(path, "/api/queue/dequeue") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (queue_dequeue(&g_queue, &val)) {
            queue_to_json(&g_queue, &sb, 1, NULL, 1, val, "dequeue");
            send_json(client, 200, "OK", sb.data);
        } else {
            queue_to_json(&g_queue, &sb, 0, "UNDERFLOW", 0, 0, "dequeue");
            send_json(client, 200, "OK", sb.data);
        }
    } else if (strcmp(path, "/api/queue/front") == 0) {
        int val = 0;
        if (queue_peek_front(&g_queue, &val)) {
            queue_to_json(&g_queue, &sb, 1, NULL, 1, val, "front");
            send_json(client, 200, "OK", sb.data);
        } else {
            queue_to_json(&g_queue, &sb, 0, "UNDERFLOW", 0, 0, "front");
            send_json(client, 200, "OK", sb.data);
        }
    } else if (strcmp(path, "/api/queue/rear") == 0) {
        int val = 0;
        if (queue_peek_rear(&g_queue, &val)) {
            queue_to_json(&g_queue, &sb, 1, NULL, 1, val, "rear");
            send_json(client, 200, "OK", sb.data);
        } else {
            queue_to_json(&g_queue, &sb, 0, "UNDERFLOW", 0, 0, "rear");
            send_json(client, 200, "OK", sb.data);
        }
    } else if (strcmp(path, "/api/queue/clear") == 0 && strcmp(method, "POST") == 0) {
        queue_clear(&g_queue);
        queue_to_json(&g_queue, &sb, 1, NULL, 0, 0, "clear");
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 3: SINGLY LINKED LIST ---------------- */
    else if (strcmp(path, "/api/ll") == 0 && strcmp(method, "GET") == 0) {
        ll_to_json(&g_ll, &sb, 1, NULL, "state", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/insert-head") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        char addr[32] = "";
        if (ll_insert_head(&g_ll, val, addr, sizeof(addr))) {
            ll_to_json(&g_ll, &sb, 1, NULL, "insert_head", val, 0, addr);
        } else {
            ll_to_json(&g_ll, &sb, 0, "OVERFLOW", "insert_head", val, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/insert-tail") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        char addr[32] = "";
        if (ll_insert_tail(&g_ll, val, addr, sizeof(addr))) {
            ll_to_json(&g_ll, &sb, 1, NULL, "insert_tail", val, g_ll.length - 1, addr);
        } else {
            ll_to_json(&g_ll, &sb, 0, "OVERFLOW", "insert_tail", val, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/insert-at") == 0 && strcmp(method, "POST") == 0) {
        int val = 0, idx = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        if (!json_get_int(body, "index", &idx)) {
            ll_to_json(&g_ll, &sb, 0, "INVALID_INDEX", "insert_at", val, -1, NULL);
            send_json(client, 200, "OK", sb.data);
            sb_free(&sb);
            return;
        }
        char addr[32] = "";
        int rc = ll_insert_at(&g_ll, val, idx, addr, sizeof(addr));
        if (rc == 1) {
            ll_to_json(&g_ll, &sb, 1, NULL, "insert_at", val, idx, addr);
        } else if (rc == -2) {
            ll_to_json(&g_ll, &sb, 0, "OVERFLOW", "insert_at", val, idx, NULL);
        } else {
            ll_to_json(&g_ll, &sb, 0, "INVALID_INDEX", "insert_at", val, idx, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/delete-head") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (ll_delete_head(&g_ll, &val)) {
            ll_to_json(&g_ll, &sb, 1, NULL, "delete_head", val, 0, NULL);
        } else {
            ll_to_json(&g_ll, &sb, 0, "UNDERFLOW", "delete_head", 0, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/delete-tail") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        int removed_idx = g_ll.length - 1;
        if (ll_delete_tail(&g_ll, &val)) {
            ll_to_json(&g_ll, &sb, 1, NULL, "delete_tail", val, removed_idx, NULL);
        } else {
            ll_to_json(&g_ll, &sb, 0, "UNDERFLOW", "delete_tail", 0, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/delete-value") == 0 && strcmp(method, "POST") == 0) {
        int val = 0, idx = -1;
        if (!json_get_int(body, "value", &val)) {
            ll_to_json(&g_ll, &sb, 0, "INVALID_VALUE", "delete_value", 0, -1, NULL);
        } else {
            int rc = ll_delete_value(&g_ll, val, &idx);
            if (rc == 1) ll_to_json(&g_ll, &sb, 1, NULL, "delete_value", val, idx, NULL);
            else if (rc == -1) ll_to_json(&g_ll, &sb, 0, "UNDERFLOW", "delete_value", val, -1, NULL);
            else ll_to_json(&g_ll, &sb, 0, "NOT_FOUND", "delete_value", val, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/traverse") == 0) {
        ll_to_json(&g_ll, &sb, g_ll.length > 0, g_ll.length > 0 ? NULL : "UNDERFLOW",
                   "traverse", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/search") == 0 && strcmp(method, "POST") == 0) {
        int val = 0, idx = -1;
        char addr[32] = "";
        if (!json_get_int(body, "value", &val)) {
            ll_to_json(&g_ll, &sb, 0, "INVALID_VALUE", "search", 0, -1, NULL);
        } else if (ll_search(&g_ll, val, &idx, addr, sizeof(addr))) {
            ll_to_json(&g_ll, &sb, 1, NULL, "search", val, idx, addr);
        } else {
            ll_to_json(&g_ll, &sb, 0, "NOT_FOUND", "search", val, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/ll/reset") == 0 && strcmp(method, "POST") == 0) {
        ll_seed_default(&g_ll);
        ll_to_json(&g_ll, &sb, 1, NULL, "reset", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 5: SPARSE MATRIX ---------------- */
    else if (strcmp(path, "/api/sparse") == 0 && strcmp(method, "GET") == 0) {
        sparse_to_json(&g_sparse, &sb, 1, "state", "Sparse matrix ready.", 0, 0);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/sparse/set") == 0 && strcmp(method, "POST") == 0) {
        int r = 0, c = 0, val = 0;
        if (!json_get_int(body, "row", &r) || !json_get_int(body, "col", &c) || !json_get_int(body, "value", &val)) {
            sparse_to_json(&g_sparse, &sb, 0, "set", "Invalid row, col, or value.", 0, 0);
        } else if (sparse_set(&g_sparse, r, c, val)) {
            char msg[128];
            snprintf(msg, sizeof(msg), "Set cell [%d][%d] = %d in C Sparse Matrix.", r, c, val);
            sparse_to_json(&g_sparse, &sb, 1, "set", msg, 0, 0);
        } else {
            sparse_to_json(&g_sparse, &sb, 0, "set", "Row/Col out of matrix bounds.", 0, 0);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/sparse/transpose") == 0 && strcmp(method, "POST") == 0) {
        sparse_fast_transpose(&g_sparse);
        sparse_to_json(&g_sparse, &sb, 1, "transpose",
                       "Fast Transpose executed in C (O(cols + nonZero)). Dimensions swapped!", 0, 0);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/sparse/search") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            sparse_to_json(&g_sparse, &sb, 0, "search", "Provide an integer value to search.", 0, 0);
        } else {
            char msg[128];
            snprintf(msg, sizeof(msg), "Searched Sparse Triplets for value %d.", val);
            sparse_to_json(&g_sparse, &sb, 1, "search", msg, val, 1);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/sparse/preset") == 0 && strcmp(method, "POST") == 0) {
        int preset = 1;
        json_get_int(body, "preset", &preset);
        sparse_load_preset(&g_sparse, preset);
        sparse_to_json(&g_sparse, &sb, 1, "preset", "Loaded sparse matrix preset in C.", 0, 0);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/sparse/clear") == 0 && strcmp(method, "POST") == 0) {
        sparse_clear(&g_sparse);
        sparse_to_json(&g_sparse, &sb, 1, "clear", "Sparse matrix zeroed out.", 0, 0);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 6: CIRCULAR SINGLY LINKED LIST ---------------- */
    else if (strcmp(path, "/api/csll") == 0 && strcmp(method, "GET") == 0) {
        csll_to_json(&g_csll, &sb, 1, NULL, "state", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/insert-head") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        char addr[32] = "";
        if (csll_insert_head(&g_csll, val, addr, sizeof(addr))) {
            csll_to_json(&g_csll, &sb, 1, NULL, "insert_head", val, 0, addr);
        } else {
            csll_to_json(&g_csll, &sb, 0, "OVERFLOW", "insert_head", val, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/insert-tail") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        char addr[32] = "";
        if (csll_insert_tail(&g_csll, val, addr, sizeof(addr))) {
            csll_to_json(&g_csll, &sb, 1, NULL, "insert_tail", val, g_csll.length - 1, addr);
        } else {
            csll_to_json(&g_csll, &sb, 0, "OVERFLOW", "insert_tail", val, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/insert-at") == 0 && strcmp(method, "POST") == 0) {
        int val = 0, idx = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        if (!json_get_int(body, "index", &idx)) {
            csll_to_json(&g_csll, &sb, 0, "INVALID_INDEX", "insert_at", val, -1, NULL);
            send_json(client, 200, "OK", sb.data);
            sb_free(&sb);
            return;
        }
        char addr[32] = "";
        int rc = csll_insert_at(&g_csll, val, idx, addr, sizeof(addr));
        if (rc == 1) csll_to_json(&g_csll, &sb, 1, NULL, "insert_at", val, idx, addr);
        else if (rc == -2) csll_to_json(&g_csll, &sb, 0, "OVERFLOW", "insert_at", val, idx, NULL);
        else csll_to_json(&g_csll, &sb, 0, "INVALID_INDEX", "insert_at", val, idx, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/delete-head") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (csll_delete_head(&g_csll, &val)) csll_to_json(&g_csll, &sb, 1, NULL, "delete_head", val, 0, NULL);
        else csll_to_json(&g_csll, &sb, 0, "UNDERFLOW", "delete_head", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/delete-tail") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        int removed_idx = g_csll.length - 1;
        if (csll_delete_tail(&g_csll, &val)) csll_to_json(&g_csll, &sb, 1, NULL, "delete_tail", val, removed_idx, NULL);
        else csll_to_json(&g_csll, &sb, 0, "UNDERFLOW", "delete_tail", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/delete-value") == 0 && strcmp(method, "POST") == 0) {
        int val = 0, idx = -1;
        if (!json_get_int(body, "value", &val)) {
            csll_to_json(&g_csll, &sb, 0, "INVALID_VALUE", "delete_value", 0, -1, NULL);
        } else {
            int rc = csll_delete_value(&g_csll, val, &idx);
            if (rc == 1) csll_to_json(&g_csll, &sb, 1, NULL, "delete_value", val, idx, NULL);
            else if (rc == -1) csll_to_json(&g_csll, &sb, 0, "UNDERFLOW", "delete_value", val, -1, NULL);
            else csll_to_json(&g_csll, &sb, 0, "NOT_FOUND", "delete_value", val, -1, NULL);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/traverse") == 0) {
        csll_to_json(&g_csll, &sb, g_csll.length > 0, g_csll.length > 0 ? NULL : "UNDERFLOW",
                     "traverse", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/search") == 0 && strcmp(method, "POST") == 0) {
        int val = 0, idx = -1;
        char addr[32] = "";
        if (!json_get_int(body, "value", &val)) csll_to_json(&g_csll, &sb, 0, "INVALID_VALUE", "search", 0, -1, NULL);
        else if (csll_search(&g_csll, val, &idx, addr, sizeof(addr))) csll_to_json(&g_csll, &sb, 1, NULL, "search", val, idx, addr);
        else csll_to_json(&g_csll, &sb, 0, "NOT_FOUND", "search", val, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/csll/reset") == 0 && strcmp(method, "POST") == 0) {
        csll_seed_default(&g_csll);
        csll_to_json(&g_csll, &sb, 1, NULL, "reset", 0, -1, NULL);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 7: GRAPH TRAVERSAL (BFS / DFS) ---------------- */
    else if (strcmp(path, "/api/graph") == 0 && strcmp(method, "GET") == 0) {
        graph_to_json(&g_graph, &sb, 1, "state", "Graph loaded.");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/graph/edge") == 0 && strcmp(method, "POST") == 0) {
        int u = 0, v = 0, add = 1;
        if (!json_get_int(body, "u", &u) || !json_get_int(body, "v", &v)) {
            graph_to_json(&g_graph, &sb, 0, "edge", "Invalid vertex indices.");
        } else {
            json_get_int(body, "add", &add);
            if (graph_toggle_edge(&g_graph, u, v, add)) {
                graph_to_json(&g_graph, &sb, 1, "edge", add ? "Edge added in C adjacency matrix." : "Edge removed.");
            } else {
                graph_to_json(&g_graph, &sb, 0, "edge", "Invalid vertices or self-loop.");
            }
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/graph/preset") == 0 && strcmp(method, "POST") == 0) {
        int preset = 1;
        json_get_int(body, "preset", &preset);
        graph_load_preset(&g_graph, preset);
        graph_to_json(&g_graph, &sb, 1, "preset", "Graph preset loaded.");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/graph/bfs") == 0 && strcmp(method, "POST") == 0) {
        int start = 0;
        json_get_int(body, "start", &start);
        graph_bfs_json(&g_graph, start, &sb);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/graph/dfs") == 0 && strcmp(method, "POST") == 0) {
        int start = 0;
        json_get_int(body, "start", &start);
        graph_dfs_json(&g_graph, start, &sb);
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 8: BINARY TREE (BT) ---------------- */
    else if (strcmp(path, "/api/bt") == 0 && strcmp(method, "GET") == 0) {
        bt_to_json(&g_bt, &sb, 1, NULL, "state", "Binary Tree ready.");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bt/insert") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        if (bt_insert(&g_bt, val)) {
            char msg[128];
            snprintf(msg, sizeof(msg), "Inserted %d in level-order via C queue.", val);
            bt_to_json(&g_bt, &sb, 1, NULL, "insert", msg);
        } else {
            bt_to_json(&g_bt, &sb, 0, "OVERFLOW", "insert", "Binary Tree max capacity (15) reached.");
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bt/delete") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            bt_to_json(&g_bt, &sb, 0, "INVALID_VALUE", "delete", "Provide a value to delete.");
        } else {
            int rc = bt_delete(&g_bt, val);
            if (rc == 1) bt_to_json(&g_bt, &sb, 1, NULL, "delete", "Deleted node by deepest-rightmost replacement.");
            else if (rc == -1) bt_to_json(&g_bt, &sb, 0, "UNDERFLOW", "delete", "Binary Tree is empty.");
            else bt_to_json(&g_bt, &sb, 0, "NOT_FOUND", "delete", "Value not found in Binary Tree.");
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bt/traverse") == 0 && strcmp(method, "POST") == 0) {
        char order[32] = "inorder";
        json_get_string(body, "order", order, sizeof(order));
        bt_traverse_json(&g_bt, order, &sb);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bt/reset") == 0 && strcmp(method, "POST") == 0) {
        bt_seed_default(&g_bt);
        bt_to_json(&g_bt, &sb, 1, NULL, "reset", "Binary Tree reset to default.");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bt/clear") == 0 && strcmp(method, "POST") == 0) {
        bt_clear(&g_bt);
        bt_to_json(&g_bt, &sb, 1, NULL, "clear", "Binary Tree cleared.");
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 9: BINARY SEARCH TREE (BST) ---------------- */
    else if (strcmp(path, "/api/bst") == 0 && strcmp(method, "GET") == 0) {
        bst_to_json(&g_bst, &sb, 1, NULL, "state", "BST ready.");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bst/insert") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        bst_insert_json(&g_bst, val, &sb);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bst/search") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            bst_to_json(&g_bst, &sb, 0, "INVALID_VALUE", "search", "Provide a value to search.");
        } else {
            bst_search_json(&g_bst, val, &sb);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bst/delete") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            bst_to_json(&g_bst, &sb, 0, "INVALID_VALUE", "delete", "Provide a value to delete.");
        } else {
            bst_delete_json(&g_bst, val, &sb);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bst/traverse") == 0 && strcmp(method, "POST") == 0) {
        char order[32] = "inorder";
        json_get_string(body, "order", order, sizeof(order));
        bst_traverse_json(&g_bst, order, &sb);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bst/minmax") == 0) {
        bst_minmax_json(&g_bst, &sb);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bst/reset") == 0 && strcmp(method, "POST") == 0) {
        bst_seed_default(&g_bst);
        bst_to_json(&g_bst, &sb, 1, NULL, "reset", "BST reset to default.");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/bst/clear") == 0 && strcmp(method, "POST") == 0) {
        bst_clear(&g_bst);
        bst_to_json(&g_bst, &sb, 1, NULL, "clear", "BST cleared.");
        send_json(client, 200, "OK", sb.data);
    }

    /* ---------------- MODULE 10: AVL SELF-BALANCING TREE ---------------- */
    else if (strcmp(path, "/api/avl") == 0 && strcmp(method, "GET") == 0) {
        avl_to_json(&g_avl, &sb, 1, NULL, "state", "NONE", 0, "AVL Tree ready (all |BF| <= 1).");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/avl/insert") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) val = (rand() % 90) + 10;
        avl_insert_json(&g_avl, val, &sb);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/avl/delete") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            avl_to_json(&g_avl, &sb, 0, "INVALID_VALUE", "delete", "NONE", 0, "Provide a value to delete.");
        } else {
            avl_delete_json(&g_avl, val, &sb);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/avl/search") == 0 && strcmp(method, "POST") == 0) {
        int val = 0;
        if (!json_get_int(body, "value", &val)) {
            avl_to_json(&g_avl, &sb, 0, "INVALID_VALUE", "search", "NONE", 0, "Provide a value to search.");
        } else {
            avl_search_json(&g_avl, val, &sb);
        }
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/avl/traverse") == 0 && strcmp(method, "POST") == 0) {
        char order[32] = "inorder";
        json_get_string(body, "order", order, sizeof(order));
        avl_traverse_json(&g_avl, order, &sb);
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/avl/reset") == 0 && strcmp(method, "POST") == 0) {
        avl_seed_default(&g_avl);
        avl_to_json(&g_avl, &sb, 1, NULL, "reset", "NONE", 0, "AVL Tree reset to default.");
        send_json(client, 200, "OK", sb.data);
    } else if (strcmp(path, "/api/avl/clear") == 0 && strcmp(method, "POST") == 0) {
        avl_clear(&g_avl);
        avl_to_json(&g_avl, &sb, 1, NULL, "clear", "NONE", 0, "AVL Tree cleared.");
        send_json(client, 200, "OK", sb.data);
    } else {
        sb_append(&sb, "{\"ok\":false,\"error\":\"API_ROUTE_NOT_FOUND\"}");
        send_json(client, 404, "Not Found", sb.data);
    }

    sb_free(&sb);
}

/* =========================================================================
 * Client Connection Handler
 * ========================================================================= */
static int find_content_length(const char *headers) {
    const char *p = headers;
    while (*p) {
        if (tolower((unsigned char)p[0]) == 'c' &&
            tolower((unsigned char)p[1]) == 'o' &&
            tolower((unsigned char)p[7]) == '-' &&
            tolower((unsigned char)p[8]) == 'l') {
            /* Match Content-Length: case-insensitively */
            const char *colon = strchr(p, ':');
            if (colon) {
                char key[32];
                size_t klen = (size_t)(colon - p);
                if (klen < sizeof(key)) {
                    for (size_t i = 0; i < klen; i++) key[i] = (char)tolower((unsigned char)p[i]);
                    key[klen] = '\0';
                    if (strcmp(key, "content-length") == 0) {
                        return atoi(colon + 1);
                    }
                }
            }
        }
        const char *nl = strchr(p, '\n');
        if (!nl) break;
        p = nl + 1;
    }
    return 0;
}

static void handle_client(sock_t client) {
    char buf[REQ_BUF_SIZE];
    int total = 0;
    char *body_start = NULL;
    int content_length = 0;

    /* Read request headers and full body (if Content-Length > 0) */
    while (total < REQ_BUF_SIZE - 1) {
        int n = (int)recv(client, buf + total, REQ_BUF_SIZE - 1 - total, 0);
        if (n <= 0) break;
        total += n;
        buf[total] = '\0';

        if (!body_start) {
            body_start = strstr(buf, "\r\n\r\n");
            if (body_start) {
                body_start += 4;
                content_length = find_content_length(buf);
            }
        }
        if (body_start) {
            int body_received = total - (int)(body_start - buf);
            if (body_received >= content_length) break;
        }
    }

    if (total <= 0) {
        CLOSE_SOCK(client);
        return;
    }

    /* Parse request line: METHOD /path HTTP/1.1 */
    char method[16] = {0};
    char raw_path[512] = {0};
    if (sscanf(buf, "%15s %511s", method, raw_path) != 2) {
        send_response(client, 400, "Bad Request", "text/plain", "Bad Request", 11);
        CLOSE_SOCK(client);
        return;
    }

    /* Strip query string if present */
    char *qmark = strchr(raw_path, '?');
    if (qmark) *qmark = '\0';

    /* Handle CORS preflight */
    if (strcmp(method, "OPTIONS") == 0) {
        send_response(client, 204, "No Content", "text/plain", "", 0);
        CLOSE_SOCK(client);
        return;
    }

    const char *body = body_start ? body_start : "";

    if (strncmp(raw_path, "/api/", 5) == 0) {
        handle_api(client, method, raw_path, body);
    } else {
        serve_static_file(client, raw_path);
    }

    CLOSE_SOCK(client);
}

static void detect_web_root(void) {
    FILE *f = fopen("index.html", "rb");
    if (f) {
        fclose(f);
        snprintf(g_web_root, sizeof(g_web_root), ".");
        return;
    }
    f = fopen("../index.html", "rb");
    if (f) {
        fclose(f);
        snprintf(g_web_root, sizeof(g_web_root), "..");
        return;
    }
    snprintf(g_web_root, sizeof(g_web_root), ".");
}

int main(int argc, char **argv) {
    int port = DEFAULT_PORT;
    const char *env_port = getenv("PORT");
    if (env_port && atoi(env_port) > 0) {
        port = atoi(env_port);
    }
    if (argc > 1 && atoi(argv[1]) > 0) {
        port = atoi(argv[1]);
    }

    srand((unsigned int)time(NULL));
    detect_web_root();

    /* Initialize native C data structures */
    stack_init(&g_stack);
    queue_init(&g_queue);
    ll_init(&g_ll);
    ll_seed_default(&g_ll);
    sparse_init(&g_sparse);
    csll_init(&g_csll);
    csll_seed_default(&g_csll);
    graph_init(&g_graph);
    bt_init(&g_bt);
    bt_seed_default(&g_bt);
    bst_init(&g_bst);
    bst_seed_default(&g_bst);
    avl_init(&g_avl);
    avl_seed_default(&g_avl);

#ifdef _WIN32
    WSADATA wsa;
    if (WSAStartup(MAKEWORD(2, 2), &wsa) != 0) {
        fprintf(stderr, "WSAStartup failed.\n");
        return 1;
    }
#endif

    sock_t server_fd = socket(AF_INET, SOCK_STREAM, 0);
    if (server_fd == SOCK_INVALID) {
        fprintf(stderr, "Failed to create socket.\n");
        return 1;
    }

    int opt = 1;
    setsockopt(server_fd, SOL_SOCKET, SO_REUSEADDR, (const char *)&opt, sizeof(opt));

    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
    addr.sin_port = htons((unsigned short)port);

    if (bind(server_fd, (struct sockaddr *)&addr, sizeof(addr)) < 0) {
        fprintf(stderr, "Failed to bind on port %d.\n", port);
        CLOSE_SOCK(server_fd);
#ifdef _WIN32
        WSACleanup();
#endif
        return 1;
    }

    if (listen(server_fd, 32) < 0) {
        fprintf(stderr, "Failed to listen on port %d.\n", port);
        CLOSE_SOCK(server_fd);
#ifdef _WIN32
        WSACleanup();
#endif
        return 1;
    }

    printf("\n=========================================================\n");
    printf("  DSA Visualizer - Native C99 Backend Server Running!\n");
    printf("  URL:      http://localhost:%d\n", port);
    printf("  API:      http://localhost:%d/api/health\n", port);
    printf("  Web Root: %s\n", g_web_root);
    printf("=========================================================\n\n");
    fflush(stdout);

    for (;;) {
        struct sockaddr_in client_addr;
        socklen_t client_len = sizeof(client_addr);
        sock_t client_fd = accept(server_fd, (struct sockaddr *)&client_addr, &client_len);
        if (client_fd == SOCK_INVALID) continue;
        handle_client(client_fd);
    }

    ll_clear(&g_ll);
    csll_clear(&g_csll);
    bt_clear(&g_bt);
    bst_clear(&g_bst);
    avl_clear(&g_avl);
    CLOSE_SOCK(server_fd);
#ifdef _WIN32
    WSACleanup();
#endif
    return 0;
}
