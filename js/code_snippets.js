/**
 * Reference Code Implementations (C++, Python, JavaScript)
 * Rendered in the Agency Code Inspector
 */

const CODE_DATABASE = {
  stack_core: {
    title: "The Stack (LIFO) Operations",
    cpp: `// C++ Stack Implementation using Array
#include <iostream>
using namespace std;

#define MAX_SIZE 8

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
    def __init__(self, max_size=8):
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
        return self.items[-1] if self.items else None

    def is_empty(self):
        return len(self.items) == 0`,
    javascript: `// Modern JavaScript Stack (LIFO)
class Stack {
  constructor(maxSize = 8) {
    this.items = [];
    this.maxSize = maxSize;
  }

  push(element) {
    if (this.items.length >= this.maxSize) {
      throw new Error("Stack Overflow");
    }
    this.items.push(element);
    return true;
  }

  pop() {
    if (this.isEmpty()) {
      throw new Error("Stack Underflow");
    }
    return this.items.pop();
  }

  peek() {
    return this.items[this.items.length - 1];
  }

  isEmpty() {
    return this.items.length === 0;
  }
}`
  },

  infix_postfix: {
    title: "Infix to Postfix (Shunting-Yard Algorithm)",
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
    while (!st.empty()) {
        result += st.top();
        st.pop();
    }
    return result;
}`,
    python: `# Python Infix to Postfix conversion
def infix_to_postfix(expression):
    precedence = {'+': 1, '-': 1, '*': 2, '/': 2, '^': 3}
    stack = []
    output = []

    for token in expression:
        if token.isalnum():
            output.append(token)
        elif token == '(':
            stack.append(token)
        elif token == ')':
            while stack and stack[-1] != '(':
                output.append(stack.pop())
            if stack: stack.pop()
        else:
            while (stack and stack[-1] != '(' and
                   precedence.get(stack[-1], 0) >= precedence.get(token, 0)):
                output.append(stack.pop())
            stack.append(token)

    while stack:
        output.append(stack.pop())
    return "".join(output)`,
    javascript: `// JavaScript Infix to Postfix
function infixToPostfix(expr) {
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const stack = [];
  let output = "";

  for (const char of expr.replace(/\\s+/g, '')) {
    if (/[a-zA-Z0-9]/.test(char)) {
      output += char;
    } else if (char === '(') {
      stack.push(char);
    } else if (char === ')') {
      while (stack.length && stack[stack.length - 1] !== '(') {
        output += stack.pop();
      }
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
    cpp: `// C++ Suffix Evaluation using Stack
#include <iostream>
#include <stack>
#include <cmath>
using namespace std;

int evaluatePostfix(vector<string>& tokens) {
    stack<int> st;
    for (const string& token : tokens) {
        if (isdigit(token[0])) {
            st.push(stoi(token));
        } else {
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
        if token.isdigit():
            stack.append(int(token))
        else:
            op2 = stack.pop()
            op1 = stack.pop()
            if token == '+': stack.append(op1 + op2)
            elif token == '-': stack.append(op1 - op2)
            elif token == '*': stack.append(op1 * op2)
            elif token == '/': stack.append(int(op1 / op2))
    return stack[0]`,
    javascript: `// JavaScript Postfix Evaluation
function evaluatePostfix(tokens) {
  const stack = [];
  for (const token of tokens) {
    if (!isNaN(token)) {
      stack.push(Number(token));
    } else {
      const b = stack.pop();
      const a = stack.pop();
      let res = 0;
      if (token === '+') res = a + b;
      else if (token === '-') res = a - b;
      else if (token === '*') res = a * b;
      else if (token === '/') res = Math.floor(a / b);
      stack.push(res);
    }
  }
  return stack.pop();
}`
  },

  gcd_visualizer: {
    title: "Euclidean GCD Algorithm (Call Stack)",
    cpp: `// C++ Recursive Euclidean GCD
#include <iostream>
using namespace std;

int gcd(int a, int b) {
    // Base Case
    if (b == 0) return a;
    // Recursive Step
    return gcd(b, a % b);
}`,
    python: `# Python Recursive Euclidean GCD
def gcd(a, b):
    # Base Case
    if b == 0:
        return a
    # Recursive Call
    return gcd(b, a % b)`,
    javascript: `// JavaScript Recursive Euclidean GCD
function gcd(a, b) {
  // Base Case
  if (b === 0) return a;
  // Recursive Call
  return gcd(b, a % b);
}`
  },

  tower_of_hanoi: {
    title: "Tower of Hanoi Recursive Solver",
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
  if (n === 1) {
    moves.push({ disk: 1, from, to });
    return moves;
  }
  solveHanoi(n - 1, from, aux, to, moves);
  moves.push({ disk: n, from, to });
  solveHanoi(n - 1, aux, to, from, moves);
  return moves;
}`
  },

  queue_core: {
    title: "The Queue (FIFO) Operations",
    cpp: `// C++ Linear Queue Implementation
#include <iostream>
using namespace std;

#define CAPACITY 7

class Queue {
    int arr[CAPACITY];
    int front, rear, count;
public:
    Queue() : front(0), rear(0), count(0) {}

    bool enqueue(int x) {
        if (count == CAPACITY) {
            cout << "Queue Overflow!\\n";
            return false;
        }
        arr[rear] = x;
        rear = (rear + 1) % CAPACITY;
        count++;
        return true;
    }

    int dequeue() {
        if (count == 0) {
            cout << "Queue Underflow!\\n";
            return -1;
        }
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
        if len(self.items) >= self.capacity:
            raise OverflowError("Queue Overflow")
        self.items.append(item)

    def dequeue(self):
        if not self.items:
            raise IndexError("Queue Underflow")
        return self.items.pop(0)

    def front(self):
        return self.items[0] if self.items else None

    def rear(self):
        return self.items[-1] if self.items else None`,
    javascript: `// JavaScript Queue (FIFO)
class Queue {
  constructor(capacity = 7) {
    this.items = [];
    this.capacity = capacity;
  }

  enqueue(val) {
    if (this.items.length >= this.capacity) {
      throw new Error("Queue Overflow");
    }
    this.items.push(val);
  }

  dequeue() {
    if (this.isEmpty()) {
      throw new Error("Queue Underflow");
    }
    return this.items.shift();
  }

  isEmpty() {
    return this.items.length === 0;
  }
}`
  },

  linked_list: {
    title: "Singly Linked List",
    cpp: `// C++ Singly Linked List
#include <iostream>
using namespace std;

struct Node {
    int data;
    Node* next;
    Node(int val) : data(val), next(nullptr) {}
};

class LinkedList {
    Node* head;
public:
    LinkedList() : head(nullptr) {}

    void insertHead(int val) {
        Node* newNode = new Node(val);
        newNode->next = head;
        head = newNode;
    }

    void insertTail(int val) {
        Node* newNode = new Node(val);
        if (!head) { head = newNode; return; }
        Node* curr = head;
        while (curr->next) curr = curr->next;
        curr->next = newNode;
    }

    void deleteNode(int val) {
        if (!head) return;
        if (head->data == val) {
            Node* temp = head;
            head = head->next;
            delete temp;
            return;
        }
        Node* curr = head;
        while (curr->next && curr->next->data != val) curr = curr->next;
        if (curr->next) {
            Node* temp = curr->next;
            curr->next = curr->next->next;
            delete temp;
        }
    }
};`,
    python: `# Python Singly Linked List
class Node:
    def __init__(self, data):
        self.data = data
        self.next = None

class LinkedList:
    def __init__(self):
        self.head = None

    def insert_head(self, data):
        new_node = Node(data)
        new_node.next = self.head
        self.head = new_node

    def insert_tail(self, data):
        new_node = Node(data)
        if not self.head:
            self.head = new_node
            return
        curr = self.head
        while curr.next:
            curr = curr.next
        curr.next = new_node

    def traverse(self):
        curr = self.head
        while curr:
            print(curr.data, end=" -> ")
            curr = curr.next
        print("NULL")`,
    javascript: `// JavaScript Singly Linked List
class Node {
  constructor(data) {
    this.data = data;
    this.next = null;
  }
}

class LinkedList {
  constructor() {
    this.head = null;
  }

  insertHead(data) {
    const node = new Node(data);
    node.next = this.head;
    this.head = node;
  }

  insertTail(data) {
    const node = new Node(data);
    if (!this.head) {
      this.head = node;
      return;
    }
    let curr = this.head;
    while (curr.next) curr = curr.next;
    curr.next = node;
  }

  deleteHead() {
    if (!this.head) return null;
    const val = this.head.data;
    this.head = this.head.next;
    return val;
  }
}`
  }
};

