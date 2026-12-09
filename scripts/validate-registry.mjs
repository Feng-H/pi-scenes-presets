#!/usr/bin/env node
/**
 * Validate index.json before it lands on main.
 *
 * The rules mirror /scene registry validate in Feng-H/pi-scenes
 * (src/core.ts validateRegistryIndex) so a PR here and a local pre-flight
 * agree. No dependencies: Node 22+.
 *
 *   node scripts/validate-registry.mjs                 # offline
 *   node scripts/validate-registry.mjs --remote        # + git ls-remote
 *   node scripts/validate-registry.mjs --json
 */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const NAME_RE = /^[a-z0-9][a-z0-9-]*$/;
const SOURCE_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const KNOWN_KEYS = new Set(["name", "description", "source", "ref", "path", "keywords", "icon", "builtin"]);

/** Pure rule check for the whole index document. */
export function validateIndex(data) {
	const issues = [];
	const add = (level, code, message, name) => issues.push({ level, code, message, name });

	if (!data || typeof data !== "object" || Array.isArray(data)) {
		add("error", "index-shape", "index.json must be a JSON object");
		return issues;
	}
	if (data.schemaVersion !== 1) add("error", "schema-version", "schemaVersion must be 1");
	if (!Array.isArray(data.presets)) {
		add("error", "presets-not-array", "presets must be an array");
		return issues;
	}

	const seen = new Map();
	data.presets.forEach((raw, index) => {
		const at = `#${index}`;
		if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
			add("error", "entry-not-object", `${at}: entry must be an object`);
			return;
		}
		const name = typeof raw.name === "string" ? raw.name.trim() : "";
		if (!name) add("error", "name-missing", `${at}: name is required`);
		else if (!NAME_RE.test(name)) add("error", "name-pattern", `${at}: name "${name}" must match ${NAME_RE}`, name);
		else if (seen.has(name)) add("error", "name-duplicate", `${at}: duplicate name "${name}" (first at #${seen.get(name)})`, name);
		else seen.set(name, index);

		const description = typeof raw.description === "string" ? raw.description.trim() : "";
		if (!description) add("error", "description-missing", `${at}: description is required`, name);
		else if (description.length > 160) add("error", "description-too-long", `${at}: description is ${description.length} chars (max 160)`, name);
		else if (description.length > 100) add("warning", "description-long", `${at}: description is ${description.length} chars (recommended ≤100)`, name);

		const source = typeof raw.source === "string" ? raw.source.trim() : "";
		if (!source) add("error", "source-missing", `${at}: source is required`, name);
		else if (/\s/.test(source)) add("error", "source-whitespace", `${at}: source contains whitespace`, name);
		else if (!/^https?:\/\/\S+$/.test(source) && !SOURCE_RE.test(source)) add("error", "source-shape", `${at}: source "${source}" must be owner/repo or https://…`, name);

		for (const key of ["ref", "path"]) {
			const value = raw[key];
			if (value === undefined) continue;
			if (typeof value !== "string") add("error", `${key}-type`, `${at}: ${key} must be a string`, name);
			else if (value.startsWith("/") || value.split("/").includes("..")) add("error", `${key}-shape`, `${at}: ${key} must be relative and stay inside the repo`, name);
		}
		if (raw.keywords !== undefined && (!Array.isArray(raw.keywords) || raw.keywords.some((k) => typeof k !== "string"))) {
			add("error", "keywords-type", `${at}: keywords must be a string array`, name);
		}
		for (const key of Object.keys(raw)) {
			if (!KNOWN_KEYS.has(key)) add("warning", "unknown-key", `${at}: unknown key "${key}"`, name);
		}
	});
	return issues;
}

export function sourceUrl(source) {
	return /^https?:\/\//i.test(source) ? source.replace(/\.git$/i, "") : `https://github.com/${source.replace(/\.git$/i, "")}`;
}

/** Reachability check, deduplicated by source. Returns issues only. */
export function validateSources(presets, lsRemote) {
	const issues = [];
	const seen = new Set();
	for (const preset of presets) {
		if (!preset || typeof preset.source !== "string" || !preset.source.trim()) continue;
		const url = sourceUrl(preset.source.trim());
		if (seen.has(url)) continue;
		seen.add(url);
		if (!lsRemote(url)) issues.push({ level: "error", code: "source-unreachable", message: `source unreachable: ${preset.source}`, name: preset.name });
	}
	return issues;
}

function defaultLsRemote(url) {
	return spawnSync("git", ["ls-remote", "--exit-code", url, "HEAD"], { encoding: "utf8", timeout: 30_000 }).status === 0;
}

/** Best-effort line number for a preset name, for GitHub annotations. */
function lineOf(text, name) {
	if (!name) return 1;
	const lines = text.split("\n");
	const i = lines.findIndex((l) => l.includes(`"name": "${name}"`) || l.includes(`"name":"${name}"`));
	return i >= 0 ? i + 1 : 1;
}

function main() {
	const args = process.argv.slice(2);
	const remote = args.includes("--remote");
	const json = args.includes("--json");
	const fileArg = args.indexOf("--file");
	const file = fileArg >= 0 ? args[fileArg + 1] : "index.json";

	let text;
	try {
		text = fs.readFileSync(path.resolve(file), "utf8");
	} catch (err) {
		console.error(`cannot read ${file}: ${err.message}`);
		process.exit(1);
	}

	let data;
	try {
		data = JSON.parse(text);
	} catch (err) {
		console.error(`::error file=${file}::invalid JSON: ${err.message}`);
		process.exit(1);
	}

	const issues = validateIndex(data);
	if (remote && Array.isArray(data.presets)) issues.push(...validateSources(data.presets, defaultLsRemote));

	const errors = issues.filter((i) => i.level === "error");
	const warnings = issues.filter((i) => i.level === "warning");

	if (json) {
		console.log(JSON.stringify({ ok: errors.length === 0, count: data.presets?.length ?? 0, issues }, null, 2));
	} else {
		for (const issue of issues) {
			const line = lineOf(text, issue.name);
			const tag = issue.level === "error" ? "error" : "warning";
			if (process.env.GITHUB_ACTIONS === "true") console.log(`::${tag} file=${file},line=${line}::${issue.code}: ${issue.message}`);
			else console.log(`${issue.level === "error" ? "✖" : "⚠"} ${issue.code}: ${issue.message}`);
		}
		const count = data.presets?.length ?? 0;
		console.log(`${errors.length === 0 ? "✅" : "❌"} ${file}: ${count} preset(s), ${errors.length} error(s), ${warnings.length} warning(s)`);
	}

	process.exit(errors.length === 0 ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
