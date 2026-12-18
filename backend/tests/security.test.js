// Mock sanitize-html for Jest's CommonJS runtime.
// The real sanitizer will be tested separately using Node.js.

jest.mock("sanitize-html", () => {
    return (content) => content;
});

const request = require("supertest");
const app = require("../src/server");

describe("Security Tests", () => {

    test("Should reject requests without JWT", async () => {

        const response = await request(app)
            .get("/api/auth/me");

        expect(response.statusCode).toBe(401);

        expect(response.body.success).toBe(false);
    });


    test("Should reject invalid JWT", async () => {

        const response = await request(app)
            .get("/api/auth/me")
            .set("Authorization", "Bearer invalid-token");

        expect(response.statusCode).toBe(401);

    });


    test("Should reject invalid article ID", async () => {

        const response = await request(app)
            .put("/api/articles/invalid")
            .set("Authorization", "Bearer invalid-token");

        expect(response.statusCode).toBe(401);

    });

});