/**
 * End-to-End Integration Test for the Native C99 Backend Server
 * Spawns backend/dsa_server.exe on a test port and verifies every REST API & static route.
 */

const assert = require('assert');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');

const PORT = 3456;
const ROOT = path.resolve(__dirname, '..');
const BIN = path.join(ROOT, 'backend', process.platform === 'win32' ? 'dsa_server.exe' : 'dsa_server');

function request(method, reqPath, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body !== null ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: PORT,
        path: reqPath,
        method,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload)
            }
          : {}
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          resolve({ status: res.statusCode, headers: res.headers, body: data });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function waitForServer(retries = 20) {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await request('GET', '/api/health');
      if (res.status === 200) return;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('C server failed to start in time');
}

async function runTests() {
  console.log(`Starting C backend: ${BIN} on port ${PORT}...`);
  const proc = spawn(BIN, [String(PORT)], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });

  proc.stderr.on('data', (d) => process.stderr.write(d.toString()));

  try {
    await waitForServer();
    console.log('=== RUNNING NATIVE C BACKEND INTEGRATION TESTS ===');

    // 1. Health check
    let r = await request('GET', '/api/health');
    assert.strictEqual(r.status, 200);
    let json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.backend, 'C');
    console.log('✓ GET /api/health -> Native C backend active');

    // 2. Static file serving
    r = await request('GET', '/');
    assert.strictEqual(r.status, 200);
    assert.ok(r.body.includes('Premium DSA Visualizer'));
    assert.ok(r.body.includes('js/api.js'));
    console.log('✓ GET / -> Static index.html served by C server');

    // 3. Path traversal protection
    r = await request('GET', '/backend/server.c');
    assert.strictEqual(r.status, 403);
    console.log('✓ Security: /backend/server.c blocked with 403 Forbidden');

    // 4. Module 1.1: Stack (Push, Overflow, Peek, Pop, Clear, Underflow)
    await request('POST', '/api/stack/clear');
    for (const v of [10, 20, 30, 40, 50, 60]) {
      r = await request('POST', '/api/stack/push', { value: v });
      json = JSON.parse(r.body);
      assert.strictEqual(json.ok, true);
    }
    assert.deepStrictEqual(json.items, [10, 20, 30, 40, 50, 60]);

    r = await request('POST', '/api/stack/push', { value: 70 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, false);
    assert.strictEqual(json.error, 'OVERFLOW');

    r = await request('GET', '/api/stack/peek');
    json = JSON.parse(r.body);
    assert.strictEqual(json.value, 60);

    r = await request('POST', '/api/stack/pop');
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.value, 60);
    assert.strictEqual(json.size, 5);

    await request('POST', '/api/stack/clear');
    r = await request('POST', '/api/stack/pop');
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, false);
    assert.strictEqual(json.error, 'UNDERFLOW');
    console.log('✓ Module 1.1: C Stack push/pop/peek/overflow/underflow/clear passed');

    // 5. Module 1.2: Infix to Postfix
    r = await request('POST', '/api/infix-to-postfix', { expression: '(A+B)*(C-D)' });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.result, 'AB+CD-*');
    assert.ok(json.steps.length > 5);
    console.log('✓ Module 1.2: C Infix to Postfix passed ((A+B)*(C-D) -> AB+CD-*)');

    // 6. Module 1.3: Postfix Evaluation
    r = await request('POST', '/api/postfix-eval', { expression: '5 3 + 8 2 - *' });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.result, 48);
    assert.ok(json.steps.some((s) => s.chamber && s.chamber.phase === 'MERGE'));
    console.log('✓ Module 1.3: C Postfix Evaluation passed (5 3 + 8 2 - * = 48)');

    // 7. Module 1.4: Euclidean GCD
    r = await request('POST', '/api/gcd', { a: 48, b: 18 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.result, 6);
    assert.ok(json.steps.some((s) => s.phase === 'RESOLVE'));
    console.log('✓ Module 1.4: C Euclidean GCD passed (gcd(48, 18) = 6)');

    // 8. Module 1.5: Tower of Hanoi
    r = await request('POST', '/api/hanoi', { disks: 4 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.minMoves, 15);
    assert.strictEqual(json.moves.length, 15);
    console.log('✓ Module 1.5: C Tower of Hanoi passed (4 disks -> 15 moves)');

    // 9. Module 2: Queue (FIFO)
    await request('POST', '/api/queue/clear');
    for (const v of [1, 2, 3, 4, 5, 6, 7]) {
      r = await request('POST', '/api/queue/enqueue', { value: v });
      json = JSON.parse(r.body);
      assert.strictEqual(json.ok, true);
    }
    r = await request('POST', '/api/queue/enqueue', { value: 8 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, false);
    assert.strictEqual(json.error, 'OVERFLOW');

    r = await request('GET', '/api/queue/front');
    assert.strictEqual(JSON.parse(r.body).value, 1);
    r = await request('GET', '/api/queue/rear');
    assert.strictEqual(JSON.parse(r.body).value, 7);

    r = await request('POST', '/api/queue/dequeue');
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.value, 1);

    await request('POST', '/api/queue/clear');
    r = await request('POST', '/api/queue/dequeue');
    assert.strictEqual(JSON.parse(r.body).error, 'UNDERFLOW');
    console.log('✓ Module 2: C Queue enqueue/dequeue/front/rear/overflow/underflow passed');

    // 10. Module 3: Singly Linked List (malloc/free heap addresses)
    r = await request('POST', '/api/ll/reset');
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [14, 28, 42]);
    assert.ok(/^0x[0-9A-F]{4}$/.test(json.nodes[0].addr));

    r = await request('POST', '/api/ll/insert-head', { value: 7 });
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [7, 14, 28, 42]);

    r = await request('POST', '/api/ll/insert-tail', { value: 99 });
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [7, 14, 28, 42, 99]);

    r = await request('POST', '/api/ll/insert-at', { value: 21, index: 2 });
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [7, 14, 21, 28, 42, 99]);

    r = await request('POST', '/api/ll/search', { value: 28 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.index, 3);

    r = await request('POST', '/api/ll/delete-value', { value: 21 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [7, 14, 28, 42, 99]);

    r = await request('POST', '/api/ll/delete-head');
    assert.strictEqual(JSON.parse(r.body).value, 7);

    r = await request('POST', '/api/ll/delete-tail');
    assert.strictEqual(JSON.parse(r.body).value, 99);
    console.log('✓ Module 4: C Linked List (real malloc/free & heap addrs) passed');

    // 11. Module 5: Sparse Matrix (Triplet + Fast Transpose + Search)
    await request('POST', '/api/sparse/preset', { preset: 1 });
    r = await request('GET', '/api/sparse');
    json = JSON.parse(r.body);
    assert.strictEqual(json.rows, 4);
    assert.strictEqual(json.cols, 5);
    assert.strictEqual(json.nonZero, 5);

    r = await request('POST', '/api/sparse/set', { row: 1, col: 0, value: 33 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.nonZero, 6);

    r = await request('POST', '/api/sparse/transpose');
    json = JSON.parse(r.body);
    assert.strictEqual(json.rows, 5);
    assert.strictEqual(json.cols, 4);
    assert.strictEqual(json.grid[0][1], 33);

    r = await request('POST', '/api/sparse/search', { value: 33 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.matches.length, 1);
    assert.strictEqual(json.matches[0].row, 0);
    assert.strictEqual(json.matches[0].col, 1);
    console.log('✓ Module 5: C Sparse Matrix (Triplet & Fast Transpose) passed');

    // 12. Module 6: Circular Singly Linked List (CSLL)
    r = await request('POST', '/api/csll/reset');
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [10, 20, 30]);
    assert.strictEqual(json.tailNextAddr, json.headAddr);

    r = await request('POST', '/api/csll/insert-head', { value: 5 });
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [5, 10, 20, 30]);
    assert.strictEqual(json.tailNextAddr, json.headAddr);

    r = await request('POST', '/api/csll/insert-tail', { value: 40 });
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [5, 10, 20, 30, 40]);
    assert.strictEqual(json.tailNextAddr, json.headAddr);

    r = await request('POST', '/api/csll/insert-at', { value: 15, index: 2 });
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [5, 10, 15, 20, 30, 40]);

    r = await request('POST', '/api/csll/search', { value: 30 });
    assert.strictEqual(JSON.parse(r.body).index, 4);

    await request('POST', '/api/csll/delete-value', { value: 15 });
    await request('POST', '/api/csll/delete-head');
    r = await request('POST', '/api/csll/delete-tail');
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.nodes.map((n) => n.data), [10, 20, 30]);
    assert.strictEqual(json.tailNextAddr, json.headAddr);
    console.log('✓ Module 6: C Circular Singly Linked List (tail->next == head) passed');

    // 13. Module 7: Graph Traversal (BFS & DFS)
    await request('POST', '/api/graph/preset', { preset: 1 });
    r = await request('GET', '/api/graph');
    json = JSON.parse(r.body);
    assert.strictEqual(json.vertexCount, 7);

    r = await request('POST', '/api/graph/bfs', { start: 0 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.algorithm, 'BFS');
    assert.deepStrictEqual(json.order, [0, 1, 2, 3, 4, 5, 6]);

    r = await request('POST', '/api/graph/dfs', { start: 0 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.algorithm, 'DFS');
    assert.strictEqual(json.order.length, 7);
    assert.strictEqual(json.order[0], 0);

    r = await request('POST', '/api/graph/edge', { u: 0, v: 6, add: 1 });
    assert.strictEqual(JSON.parse(r.body).ok, true);
    console.log('✓ Module 7: C Graph Traversal (BFS & DFS) passed');

    // 14. Module 8: Binary Tree (BT)
    await request('POST', '/api/bt/reset');
    r = await request('POST', '/api/bt/insert', { value: 80 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.count, 8);

    r = await request('POST', '/api/bt/traverse', { order: 'levelorder' });
    json = JSON.parse(r.body);
    assert.deepStrictEqual(json.sequence, [10, 20, 30, 40, 50, 60, 70, 80]);

    r = await request('POST', '/api/bt/delete', { value: 20 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.strictEqual(json.count, 7);
    console.log('✓ Module 8: C Binary Tree (insert/delete/traverse) passed');

    // 15. Module 9: Binary Search Tree (BST)
    await request('POST', '/api/bst/reset');
    r = await request('POST', '/api/bst/traverse', { order: 'inorder' });
    assert.deepStrictEqual(JSON.parse(r.body).sequence, [20, 30, 40, 50, 60, 70, 80]);

    r = await request('POST', '/api/bst/insert', { value: 45 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    assert.deepStrictEqual(json.path, [50, 30, 40]);

    r = await request('POST', '/api/bst/search', { value: 45 });
    assert.strictEqual(JSON.parse(r.body).found, true);

    r = await request('GET', '/api/bst/minmax');
    json = JSON.parse(r.body);
    assert.strictEqual(json.min, 20);
    assert.strictEqual(json.max, 80);

    // Delete 2-child root (50), 1-child (40), and leaf (20)
    assert.strictEqual(JSON.parse((await request('POST', '/api/bst/delete', { value: 50 })).body).ok, true);
    assert.strictEqual(JSON.parse((await request('POST', '/api/bst/delete', { value: 40 })).body).ok, true);
    assert.strictEqual(JSON.parse((await request('POST', '/api/bst/delete', { value: 20 })).body).ok, true);
    r = await request('POST', '/api/bst/traverse', { order: 'inorder' });
    assert.deepStrictEqual(JSON.parse(r.body).sequence, [30, 45, 60, 70, 80]);
    console.log('✓ Module 9: C Binary Search Tree (insert/search/minmax/3-case delete) passed');

    // 16. Module 10: AVL Self-Balancing Tree (LL, RR, LR, RL + Delete)
    function verifyAvlInvariant(node) {
      if (!node) return;
      assert.ok(Math.abs(node.bf) <= 1, `AVL invariant violated at ${node.data}: bf=${node.bf}`);
      verifyAvlInvariant(node.left);
      verifyAvlInvariant(node.right);
    }

    // RR Rotation: [10, 20, 30] -> root 20
    await request('POST', '/api/avl/clear');
    await request('POST', '/api/avl/insert', { value: 10 });
    await request('POST', '/api/avl/insert', { value: 20 });
    r = await request('POST', '/api/avl/insert', { value: 30 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.rotation, 'RR');
    assert.strictEqual(json.tree.data, 20);
    verifyAvlInvariant(json.tree);

    // LL Rotation: [30, 20, 10] -> root 20
    await request('POST', '/api/avl/clear');
    await request('POST', '/api/avl/insert', { value: 30 });
    await request('POST', '/api/avl/insert', { value: 20 });
    r = await request('POST', '/api/avl/insert', { value: 10 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.rotation, 'LL');
    assert.strictEqual(json.tree.data, 20);
    verifyAvlInvariant(json.tree);

    // LR Rotation: [30, 10, 20] -> root 20
    await request('POST', '/api/avl/clear');
    await request('POST', '/api/avl/insert', { value: 30 });
    await request('POST', '/api/avl/insert', { value: 10 });
    r = await request('POST', '/api/avl/insert', { value: 20 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.rotation, 'LR');
    assert.strictEqual(json.tree.data, 20);
    verifyAvlInvariant(json.tree);

    // RL Rotation: [10, 30, 20] -> root 20
    await request('POST', '/api/avl/clear');
    await request('POST', '/api/avl/insert', { value: 10 });
    await request('POST', '/api/avl/insert', { value: 30 });
    r = await request('POST', '/api/avl/insert', { value: 20 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.rotation, 'RL');
    assert.strictEqual(json.tree.data, 20);
    verifyAvlInvariant(json.tree);

    // Delete rebalancing check on default AVL
    await request('POST', '/api/avl/reset');
    r = await request('POST', '/api/avl/delete', { value: 40 });
    json = JSON.parse(r.body);
    assert.strictEqual(json.ok, true);
    verifyAvlInvariant(json.tree);
    console.log('✓ Module 10: C AVL Tree (LL, RR, LR, RL & delete rebalancing) passed');

    console.log('\n🎉 ALL 10 SYLLABUS MODULES PASSED ON NATIVE C BACKEND!');
  } finally {
    proc.kill();
  }
}

runTests().catch((err) => {
  console.error('❌ Integration test failed:', err);
  process.exit(1);
});
