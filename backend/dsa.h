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
 * Module 1.1: Core Stack (LIFO)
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

/* =========================================================================
 * Module 1.2: Infix to Postfix Conversion (Shunting-Yard)
 * ========================================================================= */
void infix_to_postfix_json(const char *expr, StrBuf *sb);

/* =========================================================================
 * Module 1.3: Suffix (Postfix) Expression Evaluation
 * ========================================================================= */
void postfix_eval_json(const char *expr, StrBuf *sb);

/* =========================================================================
 * Module 1.4: Greatest Common Divisor (Euclidean Algorithm Call Stack)
 * ========================================================================= */
void gcd_steps_json(int a, int b, StrBuf *sb);

/* =========================================================================
 * Module 1.5: Tower of Hanoi Recursive Solver
 * ========================================================================= */
void hanoi_moves_json(int n, StrBuf *sb);

/* =========================================================================
 * Module 2: The Queue (FIFO)
 * ========================================================================= */
#define QUEUE_MAX_CAPACITY 7

typedef struct {
    int items[QUEUE_MAX_CAPACITY]; /* index 0 = REAR, count-1 = FRONT (matches visualizer track) */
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
 * Module 3: Singly Linked List (Real malloc/free heap nodes & addresses)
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

#endif /* DSA_H */
