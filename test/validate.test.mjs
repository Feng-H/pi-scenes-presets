import test from "node:test";
import assert from "node:assert/strict";
import { sourceUrl, validateIndex, validateSources } from "../scripts/validate-registry.mjs";

const base = () => ({ name: "sales", description: "sales workflow", source: "acme/presets" });
const codes = (p) => validateIndex({ schemaVersion: 1, presets: [p] }).map((i) => i.code);

test("valid index", () => {
	assert.deepEqual(validateIndex({ schemaVersion: 1, presets: [base()] }), []);
	assert.deepEqual(validateIndex({ schemaVersion: 1, presets: [base(), { ...base(), name: "research", source: "https://example.com/x" }] }), []);
});

test("document shape", () => {
	assert.equal(validateIndex(null)[0].code, "index-shape");
	assert.equal(validateIndex({ presets: [] })[0].code, "schema-version");
	assert.equal(validateIndex({ schemaVersion: 1 })[0].code, "presets-not-array");
	assert.equal(validateIndex({ schemaVersion: 1, presets: [null] })[0].code, "entry-not-object");
});

test("name rules", () => {
	assert.deepEqual(codes({ ...base(), name: "" }), ["name-missing"]);
	assert.deepEqual(codes({ ...base(), name: "Bad_Name" }), ["name-pattern"]);
	assert.deepEqual(validateIndex({ schemaVersion: 1, presets: [base(), { ...base() }] }).map((i) => i.code), ["name-duplicate"]);
});

test("description rules", () => {
	assert.deepEqual(codes({ ...base(), description: "" }), ["description-missing"]);
	assert.deepEqual(codes({ ...base(), description: "x".repeat(170) }), ["description-too-long"]);
	assert.deepEqual(codes({ ...base(), description: "x".repeat(120) }), ["description-long"]);
});

test("source / ref / path / keywords / unknown keys", () => {
	assert.deepEqual(codes({ ...base(), source: "" }), ["source-missing"]);
	assert.deepEqual(codes({ ...base(), source: "a b/c" }), ["source-whitespace"]);
	assert.deepEqual(codes({ ...base(), source: "not-a-repo" }), ["source-shape"]);
	assert.deepEqual(codes({ ...base(), ref: "/main" }), ["ref-shape"]);
	assert.deepEqual(codes({ ...base(), path: "../x" }), ["path-shape"]);
	assert.deepEqual(codes({ ...base(), keywords: "crm" }), ["keywords-type"]);
	assert.deepEqual(codes({ ...base(), extra: 1 }), ["unknown-key"]);
});

test("sourceUrl normalizes", () => {
	assert.equal(sourceUrl("acme/presets"), "https://github.com/acme/presets");
	assert.equal(sourceUrl("https://github.com/acme/presets.git"), "https://github.com/acme/presets");
});

test("validateSources dedupes and reports unreachable", () => {
	const checked = [];
	const presets = [
		{ name: "a", source: "acme/one" },
		{ name: "b", source: "acme/one" },
		{ name: "c", source: "acme/two" },
	];
	const issues = validateSources(presets, (url) => {
		checked.push(url);
		return !url.endsWith("/two");
	});
	assert.deepEqual(checked, ["https://github.com/acme/one", "https://github.com/acme/two"]);
	assert.equal(issues.length, 1);
	assert.equal(issues[0].code, "source-unreachable");
	assert.equal(issues[0].name, "c");
});
