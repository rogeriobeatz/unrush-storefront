const API = (process.env.WC_STORE_API_URL || "https://wp.unrush.com.br/wp-json/wc/store/v1").replace(/\/$/, "");
const timeoutMs = 12_000;
let cartToken = null;
let currentCart = null;

async function request(path, method = "GET", body) {
  const headers = { Accept: "application/json" };
  if (cartToken) headers["Cart-Token"] = cartToken;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(API + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
  cartToken = response.headers.get("Cart-Token") || cartToken;
  const raw = await response.text();
  let payload = null;
  try { payload = raw ? JSON.parse(raw) : null; } catch {}
  if (!response.ok) {
    const code = payload && typeof payload.code === "string" ? payload.code : "store_api_error";
    const message = payload && typeof payload.message === "string" ? payload.message : response.statusText;
    throw new Error(`${method} ${path}: HTTP ${response.status} [${code}] ${message}`);
  }
  return payload;
}

function requireToken() {
  if (!cartToken) throw new Error("WooCommerce did not issue a Cart-Token on GET /cart.");
}

async function loadCart() {
  currentCart = await request("/cart");
  requireToken();
  return currentCart;
}

async function addAndVerify(testCase) {
  const added = await request("/cart/add-item", "POST", {
    id: testCase.productId,
    quantity: 1,
    variation: [{ attribute: testCase.attribute, value: testCase.value }],
  });
  currentCart = added;
  const returnedItems = Array.isArray(added?.items) ? added.items : [];
  const item = returnedItems.find((candidate) =>
    [candidate.id, candidate.parent_id, candidate.product_id, candidate.variation_id]
      .some((value) => Number(value) === testCase.expectedCartId)
  );
  if (!item) {
    const summary = returnedItems.map((candidate) => ({
      id: candidate.id,
      parent_id: candidate.parent_id,
      product_id: candidate.product_id,
      variation_id: candidate.variation_id,
      name: candidate.name,
      quantity: candidate.quantity,
      variation: candidate.variation,
      key: candidate.key,
    }));
    throw new Error(testCase.name + ": parent product not found in Store API cart response. " +
      JSON.stringify({ responseKeys: Object.keys(added || {}), items_count: added?.items_count, returnedItems: summary }));
  }
  if (Number(item.quantity) !== 1 || Number(added.items_count) !== 1) {
    throw new Error(testCase.name + ": unexpected quantity/items_count after add.");
  }
  const selectedValues = (item.variation || []).map((entry) => String(entry.value || "").toLowerCase());
  if (!selectedValues.includes(testCase.value.toLowerCase())) {
    throw new Error(testCase.name + ": selected size not returned by WooCommerce.");
  }

  const updated = await request("/cart/update-item", "POST", { key: item.key, quantity: 2 });
  currentCart = updated;
  const updatedItem = (updated.items || []).find((candidate) => candidate.key === item.key);
  if (!updatedItem || Number(updatedItem.quantity) !== 2) {
    throw new Error(testCase.name + ": quantity update was not persisted.");
  }

  const removed = await request("/cart/remove-item", "POST", { key: item.key });
  currentCart = removed;
  if (Number(removed.items_count) !== 0 || (removed.items || []).length !== 0) {
    throw new Error(testCase.name + ": remove did not empty the isolated cart.");
  }

  return {
    test: testCase.name,
    productId: testCase.productId,
    selectedAttribute: testCase.attribute,
    selectedValue: testCase.value,
    add: "passed",
    update: "passed",
    remove: "passed",
  };
}

async function cleanup() {
  if (!cartToken) return;
  try {
    const cart = await request("/cart");
    for (const item of cart.items || []) {
      await request("/cart/remove-item", "POST", { key: item.key });
    }
  } catch (error) {
    process.stderr.write("Best-effort cleanup warning: " + (error instanceof Error ? error.message : String(error)) + "\n");
  }
}

try {
  await loadCart();
  if ((currentCart.items || []).length) {
    throw new Error("Smoke test session was not empty at start; refusing to touch an existing cart.");
  }

  const results = [];
  results.push(await addAndVerify({
    name: "NSX global pa_tamanho",
    productId: 2558,
    expectedCartId: 2564,
    attribute: "pa_tamanho",
    value: "p",
  }));
  results.push(await addAndVerify({
    name: "Orbital custom Tamanho",
    productId: 2480,
    expectedCartId: 2524,
    attribute: "Tamanho",
    value: "P",
  }));

  await cleanup();
  process.stdout.write(JSON.stringify({
    ok: true,
    api: API,
    session: "anonymous isolated Cart-Token; no customer login",
    ordersCreated: 0,
    paymentsAttempted: 0,
    results,
  }, null, 2) + "\n");
} catch (error) {
  await cleanup();
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
}
