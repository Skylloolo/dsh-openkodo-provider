/** OpenKodo's DSH settings page. Secrets are written only via Host credentials. */
window.__ModuleLoader__.load({
  id: 'dsh-openkodo',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'openkodo'
    const LOCALE_NS = 'settings.openkodo'
    const FALLBACK_REF = 'OPENKODO_API_KEY'
    const CREDENTIAL_EVENT = 'credentials/reference-updated'

    const en = {
      nav: 'OpenKodo', title: 'OpenKodo',
      intro: 'Use your OpenKodo subscription in Harness. Manage the key, check account limits, and choose which models appear in the selector.',
      loading: 'Loading configuration…', unavailable: 'OpenKodo settings are not available from this Host.',
      keyTitle: 'API key', keyStatusSet: 'Managed key', keyStatusEnv: 'From environment',
      keyStatusConfigured: 'Configured', keyStatusMissing: 'Not set', keyStatusLoading: 'Checking…',
      keyStatusError: 'Status unavailable', keyRemoveFailed: 'The key could not be removed.',
      keyEnvHint: 'The Host is using the key from its launch environment. Saving a managed key here overrides it.',
      keyRemoveHint: 'Removing the managed key restores the environment key if one is set.',
      retry: 'Retry', keyPlaceholder: 'ok_live_…', keySave: 'Save key', keySaving: 'Saving…',
      keyClear: 'Remove', keyClearConfirm: 'Confirm removal', keyRemoving: 'Removing…', cancel: 'Cancel',
      keyHint: 'Create a key in the OpenKodo console. DSH stores it in Host credentials, not in plugin configuration.',
      keyRefHint: 'Credential reference', keySavedToast: 'Key saved.', keyClearedToast: 'Managed key removed.',
      keyFailed: 'The key could not be saved.',

      usageTitle: 'Subscription allowance',
      usageSubtitle: 'Monthly and rolling allowances are shown in $. These amounts are not your wallet balance.',
      usageRemaining: 'Monthly shared pool · remaining', usageAvailable: 'Available allowance',
      usageNoMonthlyLimit: 'This account has no monthly subscription limit.',
      usageUsed: 'Monthly used', usageIncluded: 'Monthly included',
      usageRefresh: 'Refresh allowance', usageRefreshing: 'Refreshing…', usageUpdated: 'Updated',
      usageLoading: 'Reading your subscription allowance…',
      usageNotConfigured: 'Save an API key above to see its remaining allowance.',
      usageAuthFailed: 'OpenKodo rejected this key. Save a valid key and try again.',
      usageFailed: 'The allowance could not be refreshed.', usageStale: 'Showing the last successful reading.',
      usageProgress: '{percent} of the monthly allowance remaining',
      usagePrivacy: 'The Host reads your allowance. The response does not include the API key or account email.',
      usagePoolReset: 'Pool resets', window5h: '5-hour rolling window', window7d: '7-day rolling window',
      windowExpiry: 'Reported window expiry', windowUsed: '{percent} used', windowUsedAmount: '{amount} used',
      windowLimitAmount: 'Allowance limit: {amount}', windowLeft: '{amount} left',
      windowProgress: '{label}: {percent} used', windowRequests: '{used} / {limit} requests',
      windowRequestsUsed: '{used} requests', windowRequestsLimit: 'Request limit: {limit}',
      modelWindow5h: '5-hour requests', modelWindowNoLimit: '{used} requests · limit not reported',
      modelWindowProgress: '{name} 5-hour requests: {percent} used', modelWindowNotReported: 'No reported 5-hour request window',
      modelWindowUnavailable: '5-hour request data unavailable',
      modelWindowsStale: 'Per-model request counts are from the last successful allowance refresh.',
      modelPricing: 'Catalogue rates · USD / 1M tokens',
      modelPricingHint: 'Public token rates, not your balance, actual spend, or account limits.',
      modelPricingUnavailable: 'Rates not reported', modelInputRate: 'Input {price}', modelOutputRate: 'Output {price}',
      modelCacheReadRate: 'Cache read {price}', modelCacheWriteRate: 'Cache write {price}',
      modelCreditMultiplier: 'Catalogue credit multiplier: ×{multiplier}',

      modelsTitle: 'Model visibility',
      modelsSubtitle: 'Set your preferences for model selectors. Only models available to the current account can appear in selectors. Existing conversations keep their selected model.',
      modelsSelected: '{selected} / {total} catalogue models checked', modelsEligible: 'Available and checked: {count}', modelsSavedExplicit: 'Saved explicit selection: {count} IDs',
      modelsSavedAutomatic: 'Saved mode: Automatic', modelsDraftAutomatic: 'Draft mode: Automatic',
      modelsDraftExplicit: 'Draft explicit selection: {count} IDs',
      modelsAutomatic: 'Automatic includes new models as they become available. An explicit selection stays fixed, even when model access changes.',
      modelsEmpty: 'The catalogue returned no models. Refresh to try again.', modelsLoading: 'Reading prices and account model access…',
      modelsRefresh: 'Refresh prices and model access', modelsRefreshing: 'Refreshing…',
      modelsRefreshHint: 'Refresh loads public rates and syncs your account’s available models and Thinking options.',
      modelsRefreshFailed: 'Could not refresh prices and model access.', modelsStale: 'Showing the last loaded public rates.',
      modelsPublicUnavailable: 'The public pricing catalogue could not be loaded. Only separately verified chat models can be listed here.',
      modelsAvailable: 'Available to current account', modelsUnavailable: 'Unavailable to current account', modelsAvailabilityUnknown: 'Account access unknown',
      modelsLastKnown: 'Last known: {status}',
      modelsAccountStale: 'Could not refresh account model access. Showing the last known availability for this key.',
      modelsAccountMissing: 'Set an API key above to see which models this account can use.',
      modelsAccountUnauthorized: 'OpenKodo rejected the current key. Update it above to check model access.',
      modelsAccountUnavailable: 'Could not check which models this account can use. Public rates do not imply access.',
      modelsSearchLabel: 'Search catalogue models', modelsSearchPlaceholder: 'Filter by name or model code…',
      modelsNoMatch: 'No models match this filter.', modelsUseAutomatic: 'Use Automatic', modelsUseExplicit: 'Use current catalogue as a fixed list',
      modelsSave: 'Save visibility', modelsSaving: 'Saving…', modelsDiscard: 'Discard changes',
      modelsUnsaved: 'Unsaved changes', modelsSaved: 'Visibility saved.', modelsSaveFailed: 'Visibility was not saved. Try again.',
      modelsConflict: 'Settings changed after you started editing. Discard this draft to review the latest selection before editing again.',
      modelsShowAll: 'All', modelsShowSelected: 'Selected',
      modelsLastRequired: 'An explicit selection needs at least one ID. Use Automatic to include all models.',
      modelsRetained: '{count} selected IDs are absent from the current catalogue and will be kept in the explicit selection.',
      modelsNoneEligible: 'None of these saved preferences are available to this account. Choose an available model or switch to Automatic.',
      modelsShow: 'Include {name} in model visibility preferences', modelsContext: 'Context', modelsOutput: 'Max output', modelsVision: 'Vision',
    }

    const zh = {
      nav: 'OpenKodo', title: 'OpenKodo',
      intro: '在 Harness 中使用 OpenKodo 订阅。可在这里管理密钥、查看账户额度，以及选择模型选择器中显示的模型。',
      loading: '正在读取配置…', unavailable: '此 Host 未提供 OpenKodo 设置。',
      keyTitle: 'API 密钥', keyStatusSet: '托管密钥', keyStatusEnv: '来自环境变量',
      keyStatusConfigured: '已配置', keyStatusMissing: '未设置', keyStatusLoading: '正在检查…',
      keyStatusError: '状态读取失败', keyRemoveFailed: '密钥移除失败。',
      keyEnvHint: 'Host 正在使用启动环境变量中的密钥。在这里保存托管密钥后，Host 会优先使用它。',
      keyRemoveHint: '移除托管密钥后，如果环境变量中仍有密钥，Host 会改用该密钥。',
      retry: '重试', keyPlaceholder: 'ok_live_…', keySave: '保存密钥', keySaving: '正在保存…',
      keyClear: '移除', keyClearConfirm: '确认移除', keyRemoving: '正在移除…', cancel: '取消',
      keyHint: '请在 OpenKodo 控制台创建密钥。DSH 将密钥保存到 Host 凭据库，而不是插件配置中。',
      keyRefHint: '凭据引用名', keySavedToast: '密钥已保存。', keyClearedToast: '托管密钥已移除。', keyFailed: '密钥保存失败。',

      usageTitle: '订阅额度', usageSubtitle: '月度和滚动额度均以 $ 显示，不是钱包余额。',
      usageRemaining: '月度共享池 · 剩余额度', usageAvailable: '可用额度', usageNoMonthlyLimit: '此账户没有月度订阅额度上限。',
      usageUsed: '月度已用', usageIncluded: '月度总额度',
      usageRefresh: '刷新额度', usageRefreshing: '正在刷新…', usageUpdated: '更新于', usageLoading: '正在读取订阅额度…',
      usageNotConfigured: '在上方保存 API 密钥，即可查看剩余额度。',
      usageAuthFailed: 'OpenKodo 拒绝了此密钥。请保存有效密钥后重试。',
      usageFailed: '订阅额度刷新失败。', usageStale: '当前显示上次成功读取的数值。',
      usageProgress: '月度共享池剩余 {percent}', usagePrivacy: '由 Host 读取，额度响应不含密钥或账户邮箱。',
      usagePoolReset: '共享池重置', window5h: '5 小时滚动窗口', window7d: '7 天滚动窗口',
      windowExpiry: '接口返回的窗口到期时间', windowUsed: '已用 {percent}', windowUsedAmount: '已用 {amount}',
      windowLimitAmount: '额度上限：{amount}', windowLeft: '剩余 {amount}', windowProgress: '{label}：已用 {percent}',
      windowRequests: '请求 {used} / {limit} 次', windowRequestsUsed: '已请求 {used} 次', windowRequestsLimit: '请求上限：{limit} 次',
      modelWindow5h: '5 小时请求', modelWindowNoLimit: '已请求 {used} 次 · 未返回上限',
      modelWindowProgress: '{name} 的 5 小时请求：已用 {percent}', modelWindowsStale: '单模型请求次数来自上次成功刷新的额度数据。',
      modelWindowNotReported: '未返回 5 小时请求窗口', modelWindowUnavailable: '5 小时请求数据不可用',
      modelPricing: '目录费率 · USD / 百万 token', modelPricingHint: '公开 token 费率，并非余额、实际支出或账户额度。',
      modelPricingUnavailable: '未返回费率', modelInputRate: '输入 {price}', modelOutputRate: '输出 {price}',
      modelCacheReadRate: '缓存读取 {price}', modelCacheWriteRate: '缓存写入 {price}', modelCreditMultiplier: '目录积分倍率：×{multiplier}',

      modelsTitle: '模型可见性', modelsSubtitle: '设置模型选择器的显示偏好。只有当前账户可用的模型才会出现在选择器中。已有会话仍保留原先选择。',
      modelsSelected: '已勾选 {selected} / {total} 个目录模型', modelsEligible: '已勾选且可用：{count}', modelsSavedExplicit: '已保存：指定 {count} 个模型 ID',
      modelsSavedAutomatic: '已保存：自动模式', modelsDraftAutomatic: '草稿：自动模式', modelsDraftExplicit: '草稿：指定 {count} 个模型 ID',
      modelsAutomatic: '自动模式会纳入新增的可用模型；即使账户的模型权限变化，手动指定的列表也不会改变。',
      modelsEmpty: '目录没有返回模型，请刷新重试。', modelsLoading: '正在读取费率和账户模型权限…',
      modelsRefresh: '刷新费率和模型权限', modelsRefreshing: '正在刷新…',
      modelsRefreshHint: '刷新会读取公开费率，并同步当前账户可用的模型和 Thinking 选项。',
      modelsRefreshFailed: '未能刷新费率和模型权限。', modelsStale: '当前显示上次读取的公开费率。',
      modelsPublicUnavailable: '暂时无法读取公开费率。此处仅列出能单独确认的聊天模型。',
      modelsAvailable: '当前账户可用', modelsUnavailable: '当前账户不可用', modelsAvailabilityUnknown: '账户可用性未知',
      modelsLastKnown: '上次状态：{status}',
      modelsAccountStale: '未能刷新账户模型权限。当前显示此密钥上次查询到的可用性。',
      modelsAccountMissing: '请在上方设置 API 密钥，即可查看此账户可使用的模型。',
      modelsAccountUnauthorized: 'OpenKodo 拒绝了当前密钥。请在上方更新密钥后再查看模型权限。',
      modelsAccountUnavailable: '无法确认账户可使用哪些模型。公开费率不代表账户有权使用。',
      modelsSearchLabel: '搜索目录模型', modelsSearchPlaceholder: '按名称或模型代码筛选…',
      modelsNoMatch: '没有符合筛选条件的模型。', modelsUseAutomatic: '使用自动模式', modelsUseExplicit: '固定为当前目录列表',
      modelsSave: '保存可见性', modelsSaving: '正在保存…', modelsDiscard: '放弃修改', modelsUnsaved: '有未保存的修改',
      modelsSaved: '模型可见性已保存。', modelsSaveFailed: '可见性未保存，可重试。',
      modelsConflict: '开始编辑后，配置已在别处改动。请放弃此草稿，查看最新设置后再编辑。',
      modelsShowAll: '全部', modelsShowSelected: '已选', modelsLastRequired: '手动指定至少需要一个模型 ID；如需纳入全部模型，请使用自动模式。',
      modelsRetained: '有 {count} 个已选 ID 不在当前目录中，将保留在手动指定的列表里。',
      modelsNoneEligible: '当前账户无法使用这些已选模型。可勾选一个可用模型，或改用自动模式。',
      modelsShow: '将 {name} 纳入模型可见性偏好', modelsContext: '上下文', modelsOutput: '最大输出', modelsVision: '视觉',
    }

    // Responsive layout uses the actual settings panel width, not the window.
    const css = `
      .ok-page { --ok-error-text: color-mix(in srgb, var(--dsw-alias-state-error-primary) 65%, var(--dsw-alias-label-primary)); container: openkodo / inline-size; display: flex; flex-direction: column; gap: 12px; min-width: 0; width: 100%; max-width: 760px; box-sizing: border-box; padding: 0 0 28px; color: var(--dsw-alias-label-primary); }
      .ok-page :where(p, h2, h3, h4, ul) { margin: 0; }
      .ok-page :where(p, span, strong, time, code, button) { overflow-wrap: anywhere; }
      .ok-page code { font-family: monospace; }
      .ok-card { box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 16px; border: .5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill); }
      .ok-hero { flex-direction: row; align-items: center; padding: 18px; }
      .ok-brand { display: grid; place-items: center; flex: 0 0 44px; height: 44px; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-state-business-primary); }
      .ok-hero-body { min-width: 0; }
      .ok-hero h2 { font-size: 18px; line-height: 26px; font-weight: 600; }
      .ok-hero p { margin-top: 4px; font-size: 13px; line-height: 20px; }
      .ok-head, .ok-identity, .ok-inline, .ok-meta, .ok-model-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
      .ok-head, .ok-meta { justify-content: space-between; }
      .ok-identity svg { flex: none; color: var(--dsw-alias-label-secondary); }
      .ok-head h3 { font-size: 14px; line-height: 22px; font-weight: 550; }
      .ok-head h3:focus { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
      .ok-muted, .ok-empty, .ok-error { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .ok-error { color: var(--ok-error-text); }
      .ok-empty { padding: 20px 12px; text-align: center; border: 1px dashed var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-lg); }
      .ok-button, .ok-input { font: inherit; font-size: 13px; line-height: 20px; min-height: 36px; box-sizing: border-box; min-width: 0; max-width: 100%; color: var(--dsw-alias-label-primary); border: .5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); }
      .ok-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 5px 12px; background: transparent; cursor: pointer; }
      .ok-button svg { flex: none; }
      .ok-button:hover:not(:disabled):not([aria-disabled=true]) { background: var(--dsw-alias-interactive-bg-hover-solid); }
      .ok-primary { color: var(--dsw-alias-label-primary-foreground); background: var(--dsw-alias-button-primary-fill); border-color: transparent; }
      .ok-primary:hover:not(:disabled):not([aria-disabled=true]) { background: var(--dsw-alias-button-primary-hover); }
      .ok-danger { color: var(--ok-error-text); border-color: transparent; }
      .ok-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); }
      .ok-button:disabled, .ok-button[aria-disabled=true], .ok-input:disabled { opacity: .55; cursor: default; }
      .ok-button:focus-visible, .ok-input:focus-visible, .ok-check:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
      .ok-input { flex: 1 1 220px; width: auto; padding: 8px 11px; background: var(--dsw-alias-bg-module-platform); }
      .ok-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 1; }
      .ok-key-input { font-family: monospace; }
      .ok-badge { display: inline-block; max-width: 100%; box-sizing: border-box; padding: 2px 8px; font-size: 11px; line-height: 18px; border-radius: var(--dsw-radius-md); border: .5px solid var(--dsw-alias-border-l3); color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-module-platform); }
      .ok-badge-success { border-color: var(--dsw-alias-state-success-primary); }
      .ok-badge-warning { border-color: var(--dsw-alias-state-warn-label); }
      .ok-usage { background: linear-gradient(135deg, var(--dsw-alias-settings-card-fill) 20%, var(--dsw-alias-bg-module-platform) 140%); }
      .ok-balance { display: flex; align-items: baseline; flex-wrap: wrap; gap: 7px; font-variant-numeric: tabular-nums; }
      .ok-balance strong { font-size: 32px; line-height: 40px; font-weight: 600; letter-spacing: -.035em; }
      .ok-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .ok-stat, .ok-window, .ok-savebar { min-width: 0; padding: 10px 12px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-settings-card-fill); }
      .ok-stat strong { display: block; font-size: 14px; line-height: 20px; font-variant-numeric: tabular-nums; }
      .ok-window { display: flex; flex-direction: column; gap: 7px; }
      .ok-window h4 { font-size: 12px; line-height: 18px; font-weight: 550; }
      .ok-window-percent { font-size: 18px; line-height: 24px; font-variant-numeric: tabular-nums; }
      .ok-track { position: relative; width: 100%; height: 7px; overflow: hidden; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l2); border-radius: 999px; background: var(--dsw-alias-bg-module-platform); }
      .ok-track-monthly { height: 12px; }
      .ok-track-monthly::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(90deg, transparent 0, transparent calc(10% - 1px), var(--dsw-alias-settings-card-fill) calc(10% - 1px), var(--dsw-alias-settings-card-fill) 10%); }
      .ok-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--dsw-alias-state-business-primary), var(--dsw-alias-state-success-primary)); transition: width 300ms ease; }
      .ok-fill-warning { background: var(--dsw-alias-state-warn-label); }
      .ok-fill-error { background: var(--dsw-alias-state-error-primary); }
      .ok-savebar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; background: var(--dsw-alias-bg-module-platform); }
      .ok-tabs { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 2px; background: var(--dsw-alias-bg-module-platform); border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); }
      .ok-tab { border: none; min-height: 30px; font-size: 12px; }
      .ok-tab[aria-pressed=true] { font-weight: 600; background: var(--dsw-alias-settings-card-fill); }
      .ok-list { padding: 0; list-style: none; }
      .ok-entry { min-width: 0; padding-bottom: 9px; border-top: .5px solid var(--dsw-alias-border-l2); }
      .ok-model { display: grid; grid-template-columns: 18px 30px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-width: 0; padding: 10px 8px; border-radius: var(--dsw-radius-md); cursor: pointer; }
      .ok-model:hover { background: var(--dsw-alias-interactive-bg-hover); }
      .ok-model:has(.ok-check:disabled) { cursor: default; }
      .ok-check { width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-state-business-primary); }
      .ok-glyph { display: grid; place-items: center; height: 30px; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; text-transform: uppercase; }
      .ok-model-name { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; min-width: 0; font-size: 13px; line-height: 19px; font-weight: 550; }
      .ok-model-code { display: block; font-size: 11px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
      .ok-model-stats { display: flex; flex-wrap: wrap; gap: 5px 18px; min-width: 0; }
      .ok-model-stat { display: flex; flex-direction: column; align-items: flex-end; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; }
      .ok-model-stat strong { color: var(--dsw-alias-label-primary); font-size: 12px; }
      .ok-model-detail { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 8px; margin: 0 8px 6px 76px; font-variant-numeric: tabular-nums; }
      .ok-model-detail .ok-track { flex: 0 0 100%; }
      .ok-model-rate { color: var(--dsw-alias-label-primary); }
      @container openkodo (max-width: 560px) {
        .ok-grid { grid-template-columns: minmax(0, 1fr); }
        .ok-card { padding: 14px; }
        .ok-hero { align-items: flex-start; }
      }
      @container openkodo (max-width: 490px) {
        .ok-model { grid-template-columns: 18px 30px minmax(0, 1fr); gap: 7px; }
        .ok-model-stats { grid-column: 3; }
        .ok-model-stat { align-items: flex-start; }
        .ok-model-detail { margin-inline-start: 70px; }
        .ok-key-button { flex: 1 1 auto; }
      }
      @container openkodo (max-width: 300px) {
        .ok-model { grid-template-columns: 18px minmax(0, 1fr); }
        .ok-glyph { display: none; }
        .ok-model-stats { grid-column: 2; }
        .ok-model-detail { margin-inline-start: 33px; }
      }
      @media (prefers-reduced-motion: reduce) { .ok-fill { transition: none; } }
    `

    const validAmount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
    const validCount = value => Number.isSafeInteger(value) && value >= 0
    const positive = value => validAmount(value) && value > 0
    const numberText = new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 })
    const rateText = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 10 })
    const percentText = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
    // Display the reported subscription amount in $, without converting it to wallet funds.
    const allowanceText = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 6 })
    const percent = value => value > 0 && value < .1 ? `<${percentText.format(.001)}` : percentText.format(value / 100)
    const bound = value => Math.min(100, value)
    const timeFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' })

    function formatTokens(value) {
      if (!positive(value)) return '—'
      if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`
      if (value >= 1000) return `${Math.round(value / 1000)}K`
      return String(value)
    }

    function formatRate(value) {
      if (!validAmount(value)) return null
      return value > 0 && value < 1e-9 ? `$${value.toPrecision(3)}` : rateText.format(value)
    }

    function TimeLabel({ label, value, future = false }) {
      if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)) return null
      const timestamp = Date.parse(value)
      if (!Number.isFinite(timestamp) || (future && timestamp <= Date.now())) return null
      return h('span', { className: 'ok-muted' }, label, ' · ', h('time', { dateTime: value }, timeFormat.format(timestamp)))
    }

    function Icon({ name, size = 16 }) {
      const paths = {
        key: [h('circle', { key: 'a', cx: 8, cy: 12, r: 3 }), h('path', { key: 'b', d: 'M11 12h9m-4 0v3m3-3v2' })],
        gauge: [h('path', { key: 'a', d: 'M4.5 17a8 8 0 1 1 15 0M7 17h10' }), h('path', { key: 'b', d: 'm12 14 3-3.5' })],
        models: [h('rect', { key: 'a', x: 4, y: 4, width: 6, height: 6, rx: 1 }), h('rect', { key: 'b', x: 14, y: 4, width: 6, height: 6, rx: 1 }), h('rect', { key: 'c', x: 4, y: 14, width: 6, height: 6, rx: 1 }), h('rect', { key: 'd', x: 14, y: 14, width: 6, height: 6, rx: 1 })],
        refresh: [h('path', { key: 'a', d: 'M20 7v5h-5M4 17v-5h5' }), h('path', { key: 'b', d: 'M18.2 9A7 7 0 0 0 6 6.5L4 9m2 6a7 7 0 0 0 12 2.5l2-2.5' })],
      }
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, ...(paths[name] ?? []))
    }

    function OpenKodoIcon() {
      return h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 8.5, cy: 12, r: 3.2 }), h('path', { d: 'M11.7 12H21' }), h('path', { d: 'M17.4 12v3.1M19.9 12v2.2' }))
    }

    function Button({ kind = '', className = '', children, ...props }) {
      return h('button', { type: 'button', className: `ok-button ${kind ? `ok-${kind}` : ''} ${className}`, ...props }, children)
    }

    function Progress({ value, label, monthly = false }) {
      const bounded = bound(value)
      const tone = !monthly || value > 25 ? '' : value <= 10 ? ' ok-fill-error' : ' ok-fill-warning'
      return h('div', { className: `ok-track${monthly ? ' ok-track-monthly' : ''}`, role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': bounded },
        h('div', { className: `ok-fill${tone}`, style: { width: `${bounded > 0 ? Math.max(.75, bounded) : 0}%` }, 'aria-hidden': true }))
    }

    function useFormSnapshot(form) {
      const subscribe = React.useCallback(listener => form.subscribe(listener), [form])
      const snapshot = React.useCallback(() => form.getSnapshot(), [form])
      return React.useSyncExternalStore(subscribe, snapshot)
    }

    const validUsage = value => validAmount(value?.remainingUsd) && validAmount(value?.includedUsd)
    const accountStatusCopy = new Map([
      ['ready', null], ['stale', 'modelsAccountStale'], ['missing-key', 'modelsAccountMissing'],
      ['unauthorized', 'modelsAccountUnauthorized'], ['unavailable', 'modelsAccountUnavailable'],
    ])
    const validCatalogue = value => Array.isArray(value?.models) && typeof value.stale === 'boolean'
      && (value.publicUnavailable === undefined || value.publicUnavailable === true) && accountStatusCopy.has(value.accountStatus)
    const configuredRef = snapshot => typeof snapshot.value?.apiKeyEnv === 'string' ? snapshot.value.apiKeyEnv.trim() || FALLBACK_REF : FALLBACK_REF

    /** Results and in-flight work are fenced by scope and the latest controller. */
    function useRpcSnapshot(ctx, method, scope, validate, canLoad) {
      const [state, setState] = React.useState({ scope, busy: true })
      const active = React.useRef(null)
      const committedScope = React.useRef(null)
      const load = React.useCallback(async function load(force = false, invalidate = false, followUpdate = false) {
        const inScope = () => committedScope.current === scope && (!canLoad || canLoad())
        if (!inScope()) return
        if (active.current?.scope === scope && !invalidate && !force) {
          if (followUpdate) active.current.followUp = true
          return
        }
        active.current?.controller.abort()
        const controller = new AbortController()
        const request = { scope, controller, followUp: false }
        active.current = request
        setState(previous => ({ scope, busy: true, value: !invalidate && previous.scope === scope ? previous.value : undefined, error: !invalidate && previous.scope === scope ? previous.error : undefined }))
        let value
        let error
        try {
          const result = await ctx.get('connection').rpc.call('/api', method, { force }, controller.signal)
          if (result?.ok && validate(result.value)) value = result.value
          else error = result?.ok ? 'INVALID_RESPONSE' : result?.error?.code ?? 'UNAVAILABLE'
        } catch {
          error = 'UNAVAILABLE'
        }
        if (active.current !== request) return
        active.current = null
        if (controller.signal.aborted || !inScope()) return
        setState(previous => ({
          scope, busy: false, error,
          value: error === undefined ? value : previous.scope === scope && error !== 'MISSING_CREDENTIAL' && error !== 'USAGE_AUTH_FAILED'
            ? previous.value : undefined,
        }))
        // A model-update event may have arrived after the Host built this result.
        // Let the requested refresh finish, then re-read the current cached snapshot.
        if (request.followUp) void load()
      }, [ctx, method, scope, validate, canLoad])
      const clear = React.useCallback(() => {
        if (committedScope.current !== scope) return
        active.current?.controller.abort()
        active.current = null
        setState({ scope, busy: true })
      }, [scope])
      React.useLayoutEffect(() => {
        committedScope.current = scope
        return () => {
          committedScope.current = null
          active.current?.controller.abort()
          active.current = null
        }
      }, [scope])
      React.useEffect(() => { void load() }, [load])
      return [state.scope === scope ? state : { scope, busy: true }, load, clear]
    }

    function OpenKodoSection({ t, ctx, form }) {
      const snapshot = useFormSnapshot(form)
      if (snapshot.status !== 'ready') return h('div', { className: 'ok-page' }, h('style', null, css),
        h('p', { className: snapshot.status === 'unavailable' ? 'ok-error' : 'ok-muted', role: 'status' },
          t(snapshot.status === 'unavailable' ? 'unavailable' : 'loading')))
      return h(ReadySection, { t, ctx, form, snapshot })
    }

    function ReadySection({ t, ctx, form, snapshot }) {
      const ref = configuredRef(snapshot)
      const pendingKeys = React.useRef(new Map())
      const [accountGenerations, setAccountGenerations] = React.useState(() => new Map())
      const generation = accountGenerations.get(ref)
      const accountScope = React.useMemo(() => ({ ref, generation }), [ref, generation])
      const canLoadAccount = React.useCallback(() => {
        const latest = form.getSnapshot()
        return latest.status === 'ready' && configuredRef(latest) === ref && !pendingKeys.current.has(ref)
      }, [form, ref])
      const [usage, loadUsage, clearUsage] = useRpcSnapshot(ctx, 'openkodo/usage', accountScope, validUsage, canLoadAccount)
      const [catalogue, loadCatalogue, clearCatalogue] = useRpcSnapshot(ctx, 'openkodo/catalogue', accountScope, validCatalogue, canLoadAccount)
      const onCredentialWrite = React.useCallback((target, pending) => {
        // Hide old account data as soon as a local write starts, not after the RPC or remote event.
        const outstanding = (pendingKeys.current.get(target) ?? 0) + (pending ? 1 : -1)
        if (outstanding > 0) pendingKeys.current.set(target, outstanding)
        else pendingKeys.current.delete(target)
        if (target === ref) {
          clearCatalogue()
          clearUsage()
        }
        setAccountGenerations(previous => new Map(previous).set(target, (previous.get(target) ?? 0) + 1))
      }, [ref, clearCatalogue, clearUsage])
      React.useLayoutEffect(() => {
        const offCredential = ctx.remote.$on(CREDENTIAL_EVENT, updatedRef => {
          if (updatedRef === ref) {
            void loadCatalogue(false, true)
            void loadUsage(true, true)
          }
        })
        const offModels = ctx.remote.$on('llm/models-updated', provider => { if (provider === NS) void loadCatalogue(false, false, true) })
        const visibility = () => { if (document.visibilityState === 'visible') void loadUsage() }
        document.addEventListener('visibilitychange', visibility)
        return () => { offCredential?.(); offModels?.(); document.removeEventListener('visibilitychange', visibility) }
      }, [ctx, ref, loadUsage, loadCatalogue])

      return h('div', { className: 'ok-page' },
        h('style', null, css),
        h('header', { className: 'ok-card ok-hero' },
          h('div', { className: 'ok-brand' }, h(OpenKodoIcon)),
          h('div', { className: 'ok-hero-body' }, h('h2', null, t('title')), h('p', { className: 'ok-muted' }, t('intro')))),
        h(KeyCard, { key: ref, t, ctx, credentialRef: ref, disabled: snapshot.writable === false, onCredentialWrite }),
        h(UsageCard, { t, usage, refresh: () => { void loadUsage(true) } }),
        h(ModelsCard, { t, form, snapshot, usage, catalogue, loadCatalogue }))
    }

    /** Credential mutations only target the configured, active reference. */
    function KeyCard({ t, ctx, credentialRef, disabled, onCredentialWrite }) {
      const [info, setInfo] = React.useState(undefined)
      const [readFailed, setReadFailed] = React.useState(false)
      const [draft, setDraft] = React.useState('')
      const [action, setAction] = React.useState(null)
      const [confirming, setConfirming] = React.useState(false)
      const [feedback, setFeedback] = React.useState(null)
      const active = React.useRef(false)
      const writing = React.useRef(false)
      const readSerial = React.useRef(0)
      const input = React.useRef(null)
      const keyHeading = React.useRef(null)
      const restoreFocus = React.useRef(false)
      const read = React.useCallback(async () => {
        const serial = ++readSerial.current
        setReadFailed(false)
        setInfo(undefined)
        try {
          const result = await ctx.remote.credentials.describe([credentialRef])
          if (!result?.ok) throw new Error('Credential status unavailable')
          if (active.current && serial === readSerial.current) setInfo(result.value?.[credentialRef] ?? null)
        } catch {
          if (active.current && serial === readSerial.current) setReadFailed(true)
        }
      }, [ctx, credentialRef])
      React.useEffect(() => {
        active.current = true
        const off = ctx.remote.$on(CREDENTIAL_EVENT, updatedRef => {
          if (updatedRef !== credentialRef) return
          setConfirming(false)
          if (!writing.current) setFeedback(null)
          void read()
        })
        void read()
        return () => { active.current = false; readSerial.current += 1; off?.() }
      }, [ctx, credentialRef, read])
      const configured = info?.configured === true
      const managed = configured && info.source === 'file'
      const fromEnv = configured && info.source === 'env'
      const locked = disabled || info?.writable === false
      const busy = action !== null
      React.useLayoutEffect(() => {
        if (busy || !restoreFocus.current) return
        restoreFocus.current = false
        if (document.activeElement === document.body) (locked ? keyHeading : input).current?.focus()
      }, [busy, locked])
      const badge = readFailed ? 'keyStatusError' : info === undefined ? 'keyStatusLoading' : managed ? 'keyStatusSet'
        : fromEnv ? 'keyStatusEnv' : configured ? 'keyStatusConfigured' : 'keyStatusMissing'

      const submit = async kind => {
        const currentRef = ctx.configForms.get(NS).getSnapshot()
        const value = draft.trim()
        if (!active.current || writing.current || locked || currentRef.status !== 'ready' || configuredRef(currentRef) !== credentialRef
          || currentRef.writable === false || (kind === 'save' ? !value : !managed || !confirming)) return
        writing.current = true
        restoreFocus.current = true
        setAction(kind)
        setFeedback(null)
        const successKey = kind === 'save' ? 'keySavedToast' : 'keyClearedToast'
        const errorKey = kind === 'save' ? 'keyFailed' : 'keyRemoveFailed'
        onCredentialWrite(credentialRef, true)
        try {
          let result
          try {
            result = kind === 'save'
              ? await ctx.remote.credentials.set(credentialRef, value)
              : await ctx.remote.credentials.unset(credentialRef)
          } finally {
            onCredentialWrite(credentialRef, false)
          }
          if (!result?.ok) throw new Error('Credential update failed')
          if (!active.current) return
          if (kind === 'save') setDraft('')
          setConfirming(false)
          setFeedback({ key: successKey })
          await read()
        } catch {
          if (active.current) setFeedback({ key: errorKey, error: true })
        } finally {
          writing.current = false
          if (active.current) setAction(null)
        }
      }

      return h('section', { className: 'ok-card', 'aria-busy': busy },
        h('div', { className: 'ok-head' },
          h('div', { className: 'ok-identity' }, h(Icon, { name: 'key' }), h('h3', { ref: keyHeading, tabIndex: -1 }, t('keyTitle'))),
          h('span', { className: `ok-badge${configured ? ' ok-badge-success' : readFailed ? ' ok-badge-warning' : ''}`, role: 'status' },
            t(badge), managed && info.masked ? ` · ${info.masked}` : '')),
        h('form', { className: 'ok-inline', onSubmit: event => { event.preventDefault(); void submit('save') } },
          h('input', { type: 'password', className: 'ok-input ok-key-input', ref: input, value: draft, disabled: locked || busy,
            placeholder: t('keyPlaceholder'), autoComplete: 'off', 'aria-label': t('keyTitle'), onChange: event => setDraft(event.target.value) }),
          h(Button, { type: 'submit', kind: 'primary', className: 'ok-key-button', disabled: locked || busy || !draft.trim() }, t(action === 'save' ? 'keySaving' : 'keySave')),
          managed || action === 'remove' ? h(Button, { kind: 'danger', className: 'ok-key-button', disabled: locked || busy,
            onClick: () => { if (confirming) void submit('remove'); else setConfirming(true) } }, t(action === 'remove' ? 'keyRemoving' : confirming ? 'keyClearConfirm' : 'keyClear')) : null,
          confirming ? h(Button, { disabled: busy, onClick: event => {
            setConfirming(false)
            if (locked) keyHeading.current?.focus()
            else event.currentTarget.previousElementSibling?.focus()
          } }, t('cancel')) : null,
          readFailed ? h(Button, { disabled: busy, onClick: () => { keyHeading.current?.focus(); void read() } }, t('retry')) : null),
        feedback ? h('p', { className: feedback.error ? 'ok-error' : 'ok-muted', role: feedback.error ? 'alert' : 'status' }, t(feedback.key)) : null,
        h('p', { className: 'ok-muted' }, t('keyHint')),
        fromEnv || confirming ? h('p', { className: 'ok-muted' }, t(confirming ? 'keyRemoveHint' : 'keyEnvHint')) : null,
        h('p', { className: 'ok-muted' }, t('keyRefHint'), ': ', h('code', null, credentialRef)))
    }

    function requestText(t, used, limit, missingLimitKey = 'windowRequestsUsed') {
      const hasUsed = validCount(used)
      const hasLimit = validCount(limit) && limit > 0
      if (hasUsed && hasLimit) return t('windowRequests', { used: numberText.format(used), limit: numberText.format(limit) })
      if (hasUsed) return t(missingLimitKey, { used: numberText.format(used) })
      return hasLimit ? t('windowRequestsLimit', { limit: numberText.format(limit) }) : null
    }

    function WindowCard({ id, window, requests, t }) {
      const label = t(id === '5h' ? 'window5h' : 'window7d')
      const used = validAmount(window?.used) ? allowanceText.format(window.used) : null
      const remaining = validAmount(window?.remaining) && positive(window?.limit) ? allowanceText.format(window.remaining) : null
      const limit = positive(window?.limit) ? allowanceText.format(window.limit) : null
      const hasPercent = limit !== null && used !== null && validAmount(window?.usedPercent)
      const value = hasPercent ? bound(window.usedPercent) : null
      const counts = id === '5h' ? requestText(t, requests?.used5h, requests?.limit5h) : requestText(t, requests?.used7d, null)
      if (used === null && limit === null && counts === null) return null
      return h('article', { className: 'ok-window' },
        h('h4', null, label),
        hasPercent ? h('strong', { className: 'ok-window-percent' }, t('windowUsed', { percent: percent(value) })) : null,
        hasPercent ? h(Progress, { value, label: t('windowProgress', { label, percent: percent(value) }) }) : null,
        used !== null ? h('p', { className: 'ok-muted' }, t('windowUsedAmount', { amount: used })) : null,
        remaining !== null ? h('p', { className: 'ok-muted' }, t('windowLeft', { amount: remaining })) : null,
        limit !== null ? h('p', { className: 'ok-muted' }, t('windowLimitAmount', { amount: limit })) : null,
        counts !== null ? h('p', { className: 'ok-muted' }, counts) : null,
        limit !== null ? h(TimeLabel, { label: t('windowExpiry'), value: window?.resetsAt, future: true }) : null)
    }

    function UsageCard({ t, usage, refresh }) {
      const { value: account, error, busy } = usage
      const monthly = account?.includedUsd > 0
      const hasRatio = monthly && account.remainingUsd <= account.includedUsd && validAmount(account.remainingPercent)
      const value = hasRatio ? bound(account.remainingPercent) : null
      const showBalance = account && (monthly || account.remainingUsd > 0)
      const rolling = ['5h', '7d'].map(id => ({ id, window: Array.isArray(account?.windows) ? account.windows.find(item => item?.id === id) : undefined }))
      const missing = error === 'MISSING_CREDENTIAL'
      const errorKey = error === 'USAGE_AUTH_FAILED' ? 'usageAuthFailed' : 'usageFailed'
      const requests = account?.requests
      const hasWindowData = rolling.some(({ window }) => validAmount(window?.used) || positive(window?.limit))
        || validCount(requests?.used5h) || (validCount(requests?.limit5h) && requests.limit5h > 0) || validCount(requests?.used7d)
      return h('section', { className: 'ok-card ok-usage', 'aria-busy': busy },
        h('div', { className: 'ok-head' },
          h('div', { className: 'ok-identity' }, h(Icon, { name: 'gauge' }), h('h3', null, t('usageTitle')),
            account?.plan ? h('span', { className: 'ok-badge ok-badge-success' }, account.plan) : null),
          h(Button, { 'aria-disabled': busy, onClick: () => { if (!busy) refresh() } }, h(Icon, { name: 'refresh', size: 14 }), t(busy ? 'usageRefreshing' : 'usageRefresh'))),
        h('p', { className: 'ok-muted' }, t('usageSubtitle')),
        !account && busy ? h('p', { className: 'ok-empty', role: 'status' }, t('usageLoading')) : null,
        !busy && missing ? h('p', { className: 'ok-empty', role: 'status' }, t('usageNotConfigured')) : null,
        !busy && error && !missing ? h('p', { className: 'ok-error', role: 'alert' }, t(errorKey), account ? ` ${t('usageStale')}` : '') : null,
        account ? h(React.Fragment, null,
          !monthly ? h('p', { className: 'ok-muted' }, t('usageNoMonthlyLimit')) : null,
          showBalance ? h('div', { className: 'ok-head' },
            h('div', null, h('p', { className: 'ok-muted' }, t(monthly && account.remainingUsd <= account.includedUsd ? 'usageRemaining' : 'usageAvailable')),
              h('div', { className: 'ok-balance' }, h('strong', null, allowanceText.format(account.remainingUsd)))),
            hasRatio ? h('span', { className: 'ok-badge' }, percent(value)) : null) : null,
          hasRatio ? h(Progress, { value, monthly: true, label: t('usageProgress', { percent: percent(value) }) }) : null,
          monthly ? h('div', { className: 'ok-grid' },
            validAmount(account.usedUsd) && account.remainingUsd <= account.includedUsd ? h('div', { className: 'ok-stat' }, h('span', { className: 'ok-muted' }, t('usageUsed')), h('strong', null, allowanceText.format(account.usedUsd))) : null,
            h('div', { className: 'ok-stat' }, h('span', { className: 'ok-muted' }, t('usageIncluded')), h('strong', null, allowanceText.format(account.includedUsd)))) : null,
          h('div', { className: 'ok-meta' },
            h(TimeLabel, { label: t('usageUpdated'), value: account.fetchedAt }),
            monthly ? h(TimeLabel, { label: t('usagePoolReset'), value: account.periodEnd, future: true }) : null),
          hasWindowData ? h('div', { className: 'ok-grid' }, rolling.map(({ id, window }) => h(WindowCard, { key: id, id, window, requests, t }))) : null) : null,
        h('p', { className: 'ok-muted' }, t('usagePrivacy')))
    }

    function ModelWindow({ model, window, available, t }) {
      const summary = requestText(t, window?.used, window?.limit, 'modelWindowNoLimit')
      if (summary === null) return h('div', { className: 'ok-model-detail ok-muted' }, t(available ? 'modelWindowNotReported' : 'modelWindowUnavailable'))
      const hasMeter = validCount(window.used) && validCount(window.limit) && window.limit > 0
      const value = hasMeter ? bound(window.used / window.limit * 100) : null
      return h('div', { className: 'ok-model-detail ok-muted' },
        h('span', null, t('modelWindow5h')), h('span', null, summary),
        hasMeter ? h('span', null, t('windowUsed', { percent: percent(value) })) : null,
        hasMeter ? h(Progress, { value, label: t('modelWindowProgress', { name: model.name || model.id, percent: percent(value) }) }) : null)
    }

    const rateFields = { input: 'modelInputRate', output: 'modelOutputRate', cacheRead: 'modelCacheReadRate', cacheWrite: 'modelCacheWriteRate' }
    function ModelPricing({ model, t }) {
      const rates = Object.entries(rateFields).flatMap(([field, key]) => {
        const price = formatRate(model.cost?.[field])
        return price === null ? [] : [h('span', { key: field, className: 'ok-model-rate' }, t(key, { price }))]
      })
      return h('div', { className: 'ok-model-detail ok-muted' },
        h('span', { title: t('modelPricingHint') }, t('modelPricing')), rates.length ? rates : h('span', null, t('modelPricingUnavailable')),
        validAmount(model.creditMultiplier) ? h('span', null, t('modelCreditMultiplier', { multiplier: numberText.format(model.creditMultiplier) })) : null)
    }

    const modelIds = value => Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string' && id.length > 0))] : []
    const sameSelection = (left, right) => left.length === right.length && left.every(id => right.includes(id))
    const revisionReady = snapshot => snapshot.status === 'ready' && snapshot.writable !== false && Number.isSafeInteger(snapshot.revision)

    function ModelsCard({ t, form, snapshot, usage, catalogue, loadCatalogue }) {
      const availabilityPrefix = React.useId()
      const [query, setQuery] = React.useState('')
      const [draft, setDraft] = React.useState(null)
      const [view, setView] = React.useState('all')
      const [saving, setSaving] = React.useState(false)
      const [feedback, setFeedback] = React.useState(null)
      const writing = React.useRef(false)
      const mounted = React.useRef(false)
      const heading = React.useRef(null)
      const selectedFilter = React.useRef(null)
      const saveButton = React.useRef(null)
      React.useEffect(() => {
        mounted.current = true
        return () => { mounted.current = false }
      }, [])

      const list = catalogue.value?.models ?? []
      const accountStatus = catalogue.error ? 'unavailable' : catalogue.value?.accountStatus
      const accountNotice = catalogue.error ? null : accountStatusCopy.get(accountStatus)
      const known = new Set(list.map(model => model.id))
      const saved = modelIds(snapshot.value?.models)
      const selection = draft?.ids ?? saved
      const auto = selection.length === 0
      const selected = auto ? known : new Set(selection)
      const selectedRows = list.filter(model => selected.has(model.id))
      const selectedKnown = selectedRows.length
      const selectedEligible = accountStatus === 'ready' ? selectedRows.filter(model => model.availability === 'available').length : null
      const publicUnavailable = catalogue.value?.publicUnavailable === true
      const absent = catalogue.value && !catalogue.error && !catalogue.value.stale && !publicUnavailable
        ? selection.filter(id => !known.has(id)) : []
      const conflict = draft !== null && draft.revision !== snapshot.revision
      const disabled = !revisionReady(snapshot) || saving || conflict
      const needle = query.trim().toLocaleLowerCase()
      const filtered = list.filter(model => (view !== 'selected' || selected.has(model.id))
        && (!needle || `${model.name ?? ''} ${model.id}`.toLocaleLowerCase().includes(needle)))
      const byModel = new Map(Array.isArray(usage.value?.modelWindows) ? usage.value.modelWindows.map(window => [window.model, window]) : [])
      const editingBase = auto ? [...known] : selection
      const saveStatus = conflict ? 'modelsConflict' : feedback

      const editDraft = next => {
        const latest = form.getSnapshot()
        const revision = draft?.revision ?? snapshot.revision
        if (disabled || writing.current || !revisionReady(latest) || latest.revision !== revision) return false
        const baseline = draft?.baseline ?? saved
        setFeedback(null)
        setDraft(sameSelection(next, baseline) ? null : { ids: next, revision, baseline })
        return true
      }
      const toggle = id => {
        const checked = selected.has(id)
        if (checked && editingBase.length <= 1) return
        const next = checked ? editingBase.filter(item => item !== id) : [...editingBase, id]
        if (editDraft(next) && checked && view === 'selected') selectedFilter.current?.focus()
      }
      const discard = () => {
        if (writing.current) return
        heading.current?.focus()
        setFeedback(null)
        setDraft(null)
      }
      const save = async () => {
        if (!draft || disabled || writing.current) return
        const latest = form.getSnapshot()
        if (!revisionReady(latest) || latest.revision !== draft.revision) {
          setFeedback(latest.revision !== draft.revision ? 'modelsConflict' : 'modelsSaveFailed')
          return
        }
        writing.current = true
        setSaving(true)
        setFeedback(null)
        try {
          const accepted = await form.mutate([{ op: 'set', path: ['models'], value: draft.ids }], draft.revision)
          if (!mounted.current) return
          if (accepted) {
            if (document.activeElement === saveButton.current || document.activeElement === document.body) heading.current?.focus()
            setDraft(null)
            setFeedback('modelsSaved')
          } else {
            setFeedback(form.getSnapshot().revision === draft.revision ? 'modelsSaveFailed' : 'modelsConflict')
          }
        } catch {
          if (mounted.current) setFeedback('modelsSaveFailed')
        } finally {
          writing.current = false
          if (mounted.current) setSaving(false)
        }
      }

      const showStale = catalogue.value && (catalogue.value.stale || catalogue.error)
      return h('section', { className: 'ok-card', 'aria-busy': catalogue.busy || saving },
        h('div', { className: 'ok-head' },
          h('div', { className: 'ok-identity' }, h(Icon, { name: 'models' }), h('h3', { ref: heading, tabIndex: -1 }, t('modelsTitle'))),
          h(Button, { 'aria-disabled': catalogue.busy, onClick: () => { if (!catalogue.busy) void loadCatalogue(true) } }, h(Icon, { name: 'refresh', size: 14 }), t(catalogue.busy ? 'modelsRefreshing' : 'modelsRefresh'))),
        h('p', { className: 'ok-muted' }, t('modelsSubtitle')),
        h('p', { className: 'ok-muted' }, t('modelsRefreshHint')),
        h('div', { className: 'ok-inline' },
          h('span', { className: 'ok-badge' }, saved.length ? t('modelsSavedExplicit', { count: saved.length }) : t('modelsSavedAutomatic')),
          catalogue.value ? h('span', { className: 'ok-badge' }, t('modelsSelected', { selected: selectedKnown, total: list.length })) : null,
          selectedEligible !== null ? h('span', { className: 'ok-badge' }, t('modelsEligible', { count: selectedEligible })) : null),
        h('p', { className: 'ok-muted' }, t('modelsAutomatic')),
        h('div', { className: 'ok-inline' },
          h(Button, { disabled: disabled || auto, onClick: () => { if (editDraft([])) heading.current?.focus() } }, t('modelsUseAutomatic')),
          auto && known.size > 0 ? h(Button, { disabled: disabled, onClick: () => { if (editDraft([...known])) heading.current?.focus() } }, t('modelsUseExplicit')) : null),
        draft ? h('div', { className: 'ok-savebar' },
          h('p', { className: 'ok-muted', role: 'status' }, t('modelsUnsaved'), ' · ', auto ? t('modelsDraftAutomatic') : t('modelsDraftExplicit', { count: selection.length })),
          h('div', { className: 'ok-inline' },
            h(Button, { disabled: saving, onClick: discard }, t('modelsDiscard')),
            h(Button, { kind: 'primary', 'aria-disabled': disabled, onClick: event => { saveButton.current = event.currentTarget; void save() } }, t(saving ? 'modelsSaving' : 'modelsSave')))) : null,
        saveStatus ? h('p', { className: saveStatus === 'modelsSaved' ? 'ok-muted' : 'ok-error', role: saveStatus === 'modelsSaved' ? 'status' : 'alert' }, t(saveStatus)) : null,
        catalogue.error && !catalogue.busy ? h('p', { className: 'ok-error', role: 'alert' }, t('modelsRefreshFailed')) : null,
        publicUnavailable ? h('p', { className: 'ok-muted', role: 'status' }, t('modelsPublicUnavailable'))
          : showStale ? h('p', { className: 'ok-muted', role: 'status' }, t('modelsStale')) : null,
        accountNotice ? h('p', { className: 'ok-muted', role: 'status' }, t(accountNotice)) : null,
        selectedEligible === 0 && !auto && list.some(model => model.availability === 'available') ? h('p', { className: 'ok-muted', role: 'status' }, t('modelsNoneEligible')) : null,
        absent.length > 0 ? h('details', { className: 'ok-muted' },
          h('summary', null, t('modelsRetained', { count: absent.length })),
          h('ul', null, absent.map(id => h('li', { key: id }, h('code', null, id))))) : null,
        editingBase.length === 1 && selectedKnown === 1 ? h('p', { className: 'ok-muted' }, t('modelsLastRequired')) : null,
        list.length > 0 ? h('div', { className: 'ok-model-tools' },
          h('input', { type: 'search', className: 'ok-input', value: query, placeholder: t('modelsSearchPlaceholder'), 'aria-label': t('modelsSearchLabel'), onChange: event => setQuery(event.target.value) }),
          h('div', { className: 'ok-tabs', role: 'group', 'aria-label': t('modelsTitle') },
            ['all', 'selected'].map(option => h('button', { key: option, type: 'button', className: 'ok-button ok-tab', ref: option === 'selected' ? selectedFilter : null, 'aria-pressed': view === option, onClick: () => setView(option) }, t(option === 'all' ? 'modelsShowAll' : 'modelsShowSelected'))))) : null,
        usage.error && byModel.size > 0 && filtered.some(model => selected.has(model.id) && byModel.has(model.id))
          ? h('p', { className: 'ok-muted' }, t('modelWindowsStale')) : null,
        !catalogue.value ? catalogue.busy ? h('p', { className: 'ok-empty', role: 'status' }, t('modelsLoading')) : null
          : list.length === 0 ? (publicUnavailable ? null : h('p', { className: 'ok-empty' }, t('modelsEmpty')))
          : filtered.length === 0 ? h('p', { className: 'ok-empty' }, t('modelsNoMatch'))
          : h('ul', { className: 'ok-list', 'aria-label': t('modelsTitle') }, filtered.map((model, index) => {
            const checked = selected.has(model.id)
            const last = checked && editingBase.length === 1
            const name = model.name || model.id
            const stats = [['modelsContext', model.contextWindow], ['modelsOutput', model.maxTokens]]
            const availability = accountStatus === 'ready' || accountStatus === 'stale' ? model.availability : 'unknown'
            const access = t(availability === 'available' ? 'modelsAvailable' : availability === 'unavailable' ? 'modelsUnavailable' : 'modelsAvailabilityUnknown')
            const accessLabel = accountStatus === 'stale' && (availability === 'available' || availability === 'unavailable')
              ? t('modelsLastKnown', { status: access }) : access
            const accessTone = availability === 'unavailable' ? ' ok-badge-warning' : availability === 'available' && accountStatus === 'ready' ? ' ok-badge-success' : ''
            const availabilityId = `${availabilityPrefix}-${index}`
            return h('li', { key: model.id, className: 'ok-entry' },
              h('label', { className: 'ok-model', title: last ? t('modelsLastRequired') : undefined },
                h('input', { type: 'checkbox', className: 'ok-check', checked, disabled: disabled || last, 'aria-label': t('modelsShow', { name }), 'aria-describedby': availabilityId, onChange: () => toggle(model.id) }),
                h('span', { className: 'ok-glyph', 'aria-hidden': true }, Array.from(name.trim())[0] || '?'),
                h('span', null, h('span', { className: 'ok-model-name' }, h('span', null, name),
                  h('span', { id: availabilityId, className: `ok-badge${accessTone}` }, accessLabel),
                  model.inputModalities?.includes('image') ? h('span', { className: 'ok-badge' }, t('modelsVision')) : null),
                  h('code', { className: 'ok-model-code' }, model.id)),
                h('span', { className: 'ok-model-stats' }, stats.map(([label, amount]) => h('span', { key: label, className: 'ok-model-stat' }, h('strong', null, formatTokens(amount)), t(label))))),
              h(ModelPricing, { model, t }),
              checked ? h(ModelWindow, { model, window: byModel.get(model.id), available: Boolean(usage.value), t }) : null)
          })))
    }

    function apply(ctx) {
      const t = ctx.locale.bind(LOCALE_NS)
      ctx.effect(() => ctx.locale.register(LOCALE_NS, { en, zh }), 'openkodo: settings copy')
      const face = { t, ctx, form: ctx.configForms.get(NS) }
      ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: NS, order: 15, label: () => t('nav'), inject: () => face }, OpenKodoSection))
      ctx.slots.inject('settings.section.icon', () => ctx.slots.register({ name: 'settings.section.icon', id: NS }, OpenKodoIcon))
    }

    return { inject: ['slots', 'locale', 'connection', 'remote', 'remote.credentials', 'configForms'], apply }
  },
})
