/**
 * Reference Code Implementations (C, C++, Python, JavaScript)
 * Rendered in the Agency Code Inspector
 */

const CODE_DATABASE = {
  stack_core: {
    title: "The Stack (LIFO) Operations",
    c: `/* Pure C99 Stack Implementation (LIFO) */
#include <stdio.h>
#define MAX_SIZE 6

typedef struct {
    int items[MAX_SIZE];
    int top;
} Stack;

void stack_init(Stack *s) { s->top = -1; }

int stack_push(Stack *s, int x) {
    if (s->top >= MAX_SIZE - 1) return 0; /* Overflow */
    s->items[++s->top] = x;
    return 1;
}

int stack_pop(Stack *s, int *out) {
    if (s->top < 0) return 0; /* Underflow */
    *out = s->items[s->top--];
    return 1;
}

int stack_peek(const Stack *s, int *out) {
    if (s->top < 0) return 0;
    *out = s->items[s->top];
    return 1;
}`,
    cpp: `// C++ Stack Implementation using Array
#include <iostream>
using namespace std;

#define MAX_SIZE 6

class Stack {
    int top;
    int arr[MAX_SIZE];
public:
    Stack() { top = -1; }

    bool push(int x) {
        if (top >= (MAX_SIZE - 1)) {
            cout << "Stack Overflow!\\n";
            return false;
        }
        arr[++top] = x;
        return true;
    }

    int pop() {
        if (top < 0) {
            cout << "Stack Underflow!\\n";
            return -1;
        }
        return arr[top--];
    }

    int peek() {
        if (top < 0) return -1;
        return arr[top];
    }

    bool isEmpty() { return top < 0; }
};`,
    python: `# Python Stack Implementation (LIFO)
class Stack:
    def __init__(self, max_size=6):
        self.items = []
        self.max_size = max_size

    def push(self, item):
        if len(self.items) >= self.max_size:
            raise OverflowError("Stack Overflow")
        self.items.append(item)

    def pop(self):
        if not self.items:
            raise IndexError("Stack Underflow")
        return self.items.pop()

    def peek(self):
        return self.items[-1] if self.items else None`,
    javascript: `// Modern JavaScript Stack (LIFO)
class Stack {
  constructor(maxSize = 6) {
    this.items = [];
    this.maxSize = maxSize;
  }

  push(element) {
    if (this.items.length >= this.maxSize) throw new Error("Stack Overflow");
    this.items.push(element);
    return true;
  }

  pop() {
    if (!this.items.length) throw new Error("Stack Underflow");
    return this.items.pop();
  }

  peek() { return this.items[this.items.length - 1]; }
}`
  },

  infix_postfix: {
    title: "Infix to Postfix (Shunting-Yard Algorithm)",
    c: `/* Pure C99 Infix to Postfix (Shunting-Yard) */
#include <ctype.h>
#include <string.h>

int precedence(char op) {
    if (op == '^') return 3;
    if (op == '*' || op == '/') return 2;
    if (op == '+' || op == '-') return 1;
    return 0;
}

void infix_to_postfix(const char *infix, char *postfix) {
    char stack[256];
    int top = -1, k = 0;

    for (int i = 0; infix[i]; i++) {
        char c = infix[i];
        if (isspace((unsigned char)c)) continue;
        if (isalnum((unsigned char)c)) {
            postfix[k++] = c;
        } else if (c == '(') {
            stack[++top] = c;
        } else if (c == ')') {
            while (top >= 0 && stack[top] != '(') postfix[k++] = stack[top--];
            if (top >= 0) top--; /* discard '(' */
        } else {
            while (top >= 0 && stack[top] != '(' &&
                   precedence(stack[top]) >= precedence(c)) {
                postfix[k++] = stack[top--];
            }
            stack[++top] = c;
        }
    }
    while (top >= 0) postfix[k++] = stack[top--];
    postfix[k] = '\\0';
}`,
    cpp: `// C++ Infix to Postfix conversion
#include <iostream>
#include <stack>
using namespace std;

int precedence(char op) {
    if (op == '^') return 3;
    if (op == '*' || op == '/') return 2;
    if (op == '+' || op == '-') return 1;
    return -1;
}

string infixToPostfix(string s) {
    stack<char> st;
    string result = "";
    for (char c : s) {
        if (isalnum(c)) result += c;
        else if (c == '(') st.push('(');
        else if (c == ')') {
            while (!st.empty() && st.top() != '(') {
                result += st.top();
                st.pop();
            }
            if (!st.empty()) st.pop();
        } else {
            while (!st.empty() && precedence(st.top()) >= precedence(c)) {
                result += st.top();
                st.pop();
            }
            st.push(c);
        }
    }
    while (!st.empty()) { result += st.top(); st.pop(); }
    return result;
}`,
    python: `# Python Infix to Postfix conversion
def infix_to_postfix(expression):
    precedence = {'+': 1, '-': 1, '*': 2, '/': 2, '^': 3}
    stack, output = [], []
    for token in expression:
        if token.isalnum(): output.append(token)
        elif token == '(': stack.append(token)
        elif token == ')':
            while stack and stack[-1] != '(': output.append(stack.pop())
            if stack: stack.pop()
        else:
            while stack and stack[-1] != '(' and precedence.get(stack[-1], 0) >= precedence.get(token, 0):
                output.append(stack.pop())
            stack.append(token)
    while stack: output.append(stack.pop())
    return "".join(output)`,
    javascript: `// JavaScript Infix to Postfix
function infixToPostfix(expr) {
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const stack = [];
  let output = "";
  for (const char of expr.replace(/\\s+/g, '')) {
    if (/[a-zA-Z0-9]/.test(char)) output += char;
    else if (char === '(') stack.push(char);
    else if (char === ')') {
      while (stack.length && stack[stack.length - 1] !== '(') output += stack.pop();
      stack.pop();
    } else {
      while (stack.length && stack[stack.length - 1] !== '(' &&
             precedence[stack[stack.length - 1]] >= precedence[char]) {
        output += stack.pop();
      }
      stack.push(char);
    }
  }
  while (stack.length) output += stack.pop();
  return output;
}`
  },

  postfix_eval: {
    title: "Suffix (Postfix) Expression Evaluation",
    c: `/* Pure C99 Suffix (Postfix) Expression Evaluation */
#include <stdlib.h>
#include <string.h>
#include <math.h>

int evaluate_postfix(const char *tokens[], int n) {
    int stack[128];
    int top = -1;

    for (int i = 0; i < n; i++) {
        const char *t = tokens[i];
        char *end = NULL;
        long val = strtol(t, &end, 10);
        if (end != t && *end == '\\0') {
            stack[++top] = (int)val;
        } else {
            int b = stack[top--];
            int a = stack[top--];
            int res = 0;
            if (t[0] == '+') res = a + b;
            else if (t[0] == '-') res = a - b;
            else if (t[0] == '*') res = a * b;
            else if (t[0] == '/') res = (b != 0) ? (a / b) : 0;
            else if (t[0] == '^') res = (int)pow((double)a, (double)b);
            stack[++top] = res;
        }
    }
    return stack[top];
}`,
    cpp: `// C++ Suffix Evaluation using Stack
#include <stack>
#include <vector>
#include <string>
using namespace std;

int evaluatePostfix(vector<string>& tokens) {
    stack<int> st;
    for (const string& token : tokens) {
        if (isdigit(token[0])) st.push(stoi(token));
        else {
            int op2 = st.top(); st.pop();
            int op1 = st.top(); st.pop();
            if (token == "+") st.push(op1 + op2);
            else if (token == "-") st.push(op1 - op2);
            else if (token == "*") st.push(op1 * op2);
            else if (token == "/") st.push(op1 / op2);
        }
    }
    return st.top();
}`,
    python: `# Python Postfix Expression Evaluation
def evaluate_postfix(tokens):
    stack = []
    for token in tokens:
        if token.isdigit(): stack.append(int(token))
        else:
            op2, op1 = stack.pop(), stack.pop()
            if token == '+': stack.append(op1 + op2)
            elif token == '-': stack.append(op1 - op2)
            elif token == '*': stack.append(op1 * op2)
            elif token == '/': stack.append(int(op1 / op2))
    return stack[0]`,
    javascript: `// JavaScript Postfix Evaluation
function evaluatePostfix(tokens) {
  const stack = [];
  for (const token of tokens) {
    if (!isNaN(token)) stack.push(Number(token));
    else {
      const b = stack.pop(), a = stack.pop();
      if (token === '+') stack.push(a + b);
      else if (token === '-') stack.push(a - b);
      else if (token === '*') stack.push(a * b);
      else if (token === '/') stack.push(Math.trunc(a / b));
    }
  }
  return stack.pop();
}`
  },

  gcd_visualizer: {
    title: "Euclidean GCD Algorithm (Call Stack)",
    c: `/* Pure C99 Recursive Euclidean GCD */
#include <stdio.h>

int gcd(int a, int b) {
    /* Base Case */
    if (b == 0) return a;
    /* Recursive Step */
    return gcd(b, a % b);
}`,
    cpp: `// C++ Recursive Euclidean GCD
int gcd(int a, int b) {
    if (b == 0) return a;
    return gcd(b, a % b);
}`,
    python: `# Python Recursive Euclidean GCD
def gcd(a, b):
    if b == 0: return a
    return gcd(b, a % b)`,
    javascript: `// JavaScript Recursive Euclidean GCD
function gcd(a, b) {
  if (b === 0) return a;
  return gcd(b, a % b);
}`
  },

  tower_of_hanoi: {
    title: "Tower of Hanoi Recursive Solver",
    c: `/* Pure C99 Recursive Tower of Hanoi */
#include <stdio.h>

void hanoi(int n, char from, char to, char aux) {
    if (n == 0) return;
    hanoi(n - 1, from, aux, to);
    printf("Move disk %d from %c to %c\\n", n, from, to);
    hanoi(n - 1, aux, to, from);
}`,
    cpp: `// C++ Tower of Hanoi
#include <iostream>
using namespace std;

void hanoi(int n, char from, char to, char aux) {
    if (n == 0) return;
    hanoi(n - 1, from, aux, to);
    cout << "Move disk " << n << " from " << from << " to " << to << endl;
    hanoi(n - 1, aux, to, from);
}`,
    python: `# Python Tower of Hanoi
def solve_hanoi(n, source, target, auxiliary):
    if n == 1:
        print(f"Move disk 1 from {source} to {target}")
        return
    solve_hanoi(n - 1, source, auxiliary, target)
    print(f"Move disk {n} from {source} to {target}")
    solve_hanoi(n - 1, auxiliary, target, source)`,
    javascript: `// JavaScript Tower of Hanoi
function solveHanoi(n, from, to, aux, moves = []) {
  if (n === 1) { moves.push({ disk: 1, from, to }); return moves; }
  solveHanoi(n - 1, from, aux, to, moves);
  moves.push({ disk: n, from, to });
  solveHanoi(n - 1, aux, to, from, moves);
  return moves;
}`
  },

  queue_core: {
    title: "The Queue (FIFO) Operations",
    c: `/* Pure C99 Queue Implementation (FIFO) */
#include <stdio.h>
#define CAPACITY 7

typedef struct {
    int items[CAPACITY];
    int count;
} Queue;

void queue_init(Queue *q) { q->count = 0; }

int queue_enqueue(Queue *q, int val) {
    if (q->count >= CAPACITY) return 0; /* Overflow */
    for (int i = q->count; i > 0; i--) q->items[i] = q->items[i - 1];
    q->items[0] = val;
    q->count++;
    return 1;
}

int queue_dequeue(Queue *q, int *out) {
    if (q->count <= 0) return 0; /* Underflow */
    *out = q->items[--q->count];
    return 1;
}`,
    cpp: `// C++ Linear Queue Implementation
#define CAPACITY 7

class Queue {
    int arr[CAPACITY];
    int front, rear, count;
public:
    Queue() : front(0), rear(0), count(0) {}
    bool enqueue(int x) {
        if (count == CAPACITY) return false;
        arr[rear] = x;
        rear = (rear + 1) % CAPACITY;
        count++;
        return true;
    }
    int dequeue() {
        if (count == 0) return -1;
        int val = arr[front];
        front = (front + 1) % CAPACITY;
        count--;
        return val;
    }
};`,
    python: `# Python Queue Implementation (FIFO)
class Queue:
    def __init__(self, capacity=7):
        self.items = []
        self.capacity = capacity
    def enqueue(self, item):
        if len(self.items) >= self.capacity: raise OverflowError("Queue Overflow")
        self.items.append(item)
    def dequeue(self):
        if not self.items: raise IndexError("Queue Underflow")
        return self.items.pop(0)`,
    javascript: `// JavaScript Queue (FIFO)
class Queue {
  constructor(capacity = 7) { this.items = []; this.capacity = capacity; }
  enqueue(val) {
    if (this.items.length >= this.capacity) throw new Error("Queue Overflow");
    this.items.push(val);
  }
  dequeue() {
    if (!this.items.length) throw new Error("Queue Underflow");
    return this.items.shift();
  }
}`
  },

  linked_list: {
    title: "Singly Linked List",
    c: `/* Pure C99 Singly Linked List (malloc / free) */
#include <stdlib.h>

typedef struct LLNode {
    int data;
    struct LLNode *next;
} LLNode;

void insert_head(LLNode **head, int val) {
    LLNode *node = (LLNode *)malloc(sizeof(LLNode));
    node->data = val;
    node->next = *head;
    *head = node;
}

void insert_tail(LLNode **head, int val) {
    LLNode *node = (LLNode *)malloc(sizeof(LLNode));
    node->data = val;
    node->next = NULL;
    if (!*head) { *head = node; return; }
    LLNode *curr = *head;
    while (curr->next) curr = curr->next;
    curr->next = node;
}

void delete_head(LLNode **head) {
    if (!*head) return;
    LLNode *tmp = *head;
    *head = tmp->next;
    free(tmp);
}`,
    cpp: `// C++ Singly Linked List
struct Node {
    int data;
    Node* next;
    Node(int val) : data(val), next(nullptr) {}
};

class LinkedList {
    Node* head = nullptr;
public:
    void insertHead(int val) {
        Node* n = new Node(val);
        n->next = head;
        head = n;
    }
    void insertTail(int val) {
        Node* n = new Node(val);
        if (!head) { head = n; return; }
        Node* curr = head;
        while (curr->next) curr = curr->next;
        curr->next = n;
    }
};`,
    python: `# Python Singly Linked List
class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

class LinkedList:
    def __init__(self): self.head = None
    def insert_head(self, data):
        n = Node(data); n.next = self.head; self.head = n
    def insert_tail(self, data):
        n = Node(data)
        if not self.head: self.head = n; return
        curr = self.head
        while curr.next: curr = curr.next
        curr.next = n`,
    javascript: `// JavaScript Singly Linked List
class Node {
  constructor(data) { this.data = data; this.next = null; }
}
class LinkedList {
  constructor() { this.head = null; }
  insertHead(data) { const n = new Node(data); n.next = this.head; this.head = n; }
  insertTail(data) {
    const n = new Node(data);
    if (!this.head) { this.head = n; return; }
    let curr = this.head;
    while (curr.next) curr = curr.next;
    curr.next = n;
  }
}`
  }
};
