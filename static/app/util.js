// Build an element. Text always goes in as text, never as HTML: most of what
// the screen shows comes from other people's servers.
export function el(tag, props, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'style') for (const [name, v] of Object.entries(value)) node.style.setProperty(name, v);
    else if (key === 'data') Object.assign(node.dataset, value);
    else node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child);
  }
  return node;
}

// A colour from a data source, for use in a style: only plain hex values pass.
export function safeColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value.trim()) ? value.trim() : null;
}

// Boxes marked data-fit lose entries from the end until the rest fits: a
// screen cannot scroll. Call it once the node is in the document.
export function fit(root) {
  for (const box of root.querySelectorAll('[data-fit]')) {
    while (box.children.length > 1 && box.scrollHeight > box.clientHeight + 1) box.lastElementChild.remove();
  }
}

export async function fetchChecked(url, timeout = 60000) {
  // no-cache: ask the server every time, but let it answer "not modified"
  const response = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}
