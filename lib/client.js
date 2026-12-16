/** OpenKodo's DSH settings page. Secrets are written only via Host credentials. */
window.__ModuleLoader__.load({
  id: 'dsh-openkodo-provider',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'openkodo'
    const LOCALE_NS = 'settings.openkodo'
    const FALLBACK_REF = 'OPENKODO_API_KEY'
    const CREDENTIAL_EVENT = 'credentials/reference-updated'
    const DASHBOARD_URL = 'https://openkodo.dev/dashboard/usage'

    const en = {
      nav: 'OpenKodo', title: 'OpenKodo',
      intro: 'Track subscription usage and choose which OpenKodo models appear in Harness.',
      dashboardLink: 'OpenKodo dashboard', dashboardNewTab: 'OpenKodo dashboard (opens in a new tab)', manageKey: 'Manage API key',
      readOnlyNotice: 'Settings are read-only because the profile configuration is not writable.', 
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

      usageTitle: 'Subscription usage',
      usageNoMonthlyLimit: 'No monthly limit reported', usageNoUsage: 'No usage amount reported',
      usageRefresh: 'Refresh usage', usageRefreshing: 'Refreshing…',
      usageLoading: 'Reading your subscription usage…',
      usageNotConfigured: 'Save an API key to see your usage and limits.',
      usageAuthFailed: 'OpenKodo rejected this key. Save a valid key and try again.',
      usageFailed: 'Usage could not be refreshed.', usageStale: 'Showing the last successful reading.',
      usagePoolReset: 'Resets', window5h: '5-hour shared pool', window7d: '7-day rolling', windowMonthly: 'Monthly shared pool',
      rollingRelease: 'Next release',
      windowUsed: '{percent} used', windowUsedAmount: '{amount} used',
      windowAmounts: '{used} / {limit} used', windowLimitAmount: 'Limit: {amount}',

      modelsTitle: 'Model visibility',
      modelsSubtitle: 'Choose which models appear in the picker. Existing conversations are not affected.',
      modelsSelected: 'Selected from catalogue: {count}', modelsEligible: 'Available and selected: {count}',
      modelsAutoInclude: 'Automatically include new models',
      modelsAutoHint: 'Unchecking a model switches to a fixed list when saved.',
      modelsFixedDraft: 'Unsaved: new models will no longer be included automatically.',
      modelsEmpty: 'The catalogue returned no models. Refresh to try again.', modelsLoading: 'Checking the model catalogue and account access…',
      modelsRefresh: 'Refresh models', modelsRefreshing: 'Refreshing…',
      modelsRefreshHint: 'Refresh the catalogue, account access, and Thinking options.',
      modelsRefreshFailed: 'Could not refresh the model list.', modelsStale: 'Showing the last loaded catalogue.',
      modelsPublicUnavailable: 'Could not load the public catalogue. Only verified chat models are shown.',
      modelsUnavailable: 'Unavailable to this account', modelsAvailabilityUnknown: 'Access not verified',
      modelsLastKnown: 'Last known: {status}',
      modelsAccountStale: 'Could not refresh account model access. Showing the last known availability for this key.',
      modelsAccountMissing: 'Set an API key to see which models this account can use.',
      modelsAccountUnauthorized: 'OpenKodo rejected the current key. Update it to check model access.',
      modelsAccountUnavailable: 'Could not check which models this account can use.',
      modelsSearchLabel: 'Search catalogue models', modelsSearchPlaceholder: 'Filter by name or model code…',
      modelsNoMatch: 'No models match this search.',
      modelsSave: 'Save', modelsSaving: 'Saving…', modelsDiscard: 'Discard changes',
      modelsUnsaved: 'Unsaved changes', modelsSaved: 'Visibility saved.', modelsSaveFailed: 'Visibility was not saved. Try again.',
      modelsConflict: 'Settings changed after you started editing. Discard this draft to review the latest selection before editing again.',
      modelsLastRequired: 'Keep at least one model selected.',
      modelsRetained: '{count} selected IDs are absent from the current catalogue and will be kept in the explicit selection.',
      modelsNoneEligible: 'None of these saved preferences are available to this account. Choose an available model or switch to Automatic.',
      modelsShow: 'Include {name} in the model picker',
    }

    const zh = {
      nav: 'OpenKodo', title: 'OpenKodo',
      intro: '查看订阅用量，并选择在 Harness 中显示的 OpenKodo 模型。',
      dashboardLink: '官网用量', dashboardNewTab: '官网用量（在新标签页打开）', manageKey: '管理 API 密钥',
      readOnlyNotice: '当前配置文件不可写，设置处于只读状态。',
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

      usageTitle: '套餐用量',
      usageNoMonthlyLimit: '未返回月度上限', usageNoUsage: '未返回用量金额',
      usageRefresh: '刷新用量', usageRefreshing: '正在刷新…', usageLoading: '正在读取套餐用量…',
      usageNotConfigured: '保存 API 密钥后，即可查看用量和额度。',
      usageAuthFailed: 'OpenKodo 拒绝了此密钥。请保存有效密钥后重试。',
      usageFailed: '套餐用量刷新失败。', usageStale: '当前显示上次成功读取的数值。',
      usagePoolReset: '重置于', window5h: '5 小时共享池', window7d: '7 天滚动', windowMonthly: '月度共享池',
      rollingRelease: '下次释放',
      windowUsed: '已用 {percent}', windowUsedAmount: '已用 {amount}',
      windowAmounts: '已用 {used} / {limit}', windowLimitAmount: '额度上限：{amount}',

      modelsTitle: '模型选择', modelsSubtitle: '勾选要在模型选择器中显示的模型，不影响已有会话。',
      modelsSelected: '已选 {count} 个目录模型', modelsEligible: '已选 {count} 个可用模型',
      modelsAutoInclude: '自动纳入新模型',
      modelsAutoHint: '取消勾选任意模型后，保存将固定当前名单。',
      modelsFixedDraft: '未保存 · 保存后不再自动纳入新模型。',
      modelsEmpty: '目录没有返回模型，请刷新重试。', modelsLoading: '正在读取模型目录和账户权限…',
      modelsRefresh: '刷新模型', modelsRefreshing: '正在刷新…',
      modelsRefreshHint: '同步模型目录、账户权限和 Thinking 选项。',
      modelsRefreshFailed: '未能刷新模型列表。', modelsStale: '当前显示上次读取的模型目录。',
      modelsPublicUnavailable: '暂时无法读取公开目录。此处仅显示已确认可用的聊天模型。',
      modelsUnavailable: '当前账户不可用', modelsAvailabilityUnknown: '未确认权限',
      modelsLastKnown: '上次状态：{status}',
      modelsAccountStale: '未能刷新账户模型权限。当前显示此密钥上次查询到的可用性。',
      modelsAccountMissing: '请设置 API 密钥，即可查看此账户可使用的模型。',
      modelsAccountUnauthorized: 'OpenKodo 拒绝了当前密钥。请更新密钥后再查看模型权限。',
      modelsAccountUnavailable: '暂时无法确认此账户可使用哪些模型。',
      modelsSearchLabel: '搜索目录模型', modelsSearchPlaceholder: '按名称或模型代码筛选…',
      modelsNoMatch: '没有符合搜索条件的模型。',
      modelsSave: '保存', modelsSaving: '正在保存…', modelsDiscard: '放弃修改', modelsUnsaved: '有未保存的修改',
      modelsSaved: '模型可见性已保存。', modelsSaveFailed: '可见性未保存，可重试。',
      modelsConflict: '开始编辑后，配置已在别处改动。请放弃此草稿，查看最新设置后再编辑。',
      modelsLastRequired: '至少保留一个模型。',
      modelsRetained: '有 {count} 个已选 ID 不在当前目录中，将保留在手动指定的列表里。',
      modelsNoneEligible: '当前账户无法使用这些已选模型。可勾选一个可用模型，或改用自动模式。',
      modelsShow: '在模型选择器中显示 {name}',
    }

    // Responsive layout uses the actual settings panel width, not the window.
    const css = `
      .ok-page { --ok-error-text: color-mix(in srgb, var(--dsw-alias-state-error-primary) 65%, var(--dsw-alias-label-primary)); container: openkodo / inline-size; display: flex; flex-direction: column; gap: 12px; min-width: 0; width: 100%; max-width: 760px; box-sizing: border-box; padding: 0 0 28px; color: var(--dsw-alias-label-primary); }
      .ok-page :where(p, h2, h3, h4, ul) { margin: 0; }
      .ok-page :where(p, span, strong, time, code, button) { overflow-wrap: anywhere; }
      .ok-page code { font-family: monospace; }
      .ok-card { box-sizing: border-box; display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 16px; border: .5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-xl); background: var(--dsw-alias-settings-card-fill); }
      .ok-hero { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 12px; padding: 14px 16px; }
      .ok-hero-actions { margin-inline-start: auto; }
      .ok-hero-actions .ok-button { font-size: 12px; min-height: 32px; }
      .ok-link { text-decoration: none; }
      .ok-brand { display: grid; place-items: center; flex: 0 0 44px; height: 44px; box-sizing: border-box; border: .5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-module-platform); color: var(--dsw-alias-state-business-primary); }
      .ok-hero-body { flex: 1 1 190px; min-width: 0; }
      .ok-hero h2 { font-size: 18px; line-height: 26px; font-weight: 600; }
      .ok-hero p { margin-top: 4px; font-size: 13px; line-height: 20px; }
      .ok-head, .ok-identity, .ok-inline { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
      .ok-head { justify-content: space-between; }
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
      .ok-usage { gap: 12px; }
      .ok-quota-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      .ok-quota { display: grid; align-content: start; gap: 7px; min-width: 0; padding: 11px 12px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-module-platform); font-variant-numeric: tabular-nums; }
      .ok-quota-meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 8px; }
      .ok-quota h4 { font-size: 12px; line-height: 18px; font-weight: 600; }
      .ok-quota-percent { font-size: 12px; line-height: 18px; font-weight: 600; }
      .ok-quota-amount { font-size: 12px; line-height: 18px; }
      .ok-reset { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
      .ok-usage-empty { display: flex; flex-direction: column; align-items: center; gap: 8px; }
      .ok-track { width: 100%; height: 6px; overflow: hidden; box-sizing: border-box; border-radius: 999px; background: var(--dsw-alias-border-l2); }
      .ok-track-empty { border: 1px dashed var(--dsw-alias-border-l3); background: transparent; }
      .ok-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-state-business-primary); transition: width 220ms ease; }
      .ok-fill-warning { background: var(--dsw-alias-state-warn-label); }
      .ok-fill-error { background: var(--dsw-alias-state-error-primary); }
      .ok-savebar { position: sticky; inset-block-end: 8px; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; min-width: 0; padding: 8px 12px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-module-platform); }
      .ok-list .ok-check { scroll-margin-block-end: 112px; }
      .ok-models { gap: 10px; }
      .ok-model-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; min-width: 0; }
      .ok-model-search { flex: 1 1 240px; }
      .ok-model-options { flex: 1 1 auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 2px 12px; min-width: 0; }
      .ok-auto { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; font-size: 12px; cursor: pointer; }
      .ok-auto:has(.ok-check:disabled) { cursor: default; }
      .ok-model-count { font-variant-numeric: tabular-nums; }
      .ok-list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; padding: 0; list-style: none; }
      .ok-entry { min-width: 0; }
      .ok-model { display: grid; grid-template-columns: 16px minmax(0, 1fr); align-items: center; gap: 10px; min-height: 42px; height: 100%; box-sizing: border-box; padding: 6px 10px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-module-platform); cursor: pointer; }
      .ok-model:hover:has(.ok-check:not(:disabled)) { background: var(--dsw-alias-interactive-bg-hover-solid); }
      .ok-model:has(.ok-check:disabled) { cursor: default; }
      .ok-check { flex: none; width: 16px; height: 16px; margin: 0; accent-color: var(--dsw-alias-state-business-primary); }
      .ok-model-identity { display: flex; align-items: baseline; justify-content: space-between; gap: 1px 8px; flex-wrap: wrap; }
      .ok-model-name { min-width: 0; font-size: 13px; line-height: 19px; font-weight: 550; }
      .ok-model-code, .ok-model-access { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
      .ok-model-code { display: block; font-weight: 400; }
      @container openkodo (min-width: 640px) {
        .ok-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @container openkodo (max-width: 560px) {
        .ok-quota-grid { grid-template-columns: minmax(0, 1fr); }
        .ok-card { padding: 14px; }
        .ok-hero { align-items: flex-start; }
        .ok-hero-actions { margin-inline-start: 0; }
      }
      @container openkodo (max-width: 490px) {
        .ok-key-button { flex: 1 1 auto; }
      }
      @media (prefers-reduced-motion: reduce) { .ok-fill { transition: none; } }
      @media (forced-colors: active) {
        .ok-track { border: 1px solid CanvasText; }
        .ok-track-empty { border-style: dashed; }
        .ok-fill { forced-color-adjust: none; background: Highlight; }
      }
    `

    const validAmount = value => typeof value === 'number' && Number.isFinite(value) && value >= 0
    const positive = value => validAmount(value) && value > 0
    const percentText = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
    // Display the reported subscription amount in $, without converting it to wallet funds.
    const allowanceText = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 6 })
    const percent = value => value > 0 && value < .1 ? `<${percentText.format(.001)}` : percentText.format(value / 100)
    const bound = value => Math.min(100, value)
    const timeFormat = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric' })

    function ResetTime({ label, value }) {
      const timestamp = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value) ? Date.parse(value) : NaN
      const [expired, setExpired] = React.useState(null)
      React.useEffect(() => {
        if (!Number.isFinite(timestamp)) return
        let timer
        const wait = () => {
          const delay = timestamp - Date.now()
          if (delay <= 0) setExpired(timestamp)
          else timer = setTimeout(wait, Math.min(delay, 2_147_483_647))
        }
        wait()
        return () => clearTimeout(timer)
      }, [timestamp])
      if (!Number.isFinite(timestamp) || timestamp === expired || timestamp <= Date.now()) return null
      return h('p', { className: 'ok-reset' }, label, ' · ', h('time', { dateTime: value }, timeFormat.format(timestamp)))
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

    function Progress({ value, label, valueText }) {
      const bounded = bound(value)
      const tone = bounded >= 90 ? ' ok-fill-error' : bounded >= 75 ? ' ok-fill-warning' : ''
      return h('div', { className: 'ok-track', role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': bounded, 'aria-valuetext': valueText },
        h('div', { className: `ok-fill${tone}`, style: { width: `${bounded}%`, minInlineSize: bounded > 0 ? '2px' : 0 }, 'aria-hidden': true }))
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
      const keyHeading = React.useRef(null)
      const manageKey = () => {
        keyHeading.current?.focus({ preventScroll: true })
        keyHeading.current?.scrollIntoView({ block: 'nearest' })
      }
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
        const offReset = ctx.on('connection/reset', () => {
          void loadCatalogue(false, true)
          void loadUsage(true, true)
        })
        const visibility = () => { if (document.visibilityState === 'visible') void loadUsage() }
        document.addEventListener('visibilitychange', visibility)
        return () => { offCredential?.(); offModels?.(); offReset?.(); document.removeEventListener('visibilitychange', visibility) }
      }, [ctx, ref, loadUsage, loadCatalogue])

      return h('div', { className: 'ok-page' },
        h('style', null, css),
        h('header', { className: 'ok-card ok-hero' },
          h('div', { className: 'ok-brand' }, h(OpenKodoIcon)),
          h('div', { className: 'ok-hero-body' }, h('h2', null, t('title')), h('p', { className: 'ok-muted' }, t('intro'))),
          h('div', { className: 'ok-inline ok-hero-actions' },
            h('a', { className: 'ok-button ok-link', href: DASHBOARD_URL, target: '_blank', rel: 'noopener noreferrer', 'aria-label': t('dashboardNewTab') },
              t('dashboardLink'), h('span', { 'aria-hidden': true }, '↗')),
            h(Button, { onClick: manageKey }, h(Icon, { name: 'key', size: 14 }), t('manageKey')))),
        snapshot.writable === false ? h('p', { className: 'ok-muted', role: 'status' }, t('readOnlyNotice')) : null,
        h(UsageCard, { t, usage, manageKey, refresh: () => { void loadUsage(true) } }),
        h(ModelsCard, { t, form, snapshot, catalogue, loadCatalogue }),
        h(KeyCard, { key: ref, t, ctx, credentialRef: ref, disabled: snapshot.writable === false, onCredentialWrite, keyHeading }))
    }

    /** Credential mutations only target the configured, active reference. */
    function KeyCard({ t, ctx, credentialRef, disabled, onCredentialWrite, keyHeading }) {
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
      const restoreFocus = React.useRef(false)
      const read = React.useCallback(async () => {
        const serial = ++readSerial.current
        setReadFailed(false)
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
        const offReset = ctx.on('connection/reset', () => { void read() })
        void read()
        return () => { active.current = false; readSerial.current += 1; off?.(); offReset?.() }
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

      const hintId = `${NS}-key-hint`
      const envHintId = `${NS}-key-env-hint`
      const removeHintId = `${NS}-key-remove-hint`
      const describedBy = [hintId, fromEnv ? envHintId : null, confirming ? removeHintId : null].filter(Boolean).join(' ')
      return h('section', { className: 'ok-card', 'aria-busy': busy },
        h('div', { className: 'ok-head' },
          h('div', { className: 'ok-identity' }, h(Icon, { name: 'key' }), h('h3', { ref: keyHeading, tabIndex: -1 }, t('keyTitle'))),
          h('span', { className: `ok-badge${configured ? ' ok-badge-success' : readFailed ? ' ok-badge-warning' : ''}`, role: 'status' },
            t(badge), managed && info.masked ? ` · ${info.masked}` : '')),
        h('form', { className: 'ok-inline', onSubmit: event => { event.preventDefault(); void submit('save') } },
          h('input', { type: 'password', className: 'ok-input ok-key-input', ref: input, value: draft, disabled: locked || busy,
            placeholder: t('keyPlaceholder'), autoComplete: 'off', 'aria-label': t('keyTitle'), 'aria-describedby': describedBy, onChange: event => setDraft(event.target.value) }),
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
        h('p', { id: hintId, className: 'ok-muted' }, t('keyHint')),
        fromEnv ? h('p', { id: envHintId, className: 'ok-muted' }, t('keyEnvHint')) : null,
        confirming ? h('p', { id: removeHintId, className: 'ok-muted' }, t('keyRemoveHint')) : null,
        h('p', { className: 'ok-muted' }, t('keyRefHint'), ': ', h('code', null, credentialRef)))
    }

    function QuotaMeter({ t, label, used, limit, resetsAt, monthly = false }) {
      const spent = validAmount(used) ? allowanceText.format(used) : null
      const total = validAmount(limit) ? allowanceText.format(limit) : null
      const value = spent !== null && positive(limit) ? used / limit * 100 : null
      const usageLabel = validAmount(value) ? t('windowUsed', { percent: percent(value) }) : null
      const amounts = spent !== null && total !== null ? t('windowAmounts', { used: spent, limit: total })
        : spent !== null ? t('windowUsedAmount', { amount: spent })
          : total !== null ? t('windowLimitAmount', { amount: total }) : null
      return h('article', { className: 'ok-quota' },
        h('div', { className: 'ok-quota-meta' }, h('h4', null, label), usageLabel ? h('strong', { className: 'ok-quota-percent' }, usageLabel) : null),
        usageLabel ? h(Progress, { value, label, valueText: usageLabel }) : h('div', { className: 'ok-track ok-track-empty', 'aria-hidden': true }),
        h('p', { className: amounts === null ? 'ok-muted' : 'ok-quota-amount' }, amounts ?? t(monthly ? 'usageNoMonthlyLimit' : 'usageNoUsage')),
        resetsAt ? h(ResetTime, { label: t(monthly ? 'usagePoolReset' : 'rollingRelease'), value: resetsAt }) : null)
    }

    function UsageCard({ t, usage, manageKey, refresh }) {
      const { value: account, error, busy } = usage
      const missing = error === 'MISSING_CREDENTIAL'
      const unauthorized = error === 'USAGE_AUTH_FAILED'
      const windows = Array.isArray(account?.windows) ? account.windows : []
      const fiveHours = windows.find(item => item?.id === '5h')
      const week = windows.find(item => item?.id === '7d')
      return h('section', { className: 'ok-card ok-usage', 'aria-busy': busy },
        h('div', { className: 'ok-head' },
          h('div', { className: 'ok-identity' }, h(Icon, { name: 'gauge' }), h('h3', null, t('usageTitle')),
            account?.plan ? h('span', { className: 'ok-badge ok-badge-success' }, account.plan) : null),
          h(Button, { 'aria-disabled': busy, onClick: () => { if (!busy) refresh() } }, h(Icon, { name: 'refresh', size: 14 }), t(busy ? 'usageRefreshing' : 'usageRefresh'))),
        !account && busy ? h('p', { className: 'ok-empty', role: 'status' }, t('usageLoading')) : null,
        !busy && (missing || unauthorized) ? h('div', { className: 'ok-empty ok-usage-empty' },
          h('p', { className: unauthorized ? 'ok-error' : 'ok-muted', role: unauthorized ? 'alert' : 'status' }, t(unauthorized ? 'usageAuthFailed' : 'usageNotConfigured')),
          h(Button, { onClick: manageKey }, t('manageKey'))) : null,
        !busy && error && !missing && !unauthorized ? h('p', { className: 'ok-error', role: 'alert' }, t('usageFailed'), account ? ` ${t('usageStale')}` : '') : null,
        account ? h('div', { className: 'ok-quota-grid' },
          h(QuotaMeter, { t, label: t('window5h'), used: fiveHours?.used, limit: fiveHours?.limit }),
          h(QuotaMeter, { t, label: t('window7d'), used: week?.used, limit: week?.limit, resetsAt: week?.resetsAt }),
          h(QuotaMeter, { t, label: t('windowMonthly'), used: account.usedUsd, limit: account.includedUsd,
            resetsAt: account.periodEnd, monthly: true })) : null)
    }

    const modelIds = value => Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string' && id.length > 0))] : []
    const sameSelection = (left, right) => left.length === right.length && left.every(id => right.includes(id))
    const revisionReady = snapshot => snapshot.status === 'ready' && snapshot.writable !== false && Number.isSafeInteger(snapshot.revision)

    function ModelsCard({ t, form, snapshot, catalogue, loadCatalogue }) {
      const availabilityPrefix = React.useId()
      const lastModelHintId = `${availabilityPrefix}-last-model`
      const [query, setQuery] = React.useState('')
      const [draft, setDraft] = React.useState(null)
      const [saving, setSaving] = React.useState(false)
      const [feedback, setFeedback] = React.useState(null)
      const writing = React.useRef(false)
      const mounted = React.useRef(false)
      const heading = React.useRef(null)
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
      const filtered = needle ? list.filter(model => `${model.name ?? ''} ${model.id}`.toLocaleLowerCase().includes(needle)) : list
      const nameCounts = new Map()
      for (const model of list) {
        const name = model.name || model.id
        nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1)
      }
      const editingBase = auto ? [...known] : selection
      const lastModelHint = t('modelsLastRequired')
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
        editDraft(next)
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
      return h('section', { className: 'ok-card ok-models', 'aria-busy': catalogue.busy || saving },
        h('div', { className: 'ok-head' },
          h('div', { className: 'ok-identity' }, h(Icon, { name: 'models' }), h('h3', { ref: heading, tabIndex: -1 }, t('modelsTitle'))),
          h(Button, { title: t('modelsRefreshHint'), 'aria-disabled': catalogue.busy, onClick: () => { if (!catalogue.busy) void loadCatalogue(true) } }, h(Icon, { name: 'refresh', size: 14 }), t(catalogue.busy ? 'modelsRefreshing' : 'modelsRefresh'))),
        h('p', { className: 'ok-muted' }, t('modelsSubtitle')),
        h('div', { className: 'ok-model-toolbar' },
          list.length > 0 ? h('input', { type: 'search', className: 'ok-input ok-model-search', value: query, placeholder: t('modelsSearchPlaceholder'), 'aria-label': t('modelsSearchLabel'), onChange: event => setQuery(event.target.value) }) : null,
          h('div', { className: 'ok-model-options' },
            h('label', { className: 'ok-auto', title: t('modelsAutoHint') },
              h('input', { type: 'checkbox', className: 'ok-check', checked: auto, disabled: disabled || (auto && known.size === 0),
                onChange: event => { editDraft(event.target.checked ? [] : [...known]) } }),
              h('span', null, t('modelsAutoInclude'))),
            catalogue.value ? h('span', { className: 'ok-muted ok-model-count' }, t(selectedEligible === null ? 'modelsSelected' : 'modelsEligible', { count: selectedEligible ?? selectedKnown })) : null)),
        !draft && saveStatus ? h('p', { className: 'ok-muted', role: 'status' }, t(saveStatus)) : null,
        catalogue.error && !catalogue.busy ? h('p', { className: 'ok-error', role: 'alert' }, t('modelsRefreshFailed')) : null,
        publicUnavailable ? h('p', { className: 'ok-muted', role: 'status' }, t('modelsPublicUnavailable'))
          : showStale ? h('p', { className: 'ok-muted', role: 'status' }, t('modelsStale')) : null,
        accountNotice ? h('p', { className: 'ok-muted', role: 'status' }, t(accountNotice)) : null,
        selectedEligible === 0 && !auto && list.some(model => model.availability === 'available') ? h('p', { className: 'ok-muted', role: 'status' }, t('modelsNoneEligible')) : null,
        absent.length > 0 ? h('p', { className: 'ok-muted' }, t('modelsRetained', { count: absent.length })) : null,
        editingBase.length === 1 && selectedKnown === 1 ? h('p', { id: lastModelHintId, className: 'ok-muted' }, lastModelHint) : null,
        !catalogue.value ? catalogue.busy ? h('p', { className: 'ok-empty', role: 'status' }, t('modelsLoading')) : null
          : list.length === 0 ? (publicUnavailable ? null : h('p', { className: 'ok-empty', role: 'status' }, t('modelsEmpty')))
          : filtered.length === 0 ? h('p', { className: 'ok-empty', role: 'status' }, t('modelsNoMatch'))
          : h('ul', { className: 'ok-list', role: 'list', 'aria-label': t('modelsTitle') }, filtered.map((model, index) => {
            const checked = selected.has(model.id)
            const last = checked && editingBase.length === 1
            const name = model.name || model.id
            const showCode = name !== model.id && (nameCounts.get(name) > 1
              || (needle && model.id.toLocaleLowerCase().includes(needle) && !name.toLocaleLowerCase().includes(needle)))
            const verified = accountStatus === 'ready' || accountStatus === 'stale'
            const accessLabel = !verified || model.availability === 'available' ? null
              : model.availability !== 'unavailable' ? t('modelsAvailabilityUnknown')
                : accountStatus === 'stale' ? t('modelsLastKnown', { status: t('modelsUnavailable') }) : t('modelsUnavailable')
            const availabilityId = accessLabel ? `${availabilityPrefix}-${index}` : undefined
            return h('li', { key: model.id, className: 'ok-entry' },
              h('label', { className: 'ok-model', title: last ? lastModelHint : undefined },
                h('input', { type: 'checkbox', className: 'ok-check', checked, disabled: disabled || last,
                  'aria-label': t('modelsShow', { name: showCode ? `${name} (${model.id})` : name }),
                  'aria-describedby': [availabilityId, last ? lastModelHintId : null].filter(Boolean).join(' ') || undefined, onChange: () => toggle(model.id) }),
                h('span', { className: 'ok-model-identity' },
                  h('span', { className: 'ok-model-name', title: name === model.id ? undefined : model.id }, name,
                    showCode ? h('code', { className: 'ok-model-code' }, model.id) : null),
                  accessLabel ? h('span', { id: availabilityId, className: 'ok-model-access' }, accessLabel) : null)))
          })),
        draft ? h('div', { className: 'ok-savebar' },
          saveStatus ? h('p', { className: 'ok-error', role: 'alert' }, t(saveStatus))
            : h('p', { className: 'ok-muted', role: 'status' }, t(draft.baseline.length === 0 && !auto ? 'modelsFixedDraft' : 'modelsUnsaved')),
          h('div', { className: 'ok-inline' },
            h(Button, { disabled: saving, onClick: discard }, t('modelsDiscard')),
            h(Button, { kind: 'primary', 'aria-disabled': disabled, onClick: event => { saveButton.current = event.currentTarget; void save() } }, t(saving ? 'modelsSaving' : 'modelsSave')))) : null)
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
