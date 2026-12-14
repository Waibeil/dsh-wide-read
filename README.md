# dsh-wide-read

> Make the DeepSeek Harness transcript **and composer** use (almost) the full conversation column, **without killing the turn navigator**. Client-only: no tools, no model cost, no session-log writes.

[中文说明](#中文) · [English](#english)

- **Version**: 2.0.0 · **Verified on**: DSH 0.3.0-rc.1 (desktop profile)
- **License**: MIT
- **Upstream context**: feature request — https://github.com/deepseek-ai/deepseek-harness/discussions/15539

---

## English

### What it does

| Area | Default DSH | With this plugin |
|---|---|---|
| Transcript width | `clamp(680px, 64%, 880px)` | `conversation body width − 96px` (48px gutter each side) |
| Composer card | `transcript + 32px` | follows the transcript automatically |
| Turn-navigator rail (0.3) | let its slot collapse when the transcript is wide | slot kept ≥ 56px wide, 380px tall, centred — rail stays visible and clickable |

### Why it is not a one-line width override (0.3 internals)

Three separate mechanisms have to agree, or one of them silently disappears:

1. **Width source.** The conversation body computes `--dsh-chat-content-width-resolved` from an **inline** `--dsh-chat-user-width` on the same element. 0.2.x could override a variable on an ancestor; 0.3 writes it inline, so this plugin finds the element whose *computed* `--dsh-chat-content-width-resolved` is non-zero (the conversation body), then pins `--dsh-chat-user-width` / `--dsh-chat-content-width` there with `setProperty(..., 'important')`.
2. **Rail slot.** `TurnNavigator.module.css` sizes its slot as
   `width: max(0px, calc((100% - var(--dsh-chat-content-width)) / 2))`.
   A wide transcript therefore starves the rail to 0px.
3. **Rail visibility.** `TurnNavigator.module.css` hides the rail with container queries on its slot:
   ```css
   @container (width < 48px) { .frame { display: none } }
   @container (width < 74px) { .frame:is([data-conversation-variant='main'] *) { display: none } }
   ```
   The 74px branch reserves room for the 10px width-drag handle. A wide transcript starves the slot below both thresholds, so the `<nav>` stays in the DOM but is `display: none` — indistinguishable from "the rail is gone".

This plugin addresses (1) with the body pin and (2)/(3) by guaranteeing the rail slot ≥ 56px and lifting the rail's `display: none` (the width handle is hidden anyway, so the 74px reserve is moot).

### Compatibility

| DSH version | Status |
|---|---|
| 0.2.x | older plugin line (full-width pin only) |
| **0.3.0-rc.1** | ✅ v2.0.0: transcript + composer wide, rail preserved (verified 2026-12-14) |

This is a compatibility layer over internal layout details. If DSH ships a documented "wide transcript" switch — or fixes the rail slot to reserve a minimum width — this plugin retires itself.

### Install

```
bundles/dsh-wide-read/
├── package.json
├── cordis.patch.yml
├── index.js
├── client.js
└── LICENSE
```

Reference the directory from the profile (`link:` source, listed in `dsh.profile.bundles`), then restart DSH. The client half registers through `window.__ModuleLoader__.load` and materialises through a `shell.overlay` slot component (0.3 client modules are lazy — a side-effect-only module is never executed).

### Tuning & escape hatches

Open the page console:

```js
localStorage.setItem('wide-read-gutter', '128'); location.reload()  // total gutter, default 96
localStorage.setItem('wide-read-off', '1');      location.reload()  // load plugin but do not touch layout (A/B)
localStorage.removeItem('wide-read-gutter'); localStorage.removeItem('wide-read-off'); location.reload()  // back to defaults
```

`gutter` must stay ≥ ~80px for the rail band (`left: 12px; width: 28px`) to sit outside the text.

### Notes

- No network, no storage beyond the two `localStorage` knobs above, no telemetry.
- Keeps layout pinned with a `MutationObserver` on `body[style]` plus a 2 s fallback interval; negligible cost.
- Width drag handles are hidden (`[class*="widthHandle"]`).

## 中文

### 它做什么

| 区域 | DSH 默认 | 本插件 |
|---|---|---|
| 正文宽度 | `clamp(680px, 64%, 880px)` | `对话 body 宽 − 96px`（左右各 48px 留白） |
| 输入框卡 | 正文 + 32px | 自动跟随正文变宽 |
| 0.3 轮次导航条 | 正文变宽后槽被挤成 0，整条消失 | 槽保底 56px 宽、380px 高并居中，导航条可见可点 |

### 为什么不是"改一行宽度"（0.3 的三个环节）

1. **宽度来源**：0.3 的对话 body 用**内联** `--dsh-chat-user-width` 计算最终宽度；0.2.x 那种"在祖先上覆盖变量"的做法会失效。本插件先找到「计算值 `--dsh-chat-content-width-resolved` 非零」的元素（即真正的 body），再用 `setProperty(..., 'important')` 钉住。
2. **导航条槽宽**：`TurnNavigator.module.css` 里槽宽 = `max(0px, (100% − 正文宽) / 2)`，正文越宽槽越窄。
3. **导航条可见性**：`TurnNavigator.module.css` 用容器查询把导航条藏起来：
   ```css
   @container (width < 48px) { .frame { display: none } }
   @container (width < 74px) { .frame:is([data-conversation-variant='main'] *) { display: none } }
   ```
   74px 那条是**给 10px 宽度拖拽把手留位**。正文变宽后槽宽低于两个阈值，`<nav>` 还在 DOM 里，但 `display:none` —— 看起来与"导航条没了"完全一样。

本插件对 (2)(3) 的处理：保证槽宽 ≥ 56px，并解除 `<nav>` 的 `display:none`（拖拽把手已被隐藏，74px 预留不再必要）。

### 兼容性

| DSH 版本 | 状态 |
|---|---|
| 0.2.x | 旧版插件（仅全宽） |
| **0.3.0-rc.1** | ✅ v2.0.0：正文 + 输入框变宽，导航条保留（2026-12-14 实测） |

### 安装

作为 bundle 放在 `bundles/dsh-wide-read/`，profile 里用 `link:` 引用并列入 `dsh.profile.bundles`，重启 DSH 生效。客户端半侧通过 `window.__ModuleLoader__.load` 注册，并借 `shell.overlay` 的空组件物化（0.3 的客户端模块是惰性的，纯副作用模块不会被执行）。

### 调整与逃生口

```js
localStorage.setItem('wide-read-gutter', '128'); location.reload()  // 总留白，默认 96
localStorage.setItem('wide-read-off', '1');      location.reload()  // 加载但不改布局（A/B 用）
localStorage.removeItem('wide-read-gutter'); localStorage.removeItem('wide-read-off'); location.reload()  // 恢复默认
```

`gutter` 建议 ≥ 80px，否则导航条 band（`left:12px; width:28px`）会压到正文。

### 许可

MIT，见 [LICENSE](LICENSE)。
