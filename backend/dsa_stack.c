#include "dsa.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdarg.h>
#include <ctype.h>
#include <math.h>

/* =========================================================================
 * Dynamic String Builder Implementation
 * ========================================================================= */
void sb_init(StrBuf *sb, size_t initial_cap) {
    if (initial_cap < 256) initial_cap = 256;
    sb->data = (char *)malloc(initial_cap);
    sb->len = 0;
    sb->cap = initial_cap;
    if (sb->data) sb->data[0] = '\0';
}

void sb_free(StrBuf *sb) {
    if (sb->data) {
        free(sb->data);
        sb->data = NULL;
    }
    sb->len = 0;
    sb->cap = 0;
}

static void sb_ensure(StrBuf *sb, size_t extra) {
    if (!sb->data) return;
    if (sb->len + extra + 1 <= sb->cap) return;
    size_t new_cap = sb->cap * 2;
    while (new_cap < sb->len + extra + 1) new_cap *= 2;
    char *next = (char *)realloc(sb->data, new_cap);
    if (!next) return;
    sb->data = next;
    sb->cap = new_cap;
}

void sb_append(StrBuf *sb, const char *str) {
    if (!str || !sb->data) return;
    size_t n = strlen(str);
    sb_ensure(sb, n);
    memcpy(sb->data + sb->len, str, n + 1);
    sb->len += n;
}

void sb_appendf(StrBuf *sb, const char *fmt, ...) {
    if (!sb->data) return;
    va_list args, args_copy;
    va_start(args, fmt);
    va_copy(args_copy, args);
    int needed = vsnprintf(NULL, 0, fmt, args);
    va_end(args);
    if (needed > 0) {
        sb_ensure(sb, (size_t)needed);
        vsnprintf(sb->data + sb->len, sb->cap - sb->len, fmt, args_copy);
        sb->len += (size_t)needed;
    }
    va_end(args_copy);
}

void sb_append_json_str(StrBuf *sb, const char *str) {
    sb_append(sb, "\"");
    if (str) {
        for (const char *p = str; *p; p++) {
            unsigned char c = (unsigned char)*p;
            if (c == '"') sb_append(sb, "\\\"");
            else if (c == '\\') sb_append(sb, "\\\\");
            else if (c == '\n') sb_append(sb, "\\n");
            else if (c == '\r') sb_append(sb, "\\r");
            else if (c == '\t') sb_append(sb, "\\t");
            else if (c < 0x20) sb_appendf(sb, "\\u%04x", c);
            else {
                char buf[2] = { (char)c, '\0' };
                sb_append(sb, buf);
            }
        }
    }
    sb_append(sb, "\"");
}

/* =========================================================================
 * Module 1.1: Core Stack Operations (LIFO)
 * ========================================================================= */
void stack_init(Stack *s) {
    s->top = -1;
}

int stack_push(Stack *s, int val) {
    if (s->top >= STACK_MAX_CAPACITY - 1) {
        return 0; /* Overflow */
    }
    s->items[++s->top] = val;
    return 1;
}

int stack_pop(Stack *s, int *out_val) {
    if (s->top < 0) {
        return 0; /* Underflow */
    }
    if (out_val) *out_val = s->items[s->top];
    s->top--;
    return 1;
}

int stack_peek(const Stack *s, int *out_val) {
    if (s->top < 0) {
        return 0; /* Underflow */
    }
    if (out_val) *out_val = s->items[s->top];
    return 1;
}

void stack_clear(Stack *s) {
    s->top = -1;
}

void stack_to_json(const Stack *s, StrBuf *sb, int ok, const char *error,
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
    sb_appendf(sb, ",\"size\":%d,\"capacity\":%d,\"topIndex\":%d",
               s->top + 1, STACK_MAX_CAPACITY, s->top);
    if (s->top >= 0) {
        sb_appendf(sb, ",\"top\":%d", s->items[s->top]);
    } else {
        sb_append(sb, ",\"top\":null");
    }
    sb_append(sb, ",\"items\":[");
    for (int i = 0; i <= s->top; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_appendf(sb, "%d", s->items[i]);
    }
    sb_append(sb, "]}");
}

/* =========================================================================
 * Module 1.2: Infix to Postfix Conversion (Shunting-Yard in C)
 * ========================================================================= */
static int get_precedence(char op) {
    if (op == '^') return 3;
    if (op == '*' || op == '/') return 2;
    if (op == '+' || op == '-') return 1;
    return 0;
}

