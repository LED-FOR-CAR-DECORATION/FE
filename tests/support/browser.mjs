// Trình duyệt tối giản cho test: localStorage và cookie. Cookie không có max-age sẽ mất khi "đóng trình duyệt".
const store = new Map();
let cookies = new Map();

globalThis.localStorage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => void store.set(key, String(value)),
  removeItem: (key) => void store.delete(key),
};

globalThis.document = {
  get cookie() {
    return [...cookies].map(([name, cookie]) => `${name}=${cookie.value}`).join("; ");
  },
  set cookie(text) {
    const [pair, ...attributes] = text.split(";").map((part) => part.trim());
    const [name, value] = pair.split("=");
    const maxAge = attributes.find((attribute) => attribute.startsWith("max-age="))?.slice("max-age=".length);
    if (maxAge === "0") cookies.delete(name);
    else cookies.set(name, { value, persistent: maxAge !== undefined });
  },
};

globalThis.window = Object.assign(new EventTarget(), {
  localStorage: globalThis.localStorage,
  location: { protocol: "https:" },
});

export function resetBrowser() {
  store.clear();
  cookies.clear();
}

export function closeBrowser() {
  cookies = new Map([...cookies].filter(([, cookie]) => cookie.persistent));
}
