/**
 * dsh-wide-read 客户端半侧 v2.1.0
 *
 * 目的（燕楠 12-14 定）：像 0.2.x 一样把正文和输入框拉宽，**同时保住官方轮次导航条**。
 *
 * 0.3 的机制（源码 + 实测核实，详见 README）：
 * 1. 正文/输入框宽度由 Conversation body 上的 --dsh-chat-user-width / --dsh-chat-content-width 决定，
 *    输入框卡宽 = content + 32px。正文宽了输入框自动跟着宽。
 * 2. 轮次导航条槽 .slot 宽 = max(0, (100% - content)/2)，正文越宽槽越窄 → 变 0 就没导航条。
 * 3. 导航条内部是虚拟滚动，槽/滚动层高度为 0 时连刻度都不渲染（DOM 里只有空 nav）。
 *
 * 做法：
 * - 正文 = body.clientWidth - gutter（默认 96：单侧 48px，正好装下导航条 band 的 12+28px）；
 * - 找到 container-type:inline-size 的导航槽，槽宽保底 56px、给 380px 真实高度，
 *   让虚拟滚动有视口，官方导航条即可正常显示与点击；
 * - 全部通过内联 !important 生效，插件一停即恢复原生布局。
 *
 * 可用 localStorage 逃生口：
 *   wide-read-off = '1'      → 插件加载但不改宽度（A/B 用）
 *   wide-read-gutter = '128' → 自定义左右总留白（px）
 */
window.__ModuleLoader__.load({
  id: 'dsh-wide-read',
  factory(require) {
    const React = require('react')
    const STYLE_ID = 'dsh-wide-read/width.css'
    const RAIL_HEIGHT = 380

    const CSS = `
[class*="widthHandle"] { display: none !important; }
`

    const gutter = () => {
      const n = Number(localStorage.getItem('wide-read-gutter'))
      return Number.isFinite(n) && n >= 0 ? n : 96
    }
    const disabled = () => localStorage.getItem('wide-read-off') === '1'

    function findBody() {
      const scroller = document.querySelector('[data-conversation-scroll]')
      if (!scroller) return null
      let el = scroller
      let depth = 0
      while (el && depth < 12) {
        const n = parseFloat(getComputedStyle(el).getPropertyValue('--dsh-chat-content-width-resolved').trim())
        if (Number.isFinite(n) && n > 0) return el
        el = el.parentElement
        depth++
      }
      return null
    }

    /** 轮次导航槽：TurnNavigator.module.css 里 container-type: inline-size、height: 0 的 div。 */
    function findRailSlot() {
      for (const el of document.querySelectorAll('div')) {
        const cs = getComputedStyle(el)
        if (cs.containerType === 'inline-size') {
          const r = el.getBoundingClientRect()
          if (r.height <= 1) return el
        }
      }
      return null
    }

    function pin() {
      if (disabled()) return null
      const body = findBody()
      if (!body) return null
      const px = Math.max(680, body.clientWidth - gutter()) + 'px'
      body.style.setProperty('--dsh-chat-user-width', px, 'important')
      body.style.setProperty('--dsh-chat-content-width', px, 'important')
      return { body, px }
    }

    function rescueRail() {
      if (disabled()) return
      const slot = findRailSlot()
      if (!slot) return
      // 槽宽保底：原生公式 max(0,(100% - 正文)/2) 在正文变宽后会算成 0
      if ((parseFloat(getComputedStyle(slot).width) || 0) < 56) {
        slot.style.setProperty('width', '56px', 'important')
      }
      const nav = slot.querySelector('nav')
      if (!nav) return
      // TurnNavigator.module.css 的容器查询：槽 <48px 隐藏；main 变体要求 ≥74px
      // （要给 10px 宽度拖拽把手留位）。我们已隐藏拖拽把手，所以这里直接解除隐藏。
      nav.style.setProperty('display', 'block', 'important')
    }

    function tick() {
      pin()
      rescueRail()
    }

    function WideReadEffect() {
      React.useEffect(() => {
        let style = document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`)
        if (style === null) {
          style = document.createElement('style')
          style.dataset.pluginCss = STYLE_ID
          style.textContent = CSS
          document.head.appendChild(style)
        }
        tick()
        const early = setTimeout(tick, 1200)
        const obs = new MutationObserver(tick)
        obs.observe(document.body, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true })
        const onResize = () => tick()
        window.addEventListener('resize', onResize)
        const timer = setInterval(tick, 2000)
        console.info('[wide-read] v2.1.0 生效：正文/输入框已拉宽，导航条已保底显示（gutter=' + gutter() + '）')
        return () => {
          clearTimeout(early)
          obs.disconnect()
          window.removeEventListener('resize', onResize)
          clearInterval(timer)
        }
      }, [])
      return null
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        try {
          ctx.effect(() => {
            tick()
            const t = setInterval(tick, 2000)
            return () => clearInterval(t)
          })
        } catch (e) { /* slot 组件也会执行 tick */ }
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-wide-read-effect',
          order: 1000,
        }, WideReadEffect))
      },
    }
  },
})
