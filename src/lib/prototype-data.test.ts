import assert from "node:assert/strict";
import test from "node:test";
import { demoReply, makeDemoPrototype, makeNewPrototypeContent, PROTOTYPE_CATEGORIES } from "./prototype-data";

test("first-time demo uses the requested support-assistant identity and sample records", () => {
  const demo = makeDemoPrototype("owner-1");
  const content = demo.generated_content as ReturnType<typeof makeNewPrototypeContent>;
  assert.equal(demo.prototype_name, "AI Customer Support Assistant");
  assert.equal(demo.is_demo, true);
  assert.equal(demo.user_id, "owner-1");
  assert.equal(content.conversations.length, 3);
  assert.equal(content.tickets.length, 4);
});

test("prototype content retains all eight requested categories and clearly demo-mode replies", () => {
  const content = makeNewPrototypeContent("support-desk", "Need ticket search");
  assert.equal(PROTOTYPE_CATEGORIES.length, 8);
  assert.equal(content.requirements, "Need ticket search");
  assert.match(demoReply("Where is my order?"), /Demonstration suggestion/);
});

test("starter templates save template-specific preview content rather than support-desk filler", () => {
  const shop = makeNewPrototypeContent("commerce-store", "Show seasonal products");
  assert.equal(shop.template, "commerce-store");
  assert.equal(shop.requirements, "Show seasonal products");
  assert.deepEqual(shop.features, ["Product discovery", "Product details", "Cart workflow", "Order support"]);
  assert.equal(shop.conversations.length, 0);
  assert.equal(shop.tickets.length, 0);
});