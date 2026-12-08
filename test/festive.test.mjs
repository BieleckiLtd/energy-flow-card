import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const svg = readFileSync(new URL("../src/energy-flow.svg", import.meta.url), "utf8");
const tree = svg.match(/<g class="ef-xmas" id="ef-xmas-tree"[^>]*>[\s\S]*?\n<\/g>/)?.[0] ?? "";

test("the festive window is a picture of a room, glass only, clipped to the panes", () => {
  assert.ok(tree.includes('clip-path="url(#ef-window-panes)"'));
  assert.ok(tree.includes('<image class="ef-xmas-room" href="festive/window.webp"'));
  assert.ok(existsSync(new URL("../src/festive/window.webp", import.meta.url)));
  // the light theme's panes are bigger: there the picture is clipped to them, so no band of bare pane shows round it
  assert.ok(svg.includes(".ef-light #ef-xmas-tree{clip-path:url(#ef-light-panes-clip)}"));
});

test("the tree's bulbs are the svg's: off until lit, no filters, all on the tree in the left panes", () => {
  const bulbs = [...tree.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" class="([^"]+)" style="--i:(\d+)/g)];
  assert.ok(bulbs.length >= 13);
  for (const [, x, y, cls] of bulbs) {
    assert.ok(cls.split(" ").includes("ef-xmas-bokeh"), cls);  // fill-opacity 0 until .ef-xmas-lit
    assert.ok(+x > 771 && +x < 836.5, x);
    assert.ok(+y > 730 && +y < 872, y);
  }
  assert.ok(!/filter=/.test(tree));
  assert.ok(!svg.includes("ef-xmas-frost"));
});
