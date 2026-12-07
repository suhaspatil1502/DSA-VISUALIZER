#include "dsa.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>

/* =========================================================================
 * Module 2: The Queue (FIFO)
 * Track representation: index 0 = REAR (left entry), count - 1 = FRONT (right exit)
 * ========================================================================= */
void queue_init(Queue *q) {
    q->count = 0;
}

int queue_enqueue(Queue *q, int val) {
    if (q->count >= QUEUE_MAX_CAPACITY) {
        return 0; /* Overflow */
    }
    /* Shift elements right so new element enters at REAR (index 0) */
    for (int i = q->count; i > 0; i--) {
        q->items[i] = q->items[i - 1];
    }
    q->items[0] = val;
    q->count++;
    return 1;
}

int queue_dequeue(Queue *q, int *out_val) {
    if (q->count <= 0) {
        return 0; /* Underflow */
    }
    /* Front element exits from the right (index count - 1) */
    if (out_val) *out_val = q->items[q->count - 1];
    q->count--;
    return 1;
}

int queue_peek_front(const Queue *q, int *out_val) {
    if (q->count <= 0) return 0;
    if (out_val) *out_val = q->items[q->count - 1];
    return 1;
}

int queue_peek_rear(const Queue *q, int *out_val) {
    if (q->count <= 0) return 0;
    if (out_val) *out_val = q->items[0];
    return 1;
}

void queue_clear(Queue *q) {
    q->count = 0;
}

void queue_to_json(const Queue *q, StrBuf *sb, int ok, const char *error,
                   int has_val, int val, const char *action) {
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
    if (has_val) {
        sb_appendf(sb, ",\"value\":%d", val);
    }
    sb_appendf(sb, ",\"size\":%d,\"capacity\":%d", q->count, QUEUE_MAX_CAPACITY);
    if (q->count > 0) {
        sb_appendf(sb, ",\"front\":%d,\"rear\":%d", q->items[q->count - 1], q->items[0]);
    } else {
        sb_append(sb, ",\"front\":null,\"rear\":null");
    }
    sb_append(sb, ",\"items\":[");
    for (int i = 0; i < q->count; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_appendf(sb, "%d", q->items[i]);
    }
    sb_append(sb, "]}");
}

/* =========================================================================
 * Module 3: Singly Linked List (Real C malloc/free Heap Nodes)
 * ========================================================================= */
static void format_ptr_addr(const void *ptr, char *buf, size_t sz) {
    if (!buf || sz == 0) return;
    if (!ptr) {
        snprintf(buf, sz, "NULL");
        return;
    }
    /* Show compact real C heap address (last 6 hex digits for clean card display) */
    uintptr_t raw = (uintptr_t)ptr;
    snprintf(buf, sz, "0x%04X", (unsigned int)(raw & 0xFFFFU));
}

void ll_init(LinkedList *ll) {
    ll->head = NULL;
    ll->length = 0;
}

void ll_seed_default(LinkedList *ll) {
    ll_clear(ll);
    ll_insert_tail(ll, 14, NULL, 0);
    ll_insert_tail(ll, 28, NULL, 0);
    ll_insert_tail(ll, 42, NULL, 0);
}

void ll_clear(LinkedList *ll) {
    LLNode *curr = ll->head;
    while (curr) {
        LLNode *next = curr->next;
        free(curr);
        curr = next;
    }
    ll->head = NULL;
    ll->length = 0;
}

int ll_insert_head(LinkedList *ll, int val, char *out_addr, size_t addr_sz) {
    if (ll->length >= LL_MAX_NODES) return 0;
    LLNode *node = (LLNode *)malloc(sizeof(LLNode));
    if (!node) return 0;
    node->data = val;
    node->next = ll->head;
    ll->head = node;
    ll->length++;
    format_ptr_addr(node, out_addr, addr_sz);
    return 1;
}

int ll_insert_tail(LinkedList *ll, int val, char *out_addr, size_t addr_sz) {
    if (ll->length >= LL_MAX_NODES) return 0;
    LLNode *node = (LLNode *)malloc(sizeof(LLNode));
    if (!node) return 0;
    node->data = val;
    node->next = NULL;

    if (!ll->head) {
        ll->head = node;
    } else {
        LLNode *curr = ll->head;
        while (curr->next) curr = curr->next;
        curr->next = node;
    }
    ll->length++;
    format_ptr_addr(node, out_addr, addr_sz);
    return 1;
}

