/**
 * Comprehensive algorithmic verification suite for DSA Visualizer logic
 */

const assert = require('assert');

console.log("=== RUNNING DSA ALGORITHM VERIFICATION SUITE ===");

// 1. Infix to Postfix Verification
function infixToPostfix(expr) {
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 };
  const stack = [];
  let output = "";

  for (const char of expr.replace(/\s+/g, '')) {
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
}

assert.strictEqual(infixToPostfix("(A+B)*C"), "AB+C*");
assert.strictEqual(infixToPostfix("A+B*C-D/E"), "ABC*+DE/-");
assert.strictEqual(infixToPostfix("(A+B)*(C-D)"), "AB+CD-*");
console.log("✓ Infix to Postfix conversion passed (3 test cases)");

// 2. Postfix Evaluation Verification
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
}

assert.strictEqual(evaluatePostfix(['5', '3', '+', '8', '2', '-', '*']), 48);
assert.strictEqual(evaluatePostfix(['2', '3', '1', '*', '+', '9', '-']), -4);
assert.strictEqual(evaluatePostfix(['10', '2', '/', '5', '+']), 10);
console.log("✓ Postfix evaluation passed (3 test cases)");

// 3. Euclidean GCD Verification
function gcd(a, b) {
  if (b === 0) return a;
  return gcd(b, a % b);
}

assert.strictEqual(gcd(48, 18), 6);
assert.strictEqual(gcd(1071, 462), 21);
assert.strictEqual(gcd(252, 105), 21);
console.log("✓ Euclidean GCD recursive logic passed (3 test cases)");

// 4. Tower of Hanoi Moves Verification
function solveHanoi(n, from, to, aux, moves = []) {
  if (n === 1) {
    moves.push({ disk: 1, from, to });
    return moves;
  }
  solveHanoi(n - 1, from, aux, to, moves);
  moves.push({ disk: n, from, to });
  solveHanoi(n - 1, aux, to, from, moves);
  return moves;
}

assert.strictEqual(solveHanoi(3, 'A', 'C', 'B').length, 7);
assert.strictEqual(solveHanoi(4, 'A', 'C', 'B').length, 15);
assert.strictEqual(solveHanoi(5, 'A', 'C', 'B').length, 31);
console.log("✓ Tower of Hanoi move generation passed (3, 4, 5 disks)");

// 5. Queue FIFO Logic Verification
const queue = [];
[10, 20, 30].forEach(x => queue.push(x));
assert.strictEqual(queue.shift(), 10);
assert.strictEqual(queue.shift(), 20);
assert.strictEqual(queue.shift(), 30);
assert.strictEqual(queue.length, 0);
console.log("✓ Queue FIFO ordering passed");

// 6. Linked List Insertion & Search Verification
class Node {
  constructor(val) { this.val = val; this.next = null; }
}
let head = new Node(10);
head.next = new Node(20);
head.next.next = new Node(30);

let values = [];
let curr = head;
while (curr) { values.push(curr.val); curr = curr.next; }
assert.deepStrictEqual(values, [10, 20, 30]);
console.log("✓ Linked list node chain verification passed");

console.log("\n✨ ALL ALGORITHM TESTS PASSED SUCCESSFULLY!");

