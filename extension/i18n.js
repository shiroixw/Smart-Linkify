// 智能超链接识别 - 扩展国际化模块

/* exported i18n */
const i18n = {
	// 翻译词典
	translations: {
		'zh-CN': {
			// Popup
			'popup.title': '智能超链接识别',
			'popup.status.enabled': '已启用',
			'popup.status.disabled': '未启用',
			'popup.status.unsupported': '不可用',
			'popup.count.unit': '处',
			'popup.btn.settings': '设置',
			'popup.btn.refresh': '刷新',
			'popup.toggle.label': '为当前网站启用链接转换',

			// Options
			'options.title': '设置 - 智能超链接识别',
			'options.heading': '设置',
			'options.sites.title': '已启用的网站',
			'options.sites.hint': '子域名自动包含',
			'options.sites.placeholder': '输入域名，如 github.com',
			'options.sites.add': '添加',
			'options.sites.empty': '还没有启用任何网站',
			'options.sites.invalid': '域名格式不正确',
			'options.sites.remove': '移除',
			'options.appearance.title': '外观',
			'options.theme.label': '主题',
			'options.lang.label': '语言',
			'options.auto': '自动',
			'options.theme.light': '浅色',
			'options.theme.dark': '深色',
			'options.behavior.title': '行为',
			'options.behavior.newTab': '在新标签页打开链接',
			'options.behavior.strict': '精确匹配（跳过版本号与纯数字）',
			'options.behavior.excludeFileExt': '跳过文件名（如 config.json）',
			'options.advanced.title': '高级',
			'options.advanced.excludedTags': '排除的 HTML 标签',
			'options.advanced.excludedTags.hint':
				'逗号分隔，默认 SCRIPT、STYLE、PRE、CODE、A',
			'options.advanced.excludedTags.placeholder': 'SCRIPT, STYLE, PRE, CODE, A',
			'options.footer.reset': '恢复默认',
			'options.status.saved': '已保存',
			'options.status.failed': '保存失败',
			'options.status.reset': '已恢复默认',
			'options.confirm.reset': '恢复默认设置？已添加的网站会一并清空。',

			// 通用
			'common.switchTheme': '切换主题',
			'common.switchLang': '切换语言',

			// 欢迎页
			'welcome.title': '欢迎使用',
			'welcome.desc': '把网页里的纯文本链接变成可点击的链接。',
			'welcome.step1.title': '为网站开启',
			'welcome.step1.desc': '打开任意网页，点击工具栏图标，把开关打开。',
			'welcome.step2.title': '链接即刻可点',
			'welcome.step2.desc': '页面刷新后，纯文本 URL 与邮箱都会变成链接。',
			'welcome.settings': '打开设置',
			'welcome.start': '开始使用',
		},
		en: {
			// Popup
			'popup.title': 'Smart Linkify',
			'popup.status.enabled': 'On',
			'popup.status.disabled': 'Off',
			'popup.status.unsupported': 'Unavailable',
			'popup.count.unit': 'links',
			'popup.btn.settings': 'Settings',
			'popup.btn.refresh': 'Refresh',
			'popup.toggle.label': 'Enable link conversion on this site',

			// Options
			'options.title': 'Settings - Smart Linkify',
			'options.heading': 'Settings',
			'options.sites.title': 'Enabled sites',
			'options.sites.hint': 'Subdomains included',
			'options.sites.placeholder': 'Domain, e.g. github.com',
			'options.sites.add': 'Add',
			'options.sites.empty': 'No sites enabled yet',
			'options.sites.invalid': 'Invalid domain',
			'options.sites.remove': 'Remove',
			'options.appearance.title': 'Appearance',
			'options.theme.label': 'Theme',
			'options.lang.label': 'Language',
			'options.auto': 'Auto',
			'options.theme.light': 'Light',
			'options.theme.dark': 'Dark',
			'options.behavior.title': 'Behavior',
			'options.behavior.newTab': 'Open links in a new tab',
			'options.behavior.strict': 'Strict matching (skip versions and numbers)',
			'options.behavior.excludeFileExt': 'Skip file names (e.g. config.json)',
			'options.advanced.title': 'Advanced',
			'options.advanced.excludedTags': 'Excluded HTML tags',
			'options.advanced.excludedTags.hint':
				'Comma separated. Default: SCRIPT, STYLE, PRE, CODE, A',
			'options.advanced.excludedTags.placeholder': 'SCRIPT, STYLE, PRE, CODE, A',
			'options.footer.reset': 'Reset',
			'options.status.saved': 'Saved',
			'options.status.failed': "Couldn't save",
			'options.status.reset': 'Defaults restored',
			'options.confirm.reset':
				'Reset all settings? Enabled sites will be cleared too.',

			// 通用
			'common.switchTheme': 'Switch theme',
			'common.switchLang': 'Switch language',

			// 欢迎页
			'welcome.title': 'Welcome',
			'welcome.desc': 'Turn plain text links on any page into clickable ones.',
			'welcome.step1.title': 'Enable it for a site',
			'welcome.step1.desc':
				'Open any page, click the toolbar icon and turn the switch on.',
			'welcome.step2.title': 'Links become clickable',
			'welcome.step2.desc':
				'After the page reloads, plain URLs and emails turn into links.',
			'welcome.settings': 'Open settings',
			'welcome.start': 'Get started',
		},
	},

	// 当前语言
	currentLang: 'zh-CN',

	// 初始化
	init(callback) {
		// 检查 chrome.storage 是否可用
		if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
			chrome.storage.sync.get(['config'], (result) => {
				const config = result.config || {}
				const lang = config.lang

				if (lang && lang !== 'auto' && this.translations[lang]) {
					this.currentLang = lang
				} else {
					// 自动检测浏览器语言
					const browserLang = navigator.language || navigator.userLanguage
					this.currentLang = browserLang.startsWith('zh') ? 'zh-CN' : 'en'
				}

				this._applyLangAndTranslations()
				if (callback) callback()
			})
		} else {
			// 如果 chrome.storage 不可用，直接使用浏览器语言
			const browserLang = navigator.language || navigator.userLanguage
			this.currentLang = browserLang.startsWith('zh') ? 'zh-CN' : 'en'
			this._applyLangAndTranslations()
			if (callback) callback()
		}
	},

	// 内部方法：应用语言和翻译
	_applyLangAndTranslations() {
		// 设置 HTML lang 属性
		document.documentElement.setAttribute(
			'lang',
			this.currentLang === 'zh-CN' ? 'zh-CN' : 'en'
		)

		// 应用翻译
		this.applyTranslations()

		// 更新切换按钮状态
		this.updateToggleButton()
	},

	// 应用翻译
	applyTranslations() {
		const elements = document.querySelectorAll('[data-i18n]')
		elements.forEach((el) => {
			const key = el.getAttribute('data-i18n')
			const translation = this.t(key)
			if (translation) {
				el.textContent = translation
			}
		})

		// 更新 placeholder 属性
		const placeholders = document.querySelectorAll(
			'[data-i18n-placeholder]'
		)
		placeholders.forEach((el) => {
			const key = el.getAttribute('data-i18n-placeholder')
			const translation = this.t(key)
			if (translation) {
				el.placeholder = translation
			}
		})

		// 更新 title 属性
		const titles = document.querySelectorAll('[data-i18n-title]')
		titles.forEach((el) => {
			const key = el.getAttribute('data-i18n-title')
			const translation = this.t(key)
			if (translation) {
				el.title = translation
			}
		})

		// 更新 aria-label 属性
		const ariaLabels = document.querySelectorAll(
			'[data-i18n-aria-label]'
		)
		ariaLabels.forEach((el) => {
			const key = el.getAttribute('data-i18n-aria-label')
			const translation = this.t(key)
			if (translation) {
				el.setAttribute('aria-label', translation)
			}
		})
	},

	// 获取翻译
	t(key) {
		return this.translations[this.currentLang]?.[key] || key
	},

	// 设置语言
	setLang(lang, save = true) {
		if (lang === 'auto') {
			const browserLang = navigator.language || navigator.userLanguage
			this.currentLang = browserLang.startsWith('zh') ? 'zh-CN' : 'en'
		} else if (this.translations[lang]) {
			this.currentLang = lang
		}

		document.documentElement.setAttribute(
			'lang',
			this.currentLang === 'zh-CN' ? 'zh-CN' : 'en'
		)

		this.applyTranslations()
		this.updateToggleButton()

		// 保存到 chrome.storage
		if (save) {
			chrome.storage.sync.get(['config'], (result) => {
				const config = result.config || {}
				config.lang = lang
				chrome.storage.sync.set({ config: config })
			})
		}
	},

	// 切换语言（中英文互切）
	toggle() {
		const newLang = this.currentLang === 'zh-CN' ? 'en' : 'zh-CN'
		this.setLang(newLang)
	},

	// 更新切换按钮状态
	updateToggleButton() {
		const btn = document.querySelector('.lang-toggle')
		if (btn) {
			btn.textContent = this.currentLang === 'zh-CN' ? 'EN' : '中'
			btn.title =
				this.currentLang === 'zh-CN'
					? 'Switch to English'
					: '切换到中文'
		}
	},
}
