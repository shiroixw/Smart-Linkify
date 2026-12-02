// 智能超链接识别 - 设置页面脚本（自动保存，无需"保存"按钮）

// 主题初始化由 shared/theme.js 负责（在 <head> 中同步引入）

document.addEventListener('DOMContentLoaded', function () {
	const siteForm = document.getElementById('siteForm')
	const siteInput = document.getElementById('siteInput')
	const siteError = document.getElementById('siteError')
	const siteList = document.getElementById('siteList')
	const siteEmpty = document.getElementById('siteEmpty')
	const openInNewTab = document.getElementById('openInNewTab')
	const strictMode = document.getElementById('strictMode')
	const excludeFileExt = document.getElementById('excludeFileExt')
	const excludedTags = document.getElementById('excludedTags')
	const resetBtn = document.getElementById('resetBtn')
	const saveStatus = document.getElementById('saveStatus')
	const themeRadios = document.querySelectorAll('input[name="theme"]')
	const langRadios = document.querySelectorAll('input[name="lang"]')

	// 默认配置唯一来源（与 content / background 共用）
	const defaultConfig = globalThis.SmartLinkifyConfig.createDefaultConfig()
	const themeLib = globalThis.SmartLinkifyTheme

	let config = defaultConfig
	let statusTimer = null

	// 先应用翻译，再渲染依赖 i18n 的动态内容
	i18n.init(loadConfig)

	/* ---------- 读写配置 ---------- */

	function loadConfig() {
		chrome.storage.sync.get(['config'], function (result) {
			config = Object.assign(
				globalThis.SmartLinkifyConfig.createDefaultConfig(),
				result.config || {}
			)
			render()
		})
	}

	function save(patch) {
		config = Object.assign({}, config, patch)
		chrome.storage.sync.set({ config: config }, function () {
			if (chrome.runtime.lastError) {
				flash(i18n.t('options.status.failed'), true)
				return
			}
			flash(i18n.t('options.status.saved'), false)
		})
	}

	function flash(text, isError) {
		clearTimeout(statusTimer)
		saveStatus.textContent = text
		saveStatus.classList.toggle('is-error', !!isError)
		saveStatus.classList.add('show')
		statusTimer = setTimeout(function () {
			saveStatus.classList.remove('show')
		}, 1600)
	}

	/* ---------- 渲染 ---------- */

	function render() {
		openInNewTab.checked = config.openInNewTab !== false
		strictMode.checked = config.strictMode !== false
		excludeFileExt.checked = config.excludeFileExt !== false
		excludedTags.value = (config.excludedTags || defaultConfig.excludedTags).join(
			', '
		)

		setRadio(themeRadios, config.theme || 'auto')
		setRadio(langRadios, config.lang || 'auto')
		renderSites()
	}

	function setRadio(radios, value) {
		radios.forEach(function (radio) {
			radio.checked = radio.value === value
		})
	}

	function renderSites() {
		const list = config.whitelist || []
		siteList.textContent = ''

		list.forEach(function (domain) {
			const item = document.createElement('li')
			item.className = 'chip'

			const label = document.createElement('span')
			label.textContent = domain

			const remove = document.createElement('button')
			remove.type = 'button'
			remove.className = 'chip-remove'
			remove.setAttribute(
				'aria-label',
				i18n.t('options.sites.remove') + ': ' + domain
			)
			remove.addEventListener('click', function () {
				removeSite(domain)
			})
			remove.appendChild(createCloseIcon())

			item.appendChild(label)
			item.appendChild(remove)
			siteList.appendChild(item)
		})

		siteEmpty.hidden = list.length > 0
	}

	/* ---------- 网站列表 ---------- */

	function createCloseIcon() {
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
		svg.setAttribute('viewBox', '0 0 24 24')
		svg.setAttribute('fill', 'none')
		svg.setAttribute('stroke', 'currentColor')
		svg.setAttribute('stroke-width', '2')
		svg.setAttribute('stroke-linecap', 'round')
		svg.setAttribute('aria-hidden', 'true')
		svg.setAttribute('focusable', 'false')

		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
		path.setAttribute('d', 'm6 6 12 12M18 6 6 18')
		svg.appendChild(path)
		return svg
	}

	function normalizeDomain(raw) {
		let value = (raw || '').trim().toLowerCase()
		if (!value) return ''
		value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
		value = value.replace(/^[^/@]*@/, '')
		value = value.split(/[/?#]/)[0]
		value = value.replace(/:\d+$/, '')
		value = value.replace(/^\*\./, '')
		value = value.replace(/^\.+/, '').replace(/\.+$/, '')
		return value
	}

	function isValidDomain(value) {
		if (value === 'localhost') return true
		if (/^(\d{1,3}\.){3}\d{1,3}$/.test(value)) return true
		return /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,24}$/.test(value)
	}

	function addSite() {
		const domain = normalizeDomain(siteInput.value)
		if (!domain || !isValidDomain(domain)) {
			siteError.hidden = false
			siteInput.focus()
			return
		}

		siteError.hidden = true
		siteInput.value = ''

		const list = config.whitelist || []
		if (list.indexOf(domain) === -1) {
			save({ whitelist: list.concat(domain) })
			renderSites()
		}
	}

	function removeSite(domain) {
		const list = (config.whitelist || []).filter(function (item) {
			return item !== domain
		})
		save({ whitelist: list })
		renderSites()
	}

	/* ---------- 事件 ---------- */

	siteForm.addEventListener('submit', function (event) {
		event.preventDefault()
		addSite()
	})

	siteInput.addEventListener('input', function () {
		siteError.hidden = true
	})

	openInNewTab.addEventListener('change', function () {
		save({ openInNewTab: openInNewTab.checked })
	})

	strictMode.addEventListener('change', function () {
		save({ strictMode: strictMode.checked })
	})

	excludeFileExt.addEventListener('change', function () {
		save({ excludeFileExt: excludeFileExt.checked })
	})

	excludedTags.addEventListener('change', function () {
		const list = excludedTags.value
			.split(',')
			.map(function (tag) {
				return tag.trim().toUpperCase()
			})
			.filter(function (tag) {
				return tag.length > 0
			})
		const next = list.length > 0 ? list : defaultConfig.excludedTags
		excludedTags.value = next.join(', ')
		save({ excludedTags: next })
	})

	themeRadios.forEach(function (radio) {
		radio.addEventListener('change', function () {
			themeLib.apply(radio.value)
			themeLib.watch(radio.value)
			save({ theme: radio.value })
		})
	})

	langRadios.forEach(function (radio) {
		radio.addEventListener('change', function () {
			config.lang = radio.value
			// 旧语言的"已保存"提示不要残留
			saveStatus.classList.remove('show')
			i18n.setLang(radio.value)
			// 域名 chips 的 aria-label 是动态拼的，切语言后重渲染
			renderSites()
		})
	})

	resetBtn.addEventListener('click', function () {
		if (!confirm(i18n.t('options.confirm.reset'))) return

		config = globalThis.SmartLinkifyConfig.createDefaultConfig()
		chrome.storage.sync.set({ config: config }, function () {
			themeLib.apply(config.theme)
			themeLib.watch(config.theme)
			i18n.setLang(config.lang, false)
			render()
			flash(i18n.t('options.status.reset'), false)
		})
	})
})
