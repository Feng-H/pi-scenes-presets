# pi-scenes-presets

Community preset registry for [pi-scenes](https://github.com/Feng-H/pi-scenes).

**[English](#english) | [简体中文](#简体中文)**

## English

`index.json` is the registry that `/scene search` reads (plain HTTPS, no accounts, no tokens):

```jsonc
{
  "schemaVersion": 1,
  "presets": [
    {
      "name": "my-scene",
      "description": "One sentence.",
      "icon": "🔥",
      "source": "owner/repo",        // GitHub repo (or full URL)
      "path": "scene.json",          // optional; scene.json / scenes.json / Claude plugin are auto-detected
      "ref": "main",                 // optional; default main, then master
      "keywords": ["word"]           // optional; matched by /scene search
    }
  ]
}
```

- Entries with `"builtin": true` are already shipped with pi-scenes — `/scene add` will point you at the built-in name instead.
- Everything else must be a **scene package**: a repository containing `scene.json`, `scenes.json`, or a Claude plugin (`.claude-plugin/plugin.json`) with optional `skills/` and `prompts/` directories.

### Validate before you open a PR

CI runs the same rules on every PR; a failing entry gets a per-issue annotation on `index.json` instead of landing on `main`. Run it locally first:

```bash
node scripts/validate-registry.mjs --remote   # offline + git ls-remote reachability
node scripts/validate-registry.mjs --json     # machine-readable
```

Rules: `name` matches `^[a-z0-9][a-z0-9-]*$` and is unique, `description` is required (error above 160 chars, warning above 100), `source` is `owner/repo` or `https://…` with no whitespace, `ref`/`path` stay relative and inside the repo, `keywords` is a string array, unknown keys warn, `schemaVersion` is `1`. `--remote` dedupes sources and checks each with `git ls-remote --exit-code <url> HEAD`.

### Submit

1. Publish your scene repository (see the [preset guide](https://github.com/Feng-H/pi-scenes/blob/master/docs/PRESET-GUIDE.md)).
2. Open a PR here adding one entry to `index.json`.
3. A maintainer verifies the repo resolves and merges.

Install anything from here with:

```text
/scene search <query>
/scene add owner/repo
```

## 简体中文

`index.json` 是 `/scene search` 读取的注册表（纯 HTTPS，无账号、无 token）：

- `"builtin": true` 的条目是 pi-scenes 内置场景，`/scene add` 会提示直接用内置名字。
- 其余条目必须是**场景包**：仓库里含 `scene.json`、`scenes.json` 或 Claude 插件（`.claude-plugin/plugin.json`），可选 `skills/` 与 `prompts/` 目录。

### 提交前自检

CI 会对每个 PR 跑同一套规则；不合格条目会在 `index.json` 上给出逐条 annotation，而不是直接落到 `main`。本地先跑：

```bash
node scripts/validate-registry.mjs --remote   # 离线规则 + git ls-remote 可达性
node scripts/validate-registry.mjs --json     # 机器可读
```

规则：`name` 匹配 `^[a-z0-9][a-z0-9-]*$` 且唯一；`description` 必填（超过 160 字符报错，超过 100 警告）；`source` 为 `owner/repo` 或 `https://…`，不含空白；`ref`/`path` 必须是仓库内相对路径；`keywords` 为字符串数组；未知字段警告；`schemaVersion` 必须为 `1`。`--remote` 会去重来源并逐个执行 `git ls-remote --exit-code <url> HEAD`。

### 提交

1. 先发布你的场景仓库（见[预置指南](https://github.com/Feng-H/pi-scenes/blob/master/docs/PRESET-GUIDE.md)）。
2. 在本仓库提 PR，往 `index.json` 加一条。
3. 维护者核验仓库可解析后合并。

安装：

```text
/scene search <关键词>
/scene add owner/repo
```

## License

MIT