int ll_insert_at(LinkedList *ll, int val, int index, char *out_addr, size_t addr_sz) {
    if (ll->length >= LL_MAX_NODES) return -2; /* Overflow */
    if (index < 0 || index > ll->length) return -1; /* Invalid index */
    if (index == 0) return ll_insert_head(ll, val, out_addr, addr_sz) ? 1 : 0;
    if (index == ll->length) return ll_insert_tail(ll, val, out_addr, addr_sz) ? 1 : 0;

    LLNode *node = (LLNode *)malloc(sizeof(LLNode));
    if (!node) return 0;
    node->data = val;

    LLNode *curr = ll->head;
    for (int i = 0; i < index - 1; i++) {
        curr = curr->next;
    }
    node->next = curr->next;
    curr->next = node;
    ll->length++;
    format_ptr_addr(node, out_addr, addr_sz);
    return 1;
}

int ll_delete_head(LinkedList *ll, int *out_val) {
    if (!ll->head) return 0;
    LLNode *tmp = ll->head;
    if (out_val) *out_val = tmp->data;
    ll->head = tmp->next;
    free(tmp);
    ll->length--;
    return 1;
}

int ll_delete_tail(LinkedList *ll, int *out_val) {
    if (!ll->head) return 0;
    if (!ll->head->next) {
        if (out_val) *out_val = ll->head->data;
        free(ll->head);
        ll->head = NULL;
        ll->length = 0;
        return 1;
    }
    LLNode *curr = ll->head;
    while (curr->next && curr->next->next) {
        curr = curr->next;
    }
    if (out_val) *out_val = curr->next->data;
    free(curr->next);
    curr->next = NULL;
    ll->length--;
    return 1;
}

int ll_delete_value(LinkedList *ll, int val, int *out_index) {
    if (!ll->head) return -1; /* Empty */
    if (ll->head->data == val) {
        LLNode *tmp = ll->head;
        ll->head = tmp->next;
        free(tmp);
        ll->length--;
        if (out_index) *out_index = 0;
        return 1;
    }
    LLNode *curr = ll->head;
    int idx = 1;
    while (curr->next && curr->next->data != val) {
        curr = curr->next;
        idx++;
    }
    if (!curr->next) return 0; /* Not found */
    LLNode *target = curr->next;
    curr->next = target->next;
    free(target);
    ll->length--;
    if (out_index) *out_index = idx;
    return 1;
}

int ll_search(const LinkedList *ll, int val, int *out_index, char *out_addr, size_t addr_sz) {
    const LLNode *curr = ll->head;
    int idx = 0;
    while (curr) {
        if (curr->data == val) {
            if (out_index) *out_index = idx;
            format_ptr_addr(curr, out_addr, addr_sz);
            return 1;
        }
        curr = curr->next;
        idx++;
    }
    if (out_index) *out_index = -1;
    return 0;
}

void ll_to_json(const LinkedList *ll, StrBuf *sb, int ok, const char *error,
                const char *action, int extra_val, int extra_idx, const char *extra_addr) {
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
    sb_appendf(sb, ",\"length\":%d,\"maxNodes\":%d", ll->length, LL_MAX_NODES);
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
    const LLNode *curr = ll->head;
    int i = 0;
    char addr_buf[32];
    char next_buf[32];
    while (curr) {
        if (i > 0) sb_append(sb, ",");
        format_ptr_addr(curr, addr_buf, sizeof(addr_buf));
        format_ptr_addr(curr->next, next_buf, sizeof(next_buf));
        sb_appendf(sb, "{\"index\":%d,\"data\":%d,\"addr\":", i, curr->data);
        sb_append_json_str(sb, addr_buf);
        sb_append(sb, ",\"nextAddr\":");
        sb_append_json_str(sb, next_buf);
        sb_append(sb, "}");
        curr = curr->next;
        i++;
    }
    sb_append(sb, "]}");
}
