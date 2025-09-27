const request = require("supertest");
const app = require("../app");

describe("App basic tests", () => {
  test("math works", () => {
    expect(2 + 2).toBe(4);
  });

  test("GET / should return Hello World", async () => {
    const res = await request(app).get("/");
    expect(res.statusCode).toBe(200);
    expect(res.text).toMatch(/Hello World/);
  });

  test("GET /health should return ok", async () => {
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty("status", "ok");
  });
});
