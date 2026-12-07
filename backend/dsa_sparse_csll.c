#include "dsa.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

/* =========================================================================
 * Module 5: Sparse Matrix (Triplet Representation + Fast Transpose)
 * ========================================================================= */
void sparse_init(SparseMatrix *sm) {
    sparse_load_preset(sm, 1);
}

void sparse_clear(SparseMatrix *sm) {
    for (int r = 0; r < SPARSE_MAX_DIM; r++) {
        for (int c = 0; c < SPARSE_MAX_DIM; c++) {
            sm->grid[r][c] = 0;
        }
    }
}

void sparse_load_preset(SparseMatrix *sm, int preset_id) {
    sparse_clear(sm);
    if (preset_id == 2) {
        sm->rows = 5;
        sm->cols = 5;
        sm->grid[0][0] = 15;
        sm->grid[1][3] = 22;
        sm->grid[2][2] = 9;
        sm->grid[3][1] = 45;
        sm->grid[4][4] = 18;
        sm->grid[0][4] = -7;
    } else {
        sm->rows = 4;
        sm->cols = 5;
        sm->grid[0][1] = 12;
        sm->grid[0][4] = 8;
        sm->grid[1][2] = 25;
        sm->grid[2][0] = 7;
        sm->grid[3][3] = 41;
    }
}

int sparse_set(SparseMatrix *sm, int r, int c, int val) {
    if (r < 0 || r >= sm->rows || c < 0 || c >= sm->cols) {
        return 0;
    }
    sm->grid[r][c] = val;
    return 1;
}

void sparse_fast_transpose(SparseMatrix *sm) {
    int total_cells = SPARSE_MAX_DIM * SPARSE_MAX_DIM;
    SparseTriplet a[SPARSE_MAX_DIM * SPARSE_MAX_DIM];
    SparseTriplet b[SPARSE_MAX_DIM * SPARSE_MAX_DIM];
    int nz = 0;

    for (int r = 0; r < sm->rows; r++) {
        for (int c = 0; c < sm->cols; c++) {
            if (sm->grid[r][c] != 0 && nz < total_cells) {
                a[nz].row = r;
                a[nz].col = c;
                a[nz].val = sm->grid[r][c];
                nz++;
            }
        }
    }

    int row_terms[SPARSE_MAX_DIM];
    int starting_pos[SPARSE_MAX_DIM];
    for (int i = 0; i < sm->cols; i++) {
        row_terms[i] = 0;
        starting_pos[i] = 0;
    }

    for (int i = 0; i < nz; i++) {
        row_terms[a[i].col]++;
    }

    starting_pos[0] = 0;
    for (int i = 1; i < sm->cols; i++) {
        starting_pos[i] = starting_pos[i - 1] + row_terms[i - 1];
    }

    for (int i = 0; i < nz; i++) {
        int j = starting_pos[a[i].col]++;
        b[j].row = a[i].col;
        b[j].col = a[i].row;
        b[j].val = a[i].val;
    }

    int old_rows = sm->rows;
    int old_cols = sm->cols;
    sparse_clear(sm);
    sm->rows = old_cols;
    sm->cols = old_rows;
    for (int i = 0; i < nz; i++) {
        sm->grid[b[i].row][b[i].col] = b[i].val;
    }
}

void sparse_to_json(const SparseMatrix *sm, StrBuf *sb, int ok, const char *action,
                    const char *message, int search_val, int has_search) {
    SparseTriplet triplets[SPARSE_MAX_DIM * SPARSE_MAX_DIM];
    int nz = 0;
    for (int r = 0; r < sm->rows; r++) {
        for (int c = 0; c < sm->cols; c++) {
            if (sm->grid[r][c] != 0) {
                triplets[nz].row = r;
                triplets[nz].col = c;
                triplets[nz].val = sm->grid[r][c];
                nz++;
            }
        }
    }

    int total = sm->rows * sm->cols;
    int triplet_slots = (nz + 1) * 3; /* header (rows, cols, nz) + nz entries */
    int savings_pct = (total > 0) ? (int)(((double)(total - triplet_slots) / (double)total) * 100.0) : 0;
    double density = (total > 0) ? ((double)nz / (double)total) * 100.0 : 0.0;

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

    sb_appendf(sb, ",\"rows\":%d,\"cols\":%d,\"totalCells\":%d,\"nonZero\":%d,\"density\":%.1f,\"savingsPct\":%d",
               sm->rows, sm->cols, total, nz, density, savings_pct);

    sb_append(sb, ",\"grid\":[");
    for (int r = 0; r < sm->rows; r++) {
        if (r > 0) sb_append(sb, ",");
        sb_append(sb, "[");
        for (int c = 0; c < sm->cols; c++) {
            if (c > 0) sb_append(sb, ",");
            sb_appendf(sb, "%d", sm->grid[r][c]);
        }
        sb_append(sb, "]");
    }
    sb_append(sb, "]");

    sb_append(sb, ",\"triplets\":[");
    for (int i = 0; i < nz; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_appendf(sb, "{\"index\":%d,\"row\":%d,\"col\":%d,\"val\":%d}",
                   i + 1, triplets[i].row, triplets[i].col, triplets[i].val);
    }
    sb_append(sb, "]");

    sb_append(sb, ",\"matches\":[");
    if (has_search) {
        int mcount = 0;
        for (int r = 0; r < sm->rows; r++) {
            for (int c = 0; c < sm->cols; c++) {
                if (sm->grid[r][c] == search_val) {
                    if (mcount > 0) sb_append(sb, ",");
                    sb_appendf(sb, "{\"row\":%d,\"col\":%d,\"val\":%d}", r, c, sm->grid[r][c]);
                    mcount++;
                }
            }
        }
    }
    sb_append(sb, "]}");
}

