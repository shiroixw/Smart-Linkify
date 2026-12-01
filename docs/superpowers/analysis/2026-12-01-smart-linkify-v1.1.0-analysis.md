# Smart Linkify v1.1.0 现状分析

> 分析对象：本仓库 `main` @ `73d0958`（v1.1.0，最后一次提交 2026-10-18）
> 分析范围：扩展运行时链路、质量门禁实测、文档一致性；对照上一份 `2026-10-17-smart-linkify-project-analysis.md`（v1.0.5）
> 方法：静态阅读 + 本地执行 `npm test` / `npx eslint@9 .` / `npx tsc -p jsconfig.json`。**本次未装载扩展做浏览器走查**
> 结论：v1.0.5 的两个 P0（识别正则失效、默认无效果且无文档说明）均已处理并经单测锁定；现存问题集中在配置生效时机、Badge 生命周期、国际化冗余与权限收窄，**无阻断级缺陷**。

---

## 1. 相对 v1.0.5 的修复对照

| 旧编号 | 问题 | 现状 | 证据 |
| --- | --- | --- | --- |
| P0-1 | 正则要求三段以上域名，常见 URL 全部不转 | ✅ 已修 | 识别逻辑迁到 `extension/lib/linkify.js`，`test/linkify.test.js` 覆盖 `example.com` / `www.x.com` / `github.com/user/project` |
| P0-2 | 默认不激活却宣传"自动处理" | ✅ 已对齐 | 白名单模型保留（产品决策），README 明写 "does not touch any page yet — you opt in per site" |
| P1-1 | `contenteditable` / 富文本被改写 | ✅ 已修 | `extension/lib/dom-rules.js` 覆盖 `isContentEditable` 与 `role=textbox/searchbox/combobox/spinbutton` |
| P1-2 | 只观察新增元素，纯文本更新漏转 | ✅ 已修 | `content.js` 同时处理 `characterData` 与新增 `TEXT_NODE` |
| P1-3 | 往宿主页写内联样式 | ✅ 已修 | 改为注入 `shared/link.css`，暗色跟随 `prefers-color-scheme` |
| P1-4 | `data-link-converted` 属性污染 | ✅ 已修（性能项待观察） | 改 `WeakSet` 记录，不写 DOM；大页面分批处理仍在 Roadmap |
| P1-5 | 配置默认值三处重复 | ✅ 已修 | `extension/lib/config.js` 为唯一来源，content / background / options 共用 |
| P1-6 | 扩展侧两套 i18n 并存 | ⚠️ 部分 | 自建 `i18n.js` 仍是渲染源；`_locales` 中 6 个 `options_urlMatch_*` 已无引用（见 §4.5） |
| P1-7 | 无测试 / 无 lint / 无 CI | ✅ 已修 | 27 条 `node:test` + ESLint 9 + `checkJs` + `.github/workflows/ci.yml` |
| P1-8 | `ftp://` 被二次加前缀 | ✅ 已修 | `buildHref` 保留已有 scheme，单测覆盖 `ftp://` / `mailto:` |
| P2-1 | 扩展 CSS 无 token | ✅ 已修 | `shared/tokens.css`；三个页面 CSS 硬编码色为 0，由 `test/design-tokens.test.js` 守护 |
| P2-2 | JS 内硬编码色 | ⚠️ 残留 1 处 | `background.js` 的 Badge 色仍写 `#4CAF50`，与主色 `#2563eb` 不一致 |
| P2-3 | 官网图标半迁移 | ⚠️ 未变 | 4 个页面仍从 cdnjs 引 Font Awesome 6.4.0；`website/README.md` 已声明为"装饰性图标走 CDN"的有意取舍 |
| P2-4 | 官网死代码 / 调试残留 | ✅ 已清 | `main.js` 已无 `console.log`、运行期注入 `<style>`、未调用的工具函数 |
| P2-5 | 官网 token 三份重复 | ✅ 已修 | 暗色只保留 `[data-theme='dark']` 一层，`@media` 仅剩主题按钮的无脚本兜底 |
| P2-6 | 权限可收紧 | ❌ 未变 | 仍为 `activeTab` + `<all_urls>`，已列入 Roadmap |
| P2-7 | 开关无名称、tooltip 语义混用 | ✅ 已修 | popup 开关有 `aria-label`；options 的 tooltip 已移出按钮，改为 `aria-describedby` 关联的兄弟节点 |
| P2-8 | 关闭子域会删掉父域条目 | ❌ 未变 | 见 §4.3 |
| P2-9 | URL 尾部与中文查询串处理粗糙 | ✅ 已修 | `trimTrailing` + query 放宽，单测覆盖 `?q=中文`、括号配对、句末标点 |
| P2-10 | 扩展自身页面可被加白名单 | ✅ 已修 | `popup.js` 的 `BLOCKED_PROTOCOLS` 含 `chrome-extension:` / `devtools:` / `view-source:` |

---

## 2. 当前架构

| 文件 | 职责 |
| --- | --- |
| `extension/lib/linkify.js` | 识别纯函数：4 条正则 + 重叠去重 + 尾部标点剥离 + `href` 生成 |
| `extension/lib/dom-rules.js` | 排除规则：标签名、`contenteditable`、输入类 role，沿父链判断 |
| `extension/lib/config.js` | 默认配置唯一来源 |
| `extension/content.js` | 白名单判定 → TreeWalker 遍历 → 文本分片替换 → MutationObserver 增量处理 |
| `extension/background.js` | 首装引导、旧配置迁移、白名单增删、Badge 计数 |
| `extension/shared/*` | 设计 token、主题解析（auto → light/dark）、注入链接样式 |
| `website/*` | 4 页静态站点 + 自建 i18n + token 化 CSS |