static void append_char_array_json(StrBuf *sb, const char *arr, int len) {
    sb_append(sb, "[");
    for (int i = 0; i < len; i++) {
        if (i > 0) sb_append(sb, ",");
        char tmp[2] = { arr[i], '\0' };
        sb_append_json_str(sb, tmp);
    }
    sb_append(sb, "]");
}

static void append_infix_step(StrBuf *sb, int *step_count, int scanned_idx,
                              char token, const char *stack, int stack_len,
                              const char *output, int output_len,
                              const char *narration, const char *rule) {
    if (*step_count > 0) sb_append(sb, ",");
    (*step_count)++;

    sb_appendf(sb, "{\"scannedIdx\":%d,\"token\":", scanned_idx);
    if (token) {
        char t[2] = { token, '\0' };
        sb_append_json_str(sb, t);
    } else {
        sb_append(sb, "null");
    }
    sb_append(sb, ",\"stack\":");
    append_char_array_json(sb, stack, stack_len);
    sb_append(sb, ",\"output\":");
    append_char_array_json(sb, output, output_len);
    sb_append(sb, ",\"narration\":");
    sb_append_json_str(sb, narration);
    sb_append(sb, ",\"rule\":");
    sb_append_json_str(sb, rule);
    sb_append(sb, "}");
}

void infix_to_postfix_json(const char *expr, StrBuf *sb) {
    char clean[256];
    int len = 0;
    if (expr) {
        for (const char *p = expr; *p && len < 250; p++) {
            if (!isspace((unsigned char)*p)) {
                clean[len++] = *p;
            }
        }
    }
    clean[len] = '\0';

    char stack[256];
    int stack_len = 0;
    char output[256];
    int output_len = 0;
    char narr[512];
    char rule[64];
    int step_count = 0;

    sb_append(sb, "{\"ok\":true,\"backend\":\"C\",\"expression\":");
    sb_append_json_str(sb, clean);
    sb_append(sb, ",\"steps\":[");

    snprintf(narr, sizeof(narr),
             "Ready to convert infix <strong>%s</strong> to postfix notation via C Shunting-Yard engine.", clean);
    append_infix_step(sb, &step_count, -1, 0, stack, stack_len, output, output_len,
                      narr, "INITIALIZING");

    for (int i = 0; i < len; i++) {
        char token = clean[i];
        if (isalnum((unsigned char)token)) {
            output[output_len++] = token;
            snprintf(narr, sizeof(narr),
                     "Operand <strong>'%c'</strong> encountered. Appending directly to output buffer.", token);
            append_infix_step(sb, &step_count, i, token, stack, stack_len, output, output_len,
                              narr, "OPERAND -> OUTPUT");
        } else if (token == '(') {
            stack[stack_len++] = token;
            snprintf(narr, sizeof(narr),
                     "Open bracket <strong>'('</strong> encountered. Pushing onto C operator stack.");
            append_infix_step(sb, &step_count, i, token, stack, stack_len, output, output_len,
                              narr, "PUSH '(' TO STACK");
        } else if (token == ')') {
            snprintf(narr, sizeof(narr),
                     "Closing bracket <strong>')'</strong> found. Unwinding stack until matching '('.");
            append_infix_step(sb, &step_count, i, token, stack, stack_len, output, output_len,
                              narr, "UNWIND TO '('");

            while (stack_len > 0 && stack[stack_len - 1] != '(') {
                char popped = stack[--stack_len];
                output[output_len++] = popped;
                snprintf(narr, sizeof(narr),
                         "Popped operator <strong>'%c'</strong> from stack to output.", popped);
                snprintf(rule, sizeof(rule), "POP '%c' -> OUTPUT", popped);
                append_infix_step(sb, &step_count, i, token, stack, stack_len, output, output_len,
                                  narr, rule);
            }
            if (stack_len > 0 && stack[stack_len - 1] == '(') {
                stack_len--;
                snprintf(narr, sizeof(narr),
                         "Matched and discarded <strong>'('</strong> from stack.");
                append_infix_step(sb, &step_count, i, token, stack, stack_len, output, output_len,
                                  narr, "DISCARD PAIR");
            }
        } else {
            int cur_prec = get_precedence(token);
            while (stack_len > 0 && stack[stack_len - 1] != '(' &&
                   get_precedence(stack[stack_len - 1]) >= cur_prec) {
                char popped = stack[--stack_len];
                output[output_len++] = popped;
                snprintf(narr, sizeof(narr),
                         "Top operator <strong>'%c'</strong> has precedence >= <strong>'%c'</strong>. Popping to output.",
                         popped, token);
                append_infix_step(sb, &step_count, i, token, stack, stack_len, output, output_len,
                                  narr, "POP PRECEDENCE >=");
            }
            stack[stack_len++] = token;
            snprintf(narr, sizeof(narr),
                     "Pushing operator <strong>'%c'</strong> (Precedence: %d) to C stack.", token, cur_prec);
            snprintf(rule, sizeof(rule), "PUSH '%c' (P=%d)", token, cur_prec);
            append_infix_step(sb, &step_count, i, token, stack, stack_len, output, output_len,
                              narr, rule);
        }
    }

    while (stack_len > 0) {
        char popped = stack[--stack_len];
        output[output_len++] = popped;
        snprintf(narr, sizeof(narr),
                 "End of expression. Flushing remaining operator <strong>'%c'</strong> to output.", popped);
        append_infix_step(sb, &step_count, len, 0, stack, stack_len, output, output_len,
                          narr, "FLUSH STACK");
    }

    output[output_len] = '\0';
    snprintf(narr, sizeof(narr),
             "Conversion complete! Postfix result: <strong>%s</strong>", output);
    append_infix_step(sb, &step_count, len, 0, stack, stack_len, output, output_len,
                      narr, "COMPLETE");

    sb_append(sb, "],\"result\":");
    sb_append_json_str(sb, output);
    sb_append(sb, "}");
}