/* =========================================================================
 * Module 6: Circular Singly Linked List (CSLL - Real C malloc/free)
 * ========================================================================= */
static void csll_format_addr(const void *ptr, char *buf, size_t sz) {
    if (!buf || sz == 0) return;
    if (!ptr) {
        snprintf(buf, sz, "NULL");
        return;
    }
    uintptr_t raw = (uintptr_t)ptr;
    snprintf(buf, sz, "0x%04X", (unsigned int)(raw & 0xFFFFU));
}

void csll_init(CircularList *cl) {
    cl->head = NULL;
    cl->tail = NULL;
    cl->length = 0;
}

void csll_clear(CircularList *cl) {
    if (!cl->head) {
        cl->tail = NULL;
        cl->length = 0;
        return;
    }
    CSLLNode *curr = cl->head;
    for (int i = 0; i < cl->length && curr; i++) {
        CSLLNode *next = curr->next;
        free(curr);
        curr = next;
    }
    cl->head = NULL;
    cl->tail = NULL;
    cl->length = 0;
}

void csll_seed_default(CircularList *cl) {
    csll_clear(cl);
    csll_insert_tail(cl, 10, NULL, 0);
    csll_insert_tail(cl, 20, NULL, 0);
    csll_insert_tail(cl, 30, NULL, 0);
}

int csll_insert_head(CircularList *cl, int val, char *out_addr, size_t addr_sz) {
    if (cl->length >= CSLL_MAX_NODES) return 0;
    CSLLNode *node = (CSLLNode *)malloc(sizeof(CSLLNode));
    if (!node) return 0;
    node->data = val;

    if (!cl->head) {
        cl->head = node;
        cl->tail = node;
        node->next = node; /* Self-loop for 1-node CSLL */
    } else {
        node->next = cl->head;
        cl->head = node;
        cl->tail->next = cl->head; /* Maintain circular link */
    }
    cl->length++;
    csll_format_addr(node, out_addr, addr_sz);
    return 1;
}

int csll_insert_tail(CircularList *cl, int val, char *out_addr, size_t addr_sz) {
    if (cl->length >= CSLL_MAX_NODES) return 0;
    CSLLNode *node = (CSLLNode *)malloc(sizeof(CSLLNode));
    if (!node) return 0;
    node->data = val;

    if (!cl->head) {
        cl->head = node;
        cl->tail = node;
        node->next = node;
    } else {
        node->next = cl->head;
        cl->tail->next = node;
        cl->tail = node;
    }
    cl->length++;
    csll_format_addr(node, out_addr, addr_sz);
    return 1;
}

int csll_insert_at(CircularList *cl, int val, int index, char *out_addr, size_t addr_sz) {
    if (cl->length >= CSLL_MAX_NODES) return -2;
    if (index < 0 || index > cl->length) return -1;
    if (index == 0) return csll_insert_head(cl, val, out_addr, addr_sz) ? 1 : 0;
    if (index == cl->length) return csll_insert_tail(cl, val, out_addr, addr_sz) ? 1 : 0;

    CSLLNode *node = (CSLLNode *)malloc(sizeof(CSLLNode));
    if (!node) return 0;
    node->data = val;

    CSLLNode *curr = cl->head;
    for (int i = 0; i < index - 1; i++) {
        curr = curr->next;
    }
    node->next = curr->next;
    curr->next = node;
    cl->length++;
    csll_format_addr(node, out_addr, addr_sz);
    return 1;
}