数据流：`storage.sync.config`（单 key）→ content script 启动读一次 → 命中白名单才 `init()` → 替换文本 → `updateLinkCount`（300ms 防抖）→ background 写 Badge。

---

## 3. 质量门禁实测（2026-12-01）

```bash
node --test test/*.test.js      # 27 tests / 27 pass / 0 fail
npx eslint@9 .                  # exit 0，无 error / warning
npx tsc -p jsconfig.json        # exit 0
```

CI（`.github/workflows/ci.yml`）在每次 PR 上跑上述三项，并额外校验 `manifest.json` 合法性与版本号一致性；`release.yml` 在 `v*` tag 上校验 tag 与 `package.json` 一致后出包并生成 Release 正文（取自 CHANGELOG）。

测试覆盖面：`linkify`（识别正反例）、`dom-rules`（排除规则）、`design-tokens`（硬编码色、token 引入、暗色单一来源）。`content.js` / `background.js` / `popup.js` / `options.js` 无测试。

---

## 4. 现存问题

### 4.1 配置改动不热更新（中等）

`content.js` 只在启动时读一次 `chrome.storage.sync`，全仓无 `chrome.storage.onChanged` 监听。后果：在设置页改白名单、排除标签、严格模式后，已打开的标签页必须手动刷新；从设置页移除某站白名单后，该站已开页面在刷新前仍继续转换。popup 的站点开关靠 `chrome.tabs.reload` 绕过了这个问题，设置页没有。

### 4.2 Badge 计数被清空后不会自动恢复（中等）

`background.js` 在标签激活与 `status=loading` 时清空徽章，而 content script 只在新 DOM 变化后才重新上报（300ms 防抖）。切走再切回标签页，计数显示为空，直到页面再次变化。

### 4.3 关闭子域开关会删掉父域条目（中等，语义坑）

`background.js` 的 `toggleWhitelist`：先找精确匹配，找不到再找父域后缀匹配并删除命中的那条。在 `docs.github.com` 关闭开关时，若列表里是 `github.com`，整条被删除——用户以为只关了子域。CHANGELOG 1.0.4 把它记为修复，但产品语义上仍是新坑。

### 4.4 白名单无格式校验，保存失败静默（中等）

`options.js` 只按行收集并 trim：用户填 `https://example.com/` 或 `*.example.com` 会被存下，而匹配逻辑是 hostname 精确/后缀比较，这类条目永远不生效且无提示。保存回调也不检查 `chrome.runtime.lastError`；白名单与其它配置同存于 `config` 单个 item，跨过 `storage.sync` 单 item 8KB 上限时写入失败，UI 仍提示"已保存"。

### 4.5 国际化双轨与死键（低）

实际渲染走自建 `extension/i18n.js`；`_locales` 仅被 manifest 的 `__MSG_extName__` / `__MSG_extDescription__` 使用，其余 6 个 `options_urlMatch_*` 键全仓无引用。中文产品名三处不一致：`_locales/zh_CN` 的 `extName` 是"智能超链接助手"，UI 标题是"智能超链接识别"，英文为 Smart Linkify。

### 4.6 覆盖与类型门禁的边界（低）

`jsconfig.json` 的 `include` 只到 `extension/lib/**`，所以 `content.js` / `background.js` / `popup.js` / `options.js` 用错 Chrome API 不会被 `tsc` 或 lint 抓到，也没有测试兜底。

### 4.7 iframe 不处理（低，已知）

`manifest.json` 为 `all_frames: false`，iframe 内文本不转换。已在 README「Known Issues」记录。

### 4.8 权限仍为全站（低，Roadmap）

`activeTab` + `<all_urls>` + content script 匹配 `<all_urls>`。既然实际是白名单站点才干活，改 `optional_host_permissions` + 按需注入可显著降低安装期权限提示与商店审核成本，但涉及注入方式改造，需单独立项。

### 4.9 视觉残留（低）

Badge 色硬编码在 `background.js`，未走 token；官网 4 个页面仍依赖 Font Awesome CDN（离线时图标缺失）。

---

## 5. 建议顺序

1. **一个 PR 收口 4.1–4.4**：加 `storage.onChanged` 监听、按站恢复计数、修正父域删除语义、白名单输入规范化 + 保存失败提示。四项都是十几行级改动，用户感知最直接。
2. **清国际化冗余**（4.5）：删除 `_locales` 死键、统一中文名，并补一条测试断言 `_locales` 键与使用处一致。
3. **扩类型门禁**（4.6）：`jsconfig.json` 的 `include` 扩到 `extension/**/*.js`（需注入 `chrome` 类型声明）。
4. **权限收窄**（4.8）：单独立项，改动注入链路。

---

## 6. 本次未覆盖的验证

- 未装载扩展做真实浏览器走查：配置热更新、Badge 生命周期、关闭子域三条均基于代码推导，未在浏览器复现。
- 未验证 `storage.sync` 超配额时的真实报错形态（仅根据 API 语义与代码缺失的错误处理推断）。
- 未复核官网 4 页在 Font Awesome CDN 不可达时的视觉降级（沿用上一份报告的结论）。
