# dsh-wide-read

> Make the DeepSeek Harness transcript use the full width of the conversation column. **Client-only: no tools, no model cost, no session-log writes.**

[中文说明](#中文) · [English](#english)

---

## English

### What it does

DeepSeek Harness sizes the transcript with `--dsh-chat-content-width`
(default `clamp(680px, 64%, 880px)` outside a dragged width). This plugin pins
both width axes to `100%`, so the conversation and the composer use the whole
column instead of a narrow reading measure. Width drag handles are hidden.

### Compatibility

| DSH version | Status |
|---|---|
| 0.2.x | ✅ works (ancestor custom-property override) |
| **0.3.0-rc.1** | ✅ works since **v0.2.0** (inline-property override, see below) |

**Why 0.2.0 exists — the 0.3.0 change.** In 0.3.0 the conversation body computes
its width from an *inline* custom property:

```css
--dsh-chat-content-width-resolved: var(--dsh-chat-user-width, clamp(680px, calc(var(--dsh-conversation-column-width) * .64), 880px));
--dsh-chat-content-width: var(--dsh-chat-content-width-resolved);
```

and the client writes `--dsh-chat-user-width: <px>` **inline** on the body
element when the width is dragged. Inline declarations beat stylesheet
declarations on ancestors, so the old "override a variable on the skeleton
root" trick silently stopped working. 0.2.0 locates the element that carries
the inline property, pins it with `setProperty(..., 'important')`, and keeps it
pinned with a `MutationObserver`.

This is a workaround over an internal detail. If DSH ever exposes a documented
full-width switch (see the upstream feature request), this plugin will retire
itself.

### Install

The plugin ships as a bundle under `bundles/`:

```
bundles/dsh-wide-read/
├── package.json
├── cordis.patch.yml
├── index.js
├── client.js
└── LICENSE
```

Point the profile at the directory (`link:` source) or copy it under the
profile's `bundles/` folder, then restart DSH (or refresh the page once the
client bundle is served). It registers through `window.__ModuleLoader__.load`.

### Notes

- No network access, no storage, no telemetry.
- Uses `MutationObserver` + a 1.5 s interval fallback; negligible cost.
- If a future DSH release changes the width internals again, open an issue.

### License

MIT. See [LICENSE](LICENSE).

---

## 中文

### 它做什么

DeepSeek Harness 默认把正文限制在 `clamp(680px, 64%, 880px)`；这个插件把正文与输入框的宽度钉到 `100%`，让对话铺满整列，同时隐藏宽度拖拽条。

### 兼容性

| DSH 版本 | 状态 |
|---|---|
| 0.2.x | ✅ 有效（祖先自定义属性覆盖） |
| **0.3.0-rc.1** | ✅ **v0.2.0 起**有效（改为内联属性覆盖） |

**为什么有 0.2.0（0.3.0 改了什么）**：0.3.0 把正文宽度改成由**内联**自定义属性 `--dsh-chat-user-width` 计算（见上面 CSS），而内联样式优先级高于祖先的样式表声明，旧做法（在骨架根上覆盖变量）因此静默失效。0.2.0 改为找到真正带内联属性的元素，用 `setProperty(..., 'important')` 钉住，并用 MutationObserver 保持。

这是对内部实现的兼容层；如果 DSH 官方提供「正文全宽/阅读宽度」开关或稳定的覆盖契约，本插件即可退役。

### 安装

作为 bundle 放在 `bundles/dsh-wide-read/`，在 profile 里以 `link:` 方式引用（或复制到 profile 的 bundles 目录），重启 DSH 即可；客户端 bundle 由页面加载。

### 其他

- 无网络请求、无存储、无遥测。
- 仅客户端插件：不注册工具、不占模型 token、不写会话日志。

### 许可

MIT，见 [LICENSE](LICENSE)。
