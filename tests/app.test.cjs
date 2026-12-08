const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const HTML = fs.readFileSync(path.join(__dirname, '..', 'static', 'index.html'), 'utf8');
const LEGACY = fs.readFileSync(path.join(__dirname, '..', 'static', 'index-legacy.html'), 'utf8');
const scripts = (html) => [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

test('主页面与旧版页面脚本语法合法', () => {
  for (const html of [HTML, LEGACY]) {
    for (const code of scripts(html)) {
      assert.doesNotThrow(() => new Function(code), '脚本语法错误');
    }
  }
});

test('主页面对服务端数据做 HTML 转义', () => {
  const code = scripts(HTML).join('\n');
  assert.match(code, /function esc\(/, '缺少转义函数');
  for (const pattern of [
    /data-id="\$\{esc\(id\)\}"/,
    /\$\{esc\(name\)\}/,
    /\$\{esc\(title\)\}/,
    /\$\{esc\(artist\)\}/,
    /\$\{esc\(d\.name\)\}/,
  ]) assert.match(code, pattern, `未转义: ${pattern}`);
  assert.doesNotThrow(() => new Function(code));
});

test('封面地址只接受 http(s) 或本地路径', () => {
  const code = scripts(HTML).join('\n');
  assert.match(code, /\/\^\(https\?:\\\/\\\/\|\\\/\)\/i/);
});

test('旧版页面继续保留转义', () => {
  const code = scripts(LEGACY).join('\n');
  assert.match(code, /function esc\(/);
  assert.match(code, /esc\(dv\.name\)/);
  assert.match(code, /esc\(plName\(p\)\)/);
});

test('生命周期钩子与路由齐全', () => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.ts'), 'utf8');
  assert.match(main, /globalThis\.onHTTPRequest/);
  assert.match(main, /\/auth\/token/);
});