/* =========================================================================
 * Module 1.3: Suffix (Postfix) Expression Evaluation in C
 * ========================================================================= */
static int is_operator_token(const char *t) {
    return t && t[0] && t[1] == '\0' &&
           (t[0] == '+' || t[0] == '-' || t[0] == '*' || t[0] == '/' || t[0] == '^');
}

static int is_number_token(const char *t, int *out_val) {
    if (!t || !t[0]) return 0;
    char *end = NULL;
    long v = strtol(t, &end, 10);
    if (end == t || *end != '\0') return 0;
    if (out_val) *out_val = (int)v;
    return 1;
}

static void append_eval_step(StrBuf *sb, int *step_count, int token_idx, const char *token,
                             const int *stack, int stack_len,
                             int has_chamber, int a, int b, char op, int has_res, int res,
                             const char *phase, const char *narration, const char *action) {
    if (*step_count > 0) sb_append(sb, ",");
    (*step_count)++;

    sb_appendf(sb, "{\"tokenIdx\":%d,\"token\":", token_idx);
    if (token) sb_append_json_str(sb, token);
    else sb_append(sb, "null");

    sb_append(sb, ",\"stack\":[");
    for (int i = 0; i < stack_len; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_appendf(sb, "%d", stack[i]);
    }
    sb_append(sb, "],\"chamber\":");
    if (!has_chamber) {
        sb_append(sb, "null");
    } else {
        char op_str[2] = { op, '\0' };
        sb_appendf(sb, "{\"a\":%d,\"b\":%d,\"op\":", a, b);
        sb_append_json_str(sb, op_str);
        if (has_res) {
            sb_appendf(sb, ",\"result\":%d", res);
        }
        sb_append(sb, ",\"phase\":");
        sb_append_json_str(sb, phase);
        sb_append(sb, "}");
    }
    sb_append(sb, ",\"narration\":");
    sb_append_json_str(sb, narration);
    sb_append(sb, ",\"action\":");
    sb_append_json_str(sb, action);
    sb_append(sb, "}");
}

