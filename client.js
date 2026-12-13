/**
 * Client half of dsh-wide-read (v0.2.0)。
 *
 * DSH 0.3.0 把正文宽度改成「内联自定义属性」：
 *   Conversation body 上定义
 *     --dsh-chat-content-width-resolved: var(--dsh-chat-user-width, clamp(680px, calc(column * .64), 880px))
 *     --dsh-chat-content-width: var(--dsh-chat-content-width-resolved)
 *   而 JS 会往容器上内联 `--dsh-chat-user-width: <px>`（拖拽宽度时）。
 * 旧做法（在祖先元素上覆盖变量）会被内联样式压掉，所以 0.3.0 里失效。
 *
 * 新做法：找到那个带内联 `--dsh-chat-user-width` 的元素，用 `setProperty(..., 'important')`
 * 把用户宽度钉成 100%；再用 MutationObserver 兜住后续的拖拽/重渲染。
 * 仍然 client-only：无工具、无模型成本、不写会话日志。
 */
window.__ModuleLoader__.load({
  id: 'dsh-wide-read',
  factory() {
    const STYLE_ID = 'dsh-wide-read/width.css'
    const CSS = `
/* 隐藏宽度拖拽条（轴已钉满）。旧版选择器保留，兼容 0.2.x */
[class*="widthHandle"] { display: none !important; }

/* 兜底：0.2.x 直接把变量挂在骨架根上时也生效 */
[data-phase]:has([data-conversation-scroll]) {
  --dsh-chat-content-width: 100% !important;
  --dsh-chat-user-width: 100% !important;
}
`

    function pinHost() {
      const scroller = document.querySelector('[data-conversation-scroll]')
      if (!scroller) return
      // 找带内联 --dsh-chat-user-width 的最近祖先前，先把 scroller 自己也覆盖
      const targets = new Set([scroller])
      let el = scroller.parentElement
      let depth = 0
      while (el && depth < 8) {
        if (el.getAttribute && String(el.getAttribute('style') || '').includes('--dsh-chat-user-width')) targets.add(el)
        el = el.parentElement
        depth++
      }
      for (const t of targets) {
        if (!t.style) continue
        t.style.setProperty('--dsh-chat-user-width', '100%', 'important')
        t.style.setProperty('--dsh-chat-content-width', '100%', 'important')
      }
    }

    return {
      inject: [],
      apply(ctx) {
        ctx.effect(() => {
          if (document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`) === null) {
            const tag = document.createElement('style')
            tag.dataset.pluginCss = STYLE_ID
            tag.textContent = CSS
            document.head.appendChild(tag)
          }
          pinHost()
          const obs = new MutationObserver(() => pinHost())
          obs.observe(document.body, { attributes: true, attributeFilter: ['style'], subtree: true, childList: true })
          const timer = setInterval(pinHost, 1500)
          return () => { obs.disconnect(); clearInterval(timer) }
        })
      },
    }
  },
})
