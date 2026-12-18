const assert = require("node:assert/strict");

const sanitizeContent = require("../src/utils/sanitize");

const maliciousInput = `
    <h2>Gujarati News</h2>
    <script>alert('XSS Attack')</script>
    <p>Latest news from Gujarat</p>
    <img src=x onerror=alert('XSS')>
`;

const result = sanitizeContent(maliciousInput);

console.log("Original Content:");
console.log(maliciousInput);

console.log("\nSanitized Content:");
console.log(result);

// Security assertions

assert.ok(!result.includes("<script>"));

assert.ok(!result.includes("onerror"));

assert.ok(result.includes("<h2>"));

assert.ok(result.includes("<p>"));

console.log("\nSUCCESS: Real XSS sanitization checks passed!");