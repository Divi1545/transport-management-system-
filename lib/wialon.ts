/**
 * Wialon Remote API wrapper
 * Docs: https://sdk.wialon.com/wiki/en/sidebar/remoteapi/apiref/apiref
 */

function getBaseUrl() {
  return process.env.WIALON_BASE_URL ?? "https://hst-api.wialon.com/wialon/ajax.html";
}

function getToken(override?: string | null) {
  const token = (override && override.trim()) || process.env.WIALON_TOKEN;
  if (!token) throw new Error("WIALON_TOKEN is not set");
  return token;
}

export async function wialonLogin(overrideToken?: string | null): Promise<string> {
  const WIALON_BASE = getBaseUrl();
  const TOKEN = getToken(overrideToken);
  const res = await fetch(
    `${WIALON_BASE}?svc=token/login&params=${encodeURIComponent(JSON.stringify({ token: TOKEN }))}&sid=`
  );
  const data = await res.json();
  if (!data.eid) throw new Error(data.error ?? "Wialon login failed");
  return data.eid;
}

export async function getUnits(sid: string) {
  const WIALON_BASE = getBaseUrl();
  const params = {
    spec: {
      itemsType: "avl_unit",
      propName: "sys_name",
      propValueMask: "*",
      sortType: "sys_name",
    },
    force: 1,
    flags: 1,
    from: 0,
    to: 0,
  };
  const res = await fetch(
    `${WIALON_BASE}?svc=core/search_items&params=${encodeURIComponent(JSON.stringify(params))}&sid=${sid}`
  );
  const data = (await res.json()) as { items?: Record<string, unknown>[] };
  return data.items ?? [];
}

export async function getUnitMessages(
  sid: string,
  unitId: number,
  fromTs: number,
  toTs: number
) {
  const WIALON_BASE = getBaseUrl();
  const loadParams = {
    itemId: unitId,
    timeFrom: fromTs,
    timeTo: toTs,
    flags: 0x0001,
    flagsMask: 0xffff,
    loadCount: 0xffffffff,
  };
  const loadRes = await fetch(
    `${WIALON_BASE}?svc=messages/load_interval&params=${encodeURIComponent(JSON.stringify(loadParams))}&sid=${sid}`
  );
  const loadData = (await loadRes.json()) as { messages?: Record<string, unknown>[] };
  return loadData.messages ?? [];
}
