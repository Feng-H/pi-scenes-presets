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