int csll_delete_head(CircularList *cl, int *out_val) {
    if (!cl->head) return 0;
    CSLLNode *tmp = cl->head;
    if (out_val) *out_val = tmp->data;

    if (cl->length == 1) {
        free(tmp);
        cl->head = NULL;
        cl->tail = NULL;
        cl->length = 0;
        return 1;
    }

    cl->head = tmp->next;
    cl->tail->next = cl->head;
    free(tmp);
    cl->length--;
    return 1;
}

int csll_delete_tail(CircularList *cl, int *out_val) {
    if (!cl->head) return 0;
    if (cl->length == 1) {
        if (out_val) *out_val = cl->head->data;
        free(cl->head);
        cl->head = NULL;
        cl->tail = NULL;
        cl->length = 0;
        return 1;
    }

    CSLLNode *prev = cl->head;
    while (prev->next != cl->tail) {
        prev = prev->next;
    }
    if (out_val) *out_val = cl->tail->data;
    free(cl->tail);
    cl->tail = prev;
    cl->tail->next = cl->head;
    cl->length--;
    return 1;
}

int csll_delete_value(CircularList *cl, int val, int *out_index) {
    if (!cl->head) return -1;
    if (cl->head->data == val) {
        if (out_index) *out_index = 0;
        return csll_delete_head(cl, NULL) ? 1 : 0;
    }

    CSLLNode *prev = cl->head;
    CSLLNode *curr = cl->head->next;
    int idx = 1;
    while (curr != cl->head) {
        if (curr->data == val) {
            prev->next = curr->next;
            if (curr == cl->tail) {
                cl->tail = prev;
            }
            free(curr);
            cl->length--;
            if (out_index) *out_index = idx;
            return 1;
        }
        prev = curr;
        curr = curr->next;
        idx++;
    }
    return 0;
}

int csll_search(const CircularList *cl, int val, int *out_index, char *out_addr, size_t addr_sz) {
    if (!cl->head) {
        if (out_index) *out_index = -1;
        return 0;
    }
    const CSLLNode *curr = cl->head;
    for (int i = 0; i < cl->length; i++) {
        if (curr->data == val) {
            if (out_index) *out_index = i;
            csll_format_addr(curr, out_addr, addr_sz);
            return 1;
        }
        curr = curr->next;
    }
    if (out_index) *out_index = -1;
    return 0;
}

void csll_to_json(const CircularList *cl, StrBuf *sb, int ok, const char *error,
                  const char *action, int extra_val, int extra_idx, const char *extra_addr) {
    char head_buf[32];
    char tail_next_buf[32];
    csll_format_addr(cl->head, head_buf, sizeof(head_buf));
    csll_format_addr(cl->tail ? cl->tail->next : NULL, tail_next_buf, sizeof(tail_next_buf));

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
    sb_appendf(sb, ",\"length\":%d,\"maxNodes\":%d,\"headAddr\":", cl->length, CSLL_MAX_NODES);
    sb_append_json_str(sb, head_buf);
    sb_append(sb, ",\"tailNextAddr\":");
    sb_append_json_str(sb, tail_next_buf);

    if (extra_idx >= -1 && action &&
        (strcmp(action, "search") == 0 || strcmp(action, "insert_at") == 0 ||
         strcmp(action, "delete_value") == 0 || strcmp(action, "insert_head") == 0 ||
         strcmp(action, "insert_tail") == 0 || strcmp(action, "delete_head") == 0 ||
         strcmp(action, "delete_tail") == 0)) {
        sb_appendf(sb, ",\"value\":%d,\"index\":%d", extra_val, extra_idx);
        if (extra_addr && extra_addr[0]) {
            sb_append(sb, ",\"addr\":");
            sb_append_json_str(sb, extra_addr);
        }
    }

    sb_append(sb, ",\"nodes\":[");
    const CSLLNode *curr = cl->head;
    char addr_buf[32];
    char next_buf[32];
    for (int i = 0; i < cl->length && curr; i++) {
        if (i > 0) sb_append(sb, ",");
        csll_format_addr(curr, addr_buf, sizeof(addr_buf));
        csll_format_addr(curr->next, next_buf, sizeof(next_buf));
        sb_appendf(sb, "{\"index\":%d,\"data\":%d,\"addr\":", i, curr->data);
        sb_append_json_str(sb, addr_buf);
        sb_append(sb, ",\"nextAddr\":");
        sb_append_json_str(sb, next_buf);
        sb_append(sb, "}");
        curr = curr->next;
    }
    sb_append(sb, "]}");
}