void postfix_eval_json(const char *expr, StrBuf *sb) {
    char tokens[128][32];
    int token_count = 0;

    if (expr) {
        int has_space = (strchr(expr, ' ') != NULL || strchr(expr, '\t') != NULL);
        if (has_space) {
            const char *p = expr;
            while (*p && token_count < 128) {
                while (*p && isspace((unsigned char)*p)) p++;
                if (!*p) break;
                int k = 0;
                while (*p && !isspace((unsigned char)*p) && k < 31) {
                    tokens[token_count][k++] = *p++;
                }
                tokens[token_count][k] = '\0';
                token_count++;
            }
        } else {
            for (const char *p = expr; *p && token_count < 128; p++) {
                if (!isspace((unsigned char)*p)) {
                    tokens[token_count][0] = *p;
                    tokens[token_count][1] = '\0';
                    token_count++;
                }
            }
        }
    }

    int stack[128];
    int stack_len = 0;
    int step_count = 0;
    char narr[512];

    sb_append(sb, "{\"ok\":true,\"backend\":\"C\",\"tokens\":[");
    for (int i = 0; i < token_count; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_append_json_str(sb, tokens[i]);
    }
    sb_append(sb, "],\"steps\":[");

    snprintf(narr, sizeof(narr),
             "Ready to evaluate postfix expression via C arithmetic stack engine.");
    append_eval_step(sb, &step_count, -1, NULL, stack, stack_len,
                     0, 0, 0, 0, 0, 0, NULL, narr, "INIT");

    for (int i = 0; i < token_count; i++) {
        int num_val = 0;
        if (is_number_token(tokens[i], &num_val)) {
            if (stack_len < 128) stack[stack_len++] = num_val;
            snprintf(narr, sizeof(narr),
                     "Operand <strong>%d</strong> scanned. Pushing onto C evaluation stack.", num_val);
            append_eval_step(sb, &step_count, i, tokens[i], stack, stack_len,
                             0, 0, 0, 0, 0, 0, NULL, narr, "PUSH_OPERAND");
        } else if (is_operator_token(tokens[i])) {
            char op = tokens[i][0];
            if (stack_len < 2) {
                snprintf(narr, sizeof(narr),
                         "Error: Insufficient operands for operator <strong>'%c'</strong>.", op);
                append_eval_step(sb, &step_count, i, tokens[i], stack, stack_len,
                                 0, 0, 0, 0, 0, 0, NULL, narr, "ERROR");
                break;
            }
            int b = stack[--stack_len];
            int a = stack[--stack_len];

            snprintf(narr, sizeof(narr),
                     "Operator <strong>'%c'</strong> encountered. Detaching top operands: <strong>%d</strong> and <strong>%d</strong> into chamber.",
                     op, a, b);
            append_eval_step(sb, &step_count, i, tokens[i], stack, stack_len,
                             1, a, b, op, 0, 0, "DETACH", narr, "DETACH");

            int res = 0;
            if (op == '+') res = a + b;
            else if (op == '-') res = a - b;
            else if (op == '*') res = a * b;
            else if (op == '/') res = (b != 0) ? (a / b) : 0;
            else if (op == '^') res = (int)pow((double)a, (double)b);

            snprintf(narr, sizeof(narr),
                     "Calculated in C: <strong>%d %c %d = %d</strong>. Merging operands!",
                     a, op, b, res);
            append_eval_step(sb, &step_count, i, tokens[i], stack, stack_len,
                             1, a, b, op, 1, res, "MERGE", narr, "CALCULATE");

            stack[stack_len++] = res;
            snprintf(narr, sizeof(narr),
                     "Pushed computed result <strong>%d</strong> back onto stack.", res);
            append_eval_step(sb, &step_count, i, tokens[i], stack, stack_len,
                             0, 0, 0, 0, 0, 0, NULL, narr, "PUSH_RESULT");
        }
    }

    if (stack_len == 1) {
        snprintf(narr, sizeof(narr),
                 "Evaluation complete! Final C-computed result is <strong>%d</strong>.", stack[0]);
        append_eval_step(sb, &step_count, token_count, NULL, stack, stack_len,
                         0, 0, 0, 0, 0, 0, NULL, narr, "COMPLETE");
    }

    sb_append(sb, "],\"result\":");
    if (stack_len >= 1) sb_appendf(sb, "%d", stack[stack_len - 1]);
    else sb_append(sb, "null");
    sb_append(sb, "}");
}

/* =========================================================================
 * Module 1.4: Greatest Common Divisor (Euclidean Recursion Call Stack)
 * ========================================================================= */
typedef struct {
    int depth;
    int a;
    int b;
    int has_rem;
    int remainder;
    int is_base;
    int has_ret;
    int return_value;
} GcdFrame;

static void append_gcd_step(StrBuf *sb, int *step_count, const char *phase,
                            int depth, const GcdFrame *frames, int frame_count,
                            const char *narration, int highlight_depth) {
    if (*step_count > 0) sb_append(sb, ",");
    (*step_count)++;

    sb_append(sb, "{\"phase\":");
    sb_append_json_str(sb, phase);
    sb_appendf(sb, ",\"depth\":%d,\"highlightDepth\":%d,\"calls\":[", depth, highlight_depth);

    for (int i = 0; i < frame_count; i++) {
        if (i > 0) sb_append(sb, ",");
        sb_appendf(sb, "{\"depth\":%d,\"a\":%d,\"b\":%d,\"remainder\":",
                   frames[i].depth, frames[i].a, frames[i].b);
        if (frames[i].has_rem) sb_appendf(sb, "%d", frames[i].remainder);
        else sb_append(sb, "null");
        sb_appendf(sb, ",\"isBase\":%s,\"returnValue\":",
                   frames[i].is_base ? "true" : "false");
        if (frames[i].has_ret) sb_appendf(sb, "%d", frames[i].return_value);
        else sb_append(sb, "null");
        sb_append(sb, "}");
    }

    sb_append(sb, "],\"narration\":");
    sb_append_json_str(sb, narration);
    sb_append(sb, "}");
}

