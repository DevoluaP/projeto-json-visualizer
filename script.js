const sampleJSON = `
    {
      "user": {
        "id": 42,
        "name": "Ana Silva",
        "email": "ana@example.com",
        "active": true,
        "role": null,
        "scores": [98, 87, 92, 95],
        "address": {
          "street": "Rua das Flores, 123",
          "city": "São Paulo",
          "country": "Brazil",
          "zip": "01310-100"
        },
        "tags": ["developer", "designer", "admin"],
        "metadata": {
          "created": "2024-01-15T10:30:00Z",
          "lastLogin": "2025-03-27T08:45:12Z",
          "loginCount": 284
        }
      },
      "settings": {
        "theme": "dark",
        "language": "pt-BR",
        "notifications": true,
        "limits": { "requests": 1000, "storage": 5120 }
      },
      "status": "success",
      "version": 2
    }
`;

document.getElementById("jsonInput").value = sampleJSON;

let parsed = null,
  expandedNodes = new Set();

function getType(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

function format() {
  try {
    const p = JSON.parse(document.getElementById("jsonInput").value);
    document.getElementById("jsonInput").value = JSON.stringify(p, null, 2);
    parse();
  } catch (e) {}
}

function minify() {
  try {
    const p = JSON.parse(document.getElementById("jsonInput").value);
    document.getElementById("jsonInput").value = JSON.stringify(p);
    parse();
  } catch (e) {}
}

function copyFormatted() {
  try {
    navigator.clipboard.writeText(JSON.stringify(parsed, null, 2));
  } catch (e) {}
}

function expandAll() {
  expandedNodes = new Set([...allPaths]);
  renderTree();
}

function collapseAll() {
  expandedNodes = new Set();
  renderTree();
}

let allPaths = [];
function parse() {
  const input = document.getElementById("jsonInput").value;
  const err = document.getElementById("errorMsg"),
    badge = document.getElementById("validBadge");

  try {
    parsed = JSON.parse(input);
    err.style.display = "none";
    badge.textContent = "Valid";
    badge.style.background = "rgba(63,185,80,0.12)";
    badge.style.color = "#3fb950";

    let keys = 0,
      maxDepth = 0,
      strings = 0,
      numbers = 0;

    function count(obj, depth) {
      maxDepth = Math.max(maxDepth, depth);
      if (typeof obj === "string") strings++;
      if (typeof obj === "number") numbers++;

      if (obj && typeof obj === "object") {
        keys += Object.keys(obj).length;
        Object.values(obj).forEach((v) => count(v, depth + 1));
      }
    }

    count(parsed, 0);
    document.getElementById("jsonStats").innerHTML = `
      <span class="stat-item">
        <span>${keys}</span> keys
      </span>
      <span class="stat-item">
        <span>${strings}</span> strings
      </span>
      <span class="stat-item">
        <span>${numbers}</span> numbers
      </span>
      <span class="stat-item">
        depth <span>${maxDepth}</span>
      </span>
    `;

    renderTree();
  } catch (e) {
    err.textContent = "Error: " + e.message;
    err.style.display = "block";
    badge.textContent = "Invalid";
    badge.style.background = "rgba(248,81,73,0.12)";
    badge.style.color = "#f85149";
    document.getElementById("treeView").innerHTML = "";
    parsed = null;
  }
}

function renderTree() {
  if (!parsed) return;
  allPaths = [];

  const container = document.getElementById("treeView");
  container.innerHTML = "";
  container.appendChild(buildNode(parsed, "root", ""));
}

function buildNode(val, key, path) {
  const type = getType(val);
  const fullPath = path ? path + "." + key : key;
  const isExpandable = type === "object" || type === "array";

  const wrap = document.createElement("div");
  wrap.className = "tree-node";

  const row = document.createElement("div");
  row.className = "node-row";

  const exp = document.createElement("span");
  exp.className = "expander" + (isExpandable ? "" : " leaf");

  if (isExpandable) {
    exp.textContent = "▶";
    if (expandedNodes.has(fullPath)) exp.classList.add("open");
  } else exp.textContent = "";
  const keyEl = document.createElement("span");
  keyEl.className = "node-key";
  keyEl.textContent = key;

  const colon = document.createElement("span");
  colon.className = "node-colon";
  colon.textContent = ": ";

  const typeEl = document.createElement("span");
  typeEl.className = "node-type type-" + type;

  if (type === "object") typeEl.textContent = "{} " + Object.keys(val).length;
  else if (type === "array") typeEl.textContent = "[] " + val.length;
  else typeEl.textContent = type;

  row.appendChild(exp);
  row.appendChild(keyEl);
  row.appendChild(colon);

  if (!isExpandable) {
    const valEl = document.createElement("span");
    valEl.className = "node-val val-" + type;
    valEl.textContent =
      type === "string" ? `"${String(val).slice(0, 80)}"` : String(val);

    row.appendChild(valEl);
  }

  row.appendChild(typeEl);
  row.addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("pathBar").textContent =
      "Path: " +
      fullPath +
      (type === "object"
        ? ` (${Object.keys(val).length} keys)`
        : type === "array"
          ? ` (${val.length} items)`
          : ` = ${JSON.stringify(val)}`);

    if (isExpandable) {
      if (expandedNodes.has(fullPath)) {
        expandedNodes.delete(fullPath);
        exp.classList.remove("open");
      } else {
        expandedNodes.add(fullPath);
        exp.classList.add("open");
      }

      renderChildren();
    }
  });

  wrap.appendChild(row);
  if (isExpandable) {
    allPaths.push(fullPath);

    const childWrap = document.createElement("div");
    childWrap.className = "node-children";
    childWrap.id = "c-" + fullPath.replace(/\W/g, "_");

    function renderChildren() {
      childWrap.innerHTML = "";
      if (expandedNodes.has(fullPath)) {
        const entries = Array.isArray(val)
          ? val.map((v, i) => [i, v])
          : Object.entries(val);
        entries.forEach(([k, v]) =>
          childWrap.appendChild(buildNode(v, k, fullPath)),
        );
      }
    }

    renderChildren();
    wrap.appendChild(childWrap);
  }

  return wrap;
}

function autoExpand(obj, path, depth) {
  if (depth > 1) return;
  const type = getType(obj);

  if (type === "object" || type === "array") {
    expandedNodes.add(path || "root");
    const entries = Array.isArray(obj)
      ? obj.map((v, i) => [i, v])
      : Object.entries(obj);

    entries.forEach(([k, v]) =>
      autoExpand(v, path ? path + "." + k : k, depth + 1),
    );
  }
}

parse();
if (parsed) {
  autoExpand(parsed, "root", 0);
  renderTree();
}
