// 智能超链接识别 - 弹出窗口脚本

// 内容脚本无法（或不应）在这些页面生效
const BLOCKED_PROTOCOLS = [
	'chrome:',
	'chrome-extension:',
	'chrome-untrusted:',
	'edge:',
	'about:',
	'brave:',
	'file:',
	'devtools:',
	'view-source:',
	'moz-extension:',
]

// 主题初始化由 shared/theme.js 负责（在 <head> 中同步引入）

document.addEventListener('DOMContentLoaded', function () {
	i18n.init()

	const siteToggle = document.getElementById('siteToggle')
	const statusText = document.getElementById('statusText')
	const currentDomainEl = document.getElementById('currentDomain')
	const linkCountEl = document.getElementById('linkCount')
	const countWrap = document.getElementById('countWrap')
	const metaSep = document.getElementById('metaSep')
	const optionsBtn = document.getElementById('optionsBtn')
	const refreshBtn = document.getElementById('refreshBtn')
	const themeToggle = document.getElementById('themeToggle')
	const langToggle = document.getElementById('langToggle')
	const versionText = document.getElementById('versionText')

	versionText.textContent = 'v' + chrome.runtime.getManifest().version

	let currentHostname = ''

	// 获取当前标签页信息并初始化 UI
	chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
		if (!tabs[0] || !tabs[0].url) return

		let parsedUrl
		try {
			parsedUrl = new URL(tabs[0].url)
		} catch {
			showUnsupported()
			return
		}

		if (BLOCKED_PROTOCOLS.indexOf(parsedUrl.protocol) !== -1) {
			showUnsupported()
			return
		}

		currentHostname = parsedUrl.hostname
		currentDomainEl.textContent = currentHostname
		// 超长域名在 UI 上省略，完整值留给 title 与读屏
		currentDomainEl.title = currentHostname

		chrome.storage.sync.get(['config'], function (result) {
			const config = result.config || {}
			const whitelist = config.whitelist || []
			const isWhitelisted = whitelist.some(function (d) {
				return currentHostname === d || currentHostname.endsWith('.' + d)
			})

			siteToggle.checked = isWhitelisted
			updateUI(isWhitelisted)

			if (isWhitelisted) {
				fetchLinkCount(tabs[0].id)
			}
		})
	})

	// per-site 开关
	siteToggle.addEventListener('change', function () {
		if (!currentHostname) return

		chrome.runtime.sendMessage(
			{ action: 'toggleWhitelist', domain: currentHostname },
			function (response) {
				if (!response) return
				updateUI(response.whitelisted)

				chrome.tabs.query(
					{ active: true, currentWindow: true },
					function (tabs) {
						if (tabs[0]) {
							chrome.tabs.reload(tabs[0].id)
						}
					}
				)
			}
		)
	})

	optionsBtn.addEventListener('click', function () {
		chrome.runtime.openOptionsPage()
	})

	refreshBtn.addEventListener('click', function () {
		chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
			if (tabs[0]) {
				chrome.tabs.reload(tabs[0].id)
				window.close()
			}
		})
	})

	function fetchLinkCount(tabId) {
		chrome.tabs.sendMessage(
			tabId,
			{ action: 'getLinkCount' },
			function (response) {
				if (chrome.runtime.lastError || !response) {
					linkCountEl.textContent = '0'
					return
				}
				linkCountEl.textContent = String(response.count || 0)
			}
		)
	}

	function setStatus(key, modifier) {
		statusText.textContent = i18n.t(key)
		statusText.className = 'status ' + modifier
	}

	function updateUI(whitelisted) {
		siteToggle.disabled = false
		if (whitelisted) {
			setStatus('popup.status.enabled', 'status-enabled')
			countWrap.hidden = false
			metaSep.hidden = false
			return
		}
		setStatus('popup.status.disabled', 'status-disabled')
		countWrap.hidden = true
		metaSep.hidden = true
		linkCountEl.textContent = '0'
	}

	function showUnsupported() {
		currentDomainEl.textContent = '—'
		currentDomainEl.title = ''
		siteToggle.checked = false
		siteToggle.disabled = true
		setStatus('popup.status.unsupported', 'status-disabled')
		countWrap.hidden = true
		metaSep.hidden = true
	}

	// 主题切换（解析与落盘都交给 shared/theme.js）
	themeToggle.addEventListener('click', function () {
		const theme = globalThis.SmartLinkifyTheme
		const current = theme.resolve(
			document.documentElement.getAttribute('data-theme')
		)
		const newTheme = current === 'dark' ? 'light' : 'dark'
		theme.apply(newTheme)
		theme.watch(newTheme)

		chrome.storage.sync.get(['config'], function (result) {
			const config = result.config || {}
			config.theme = newTheme
			chrome.storage.sync.set({ config: config })
		})
	})

	// 语言切换
	langToggle.addEventListener('click', function () {
		i18n.toggle()
		if (siteToggle.disabled) {
			setStatus('popup.status.unsupported', 'status-disabled')
		} else {
			updateUI(siteToggle.checked)
		}
	})
})
