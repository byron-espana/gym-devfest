import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { serviceAuthHeaders, resetServiceAuthCache } = await import("./service-auth");

describe("serviceAuthHeaders", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    resetServiceAuthCache();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("sin API_AUDIENCE no manda nada ni llama al servidor de metadatos", async () => {
    vi.stubEnv("API_AUDIENCE", "");
    expect(await serviceAuthHeaders()).toEqual({});
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("pide el token para la API y lo manda en X-Serverless-Authorization", async () => {
    vi.stubEnv("API_AUDIENCE", "https://api.example.run.app");
    fetchMock.mockResolvedValue(new Response("token-1"));

    expect(await serviceAuthHeaders()).toEqual({ "X-Serverless-Authorization": "Bearer token-1" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain("audience=https%3A%2F%2Fapi.example.run.app");
    expect(init.headers).toEqual({ "Metadata-Flavor": "Google" });
  });

  it("reusa el token y lo renueva cuando vence", async () => {
    vi.useFakeTimers();
    vi.stubEnv("API_AUDIENCE", "https://api.example.run.app");
    fetchMock.mockResolvedValueOnce(new Response("token-1")).mockResolvedValueOnce(new Response("token-2"));

    await serviceAuthHeaders();
    await serviceAuthHeaders();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(51 * 60 * 1000);
    expect(await serviceAuthHeaders()).toEqual({ "X-Serverless-Authorization": "Bearer token-2" });
  });

  it("si el servidor de metadatos falla, lanza un error", async () => {
    vi.stubEnv("API_AUDIENCE", "https://api.example.run.app");
    fetchMock.mockResolvedValue(new Response("no", { status: 403 }));
    await expect(serviceAuthHeaders()).rejects.toThrow("403");
  });
});