static int gcd_recurse_record(int a, int b, int depth, GcdFrame *frames,
                              int *frame_count, StrBuf *sb, int *step_count) {
    char narr[512];
    int idx = (*frame_count)++;
    frames[idx].depth = depth;
    frames[idx].a = a;
    frames[idx].b = b;

    if (b == 0) {
        frames[idx].has_rem = 0;
        frames[idx].remainder = 0;
        frames[idx].is_base = 1;
        frames[idx].has_ret = 1;
        frames[idx].return_value = a;

        snprintf(narr, sizeof(narr),
                 "Base Case reached in C: <strong>b = 0</strong>! GCD is <strong>%d</strong>. Beginning stack unwind.", a);
        append_gcd_step(sb, step_count, "CALL", depth, frames, *frame_count, narr, depth);
        return a;
    }

    int rem = a % b;
    frames[idx].has_rem = 1;
    frames[idx].remainder = rem;
    frames[idx].is_base = 0;
    frames[idx].has_ret = 0;
    frames[idx].return_value = 0;

    snprintf(narr, sizeof(narr),
             "C Call <strong>gcd(%d, %d)</strong>: %d %% %d = %d. Stacking recursive frame.",
             a, b, a, b, rem);
    append_gcd_step(sb, step_count, "CALL", depth, frames, *frame_count, narr, depth);

    int res = gcd_recurse_record(b, rem, depth + 1, frames, frame_count, sb, step_count);

    frames[idx].has_ret = 1;
    frames[idx].return_value = res;
    snprintf(narr, sizeof(narr),
             "Frame depth [%d] resolved: <strong>gcd(%d, %d) returns %d</strong> downwards.",
             depth, a, b, res);
    append_gcd_step(sb, step_count, "RESOLVE", depth, frames, *frame_count, narr, depth);
    return res;
}

void gcd_steps_json(int a, int b, StrBuf *sb) {
    if (a < 0) a = -a;
    if (b < 0) b = -b;

    GcdFrame frames[64];
    int frame_count = 0;
    int step_count = 0;

    sb_appendf(sb, "{\"ok\":true,\"backend\":\"C\",\"a\":%d,\"b\":%d,\"steps\":[", a, b);
    int final_gcd = gcd_recurse_record(a, b, 0, frames, &frame_count, sb, &step_count);

    /* Ensure base case frame also emits its explicit RESOLVE step if frame_count >= 1 */
    char narr[512];
    snprintf(narr, sizeof(narr),
             "Euclidean Algorithm complete! Final C result: <strong>gcd(%d, %d) = %d</strong>.",
             a, b, final_gcd);
    append_gcd_step(sb, &step_count, "COMPLETE", 0, frames, frame_count, narr, -1);

    sb_appendf(sb, "],\"result\":%d}", final_gcd);
}

/* =========================================================================
 * Module 1.5: Tower of Hanoi Recursive Solver in C
 * ========================================================================= */
static void hanoi_solve_rec(int n, char from, char to, char aux, StrBuf *sb, int *move_count) {
    if (n <= 0) return;
    if (n == 1) {
        if (*move_count > 0) sb_append(sb, ",");
        (*move_count)++;
        sb_appendf(sb, "{\"disk\":1,\"from\":\"%c\",\"to\":\"%c\"}", from, to);
        return;
    }
    hanoi_solve_rec(n - 1, from, aux, to, sb, move_count);
    if (*move_count > 0) sb_append(sb, ",");
    (*move_count)++;
    sb_appendf(sb, "{\"disk\":%d,\"from\":\"%c\",\"to\":\"%c\"}", n, from, to);
    hanoi_solve_rec(n - 1, aux, to, from, sb, move_count);
}

void hanoi_moves_json(int n, StrBuf *sb) {
    if (n < 1) n = 1;
    if (n > 6) n = 6;

    int min_moves = (1 << n) - 1;
    int move_count = 0;

    sb_appendf(sb, "{\"ok\":true,\"backend\":\"C\",\"disks\":%d,\"minMoves\":%d,\"moves\":[",
               n, min_moves);
    hanoi_solve_rec(n, 'A', 'C', 'B', sb, &move_count);
    sb_append(sb, "]}");
}
