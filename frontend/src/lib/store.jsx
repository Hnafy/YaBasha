import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { apiClient } from './api.js'
import { useAuth } from './auth.jsx'

const StoreContext = createContext(null)
const DEVICE_KEY = 'yabasha-device-id'

function getDeviceId() {
  try { return localStorage.getItem(DEVICE_KEY) || '' } catch { return '' }
}
function setDeviceId(id) {
  try { if (id) localStorage.setItem(DEVICE_KEY, id) } catch {}
}

const empty = {
  products: [],
  batches: [],
  campaigns: [],
  users: [],
  audit: [],
  adminRewards: [],
  adminCards: [],
  settings: { cafeName: 'يا باشا', maxPendingStamps: 7, greenLimit: 15, yellowLimit: 25 },
  card: { id: '—', stamps: [], rewards: [], devices: [], savedMethod: null, recoveryCode: null, completedCycles: 0, status: 'active', newDeviceBanner: false, hasRecoveryCode: false },
  session: null,
  celebratedRewards: [],
  dailyStamps: [],
  topProducts: [],
  expectedVsActual: [],
  activeCampaign: null,
}

export function StoreProvider({ children }) {
  const auth = useAuth()
  const [state, setState] = useState(empty)
  const [loading, setLoading] = useState({})
  const [error, setError] = useState('')
  const loadedRef = useRef({})
  const [loadedMap, setLoadedMap] = useState({})

  const markLoading = (key, val) => setLoading((p) => ({ ...p, [key]: val }))
  const isLoaded = (key) => Boolean(loadedRef.current[key])
  const markLoaded = (key) => { loadedRef.current[key] = true; setLoadedMap((p) => ({ ...p, [key]: true })) }

  const loadCard = useCallback(async (force = false) => {
    if (!force && isLoaded('card')) return
    markLoading('card', true)
    try {
      const deviceId = getDeviceId()
      const data = await apiClient.get('/card', { headers: deviceId ? { 'x-device-id': deviceId } : {} })
      if (data.deviceId) setDeviceId(data.deviceId)
      setState((prev) => ({
        ...prev,
        card: { ...data.card, stamps: data.stamps || [], rewards: data.rewards || [], recoveryCode: prev.card.recoveryCode },
        activeCampaign: data.activeCampaign || null,
      }))
      markLoaded('card')
    } catch (e) {
      setError(e.message || 'تعذر تحميل الكارت')
    } finally {
      markLoading('card', false)
    }
  }, [])

  const loadProducts = useCallback(async (force = false) => {
    if (!force && isLoaded('products')) return
    markLoading('products', true)
    try {
      const data = await apiClient.get('/products')
      setState((prev) => ({ ...prev, products: data.products || [] }))
      markLoaded('products')
    } catch (e) { setError(e.message || 'تعذر تحميل المنتجات') }
    finally { markLoading('products', false) }
  }, [])

  const loadBatches = useCallback(async (force = false) => {
    if (!force && isLoaded('batches')) return
    markLoading('batches', true)
    try {
      const data = await apiClient.get('/batches')
      setState((prev) => ({ ...prev, batches: data.batches || [] }))
      markLoaded('batches')
    } catch (e) { setError(e.message || 'تعذر تحميل الدفعات') }
    finally { markLoading('batches', false) }
  }, [])

  const loadSettings = useCallback(async (force = false) => {
    if (!force && isLoaded('settings')) return
    markLoading('settings', true)
    try {
      const data = await apiClient.get('/settings')
      setState((prev) => ({ ...prev, settings: data.settings || prev.settings }))
      markLoaded('settings')
    } catch (e) { setError(e.message || 'تعذر تحميل الإعدادات') }
    finally { markLoading('settings', false) }
  }, [])

  const loadUsers = useCallback(async (force = false) => {
    if (!auth.user || auth.user.role !== 'owner') return
    if (!force && isLoaded('users')) return
    markLoading('users', true)
    try {
      const data = await apiClient.get('/users')
      setState((prev) => ({ ...prev, users: data.users || [] }))
      markLoaded('users')
    } catch (e) { setError(e.message || 'تعذر تحميل المستخدمين') }
    finally { markLoading('users', false) }
  }, [auth.user])

  const loadAudit = useCallback(async (force = false) => {
    if (!auth.user) return
    if (!force && isLoaded('audit')) return
    markLoading('audit', true)
    try {
      const path = auth.user.role === 'cashier' ? '/audit?limit=20' : '/audit'
      const data = await apiClient.get(path)
      setState((prev) => ({ ...prev, audit: data.audit || [] }))
      markLoaded('audit')
    } catch (e) { setError(e.message || 'تعذر تحميل السجل') }
    finally { markLoading('audit', false) }
  }, [auth.user])

  const loadReports = useCallback(async (force = false) => {
    if (!auth.user || auth.user.role !== 'owner') return
    if (!force && isLoaded('reports')) return
    markLoading('reports', true)
    try {
      const data = await apiClient.get('/reports/summary')
      setState((prev) => ({
        ...prev,
        dailyStamps: data.dailyStamps || [],
        topProducts: data.topProducts || [],
        expectedVsActual: data.expectedVsActual || [],
      }))
      markLoaded('reports')
    } catch (e) { setError(e.message || 'تعذر تحميل التقارير') }
    finally { markLoading('reports', false) }
  }, [auth.user])

  const loadAdminRewards = useCallback(async (force = false) => {
    if (!auth.user || auth.user.role !== 'owner') return
    if (!force && isLoaded('adminRewards')) return
    markLoading('adminRewards', true)
    try {
      const data = await apiClient.get('/rewards')
      setState((prev) => ({ ...prev, adminRewards: data.rewards || [] }))
      markLoaded('adminRewards')
    } catch (e) { setError(e.message || 'تعذر تحميل الجوايز') }
    finally { markLoading('adminRewards', false) }
  }, [auth.user])

  const loadAdminCards = useCallback(async (force = false) => {
    if (!auth.user || auth.user.role !== 'owner') return
    if (!force && isLoaded('adminCards')) return
    markLoading('adminCards', true)
    try {
      const data = await apiClient.get('/card/admin/list')
      setState((prev) => ({ ...prev, adminCards: data.cards || [] }))
      markLoaded('adminCards')
    } catch (e) { setError(e.message || 'تعذر تحميل كروت العملاء') }
    finally { markLoading('adminCards', false) }
  }, [auth.user])

  // Reset loaded flags when user identity changes (login/logout/role switch)
  useEffect(() => {
    loadedRef.current = {}
    setLoadedMap({})
    setState({ ...empty })
    // Load customer card only for anonymous/customer context; admin/cashier pages load their own data.
    if (!auth.user) loadCard(true)
  }, [auth.user?.id, auth.user?.role, loadCard])

  const refresh = useCallback(async (...keys) => {
    const map = {
      card: loadCard, products: loadProducts, batches: loadBatches, settings: loadSettings,
      users: loadUsers, audit: loadAudit, reports: loadReports, adminRewards: loadAdminRewards,
      adminCards: loadAdminCards,
    }
    const targets = keys.length ? keys : Object.keys(map).filter((k) => loadedRef.current[k])
    await Promise.all(targets.map((k) => map[k]?.(true)))
  }, [loadCard, loadProducts, loadBatches, loadSettings, loadUsers, loadAudit, loadReports, loadAdminRewards, loadAdminCards])

  const activeCampaign = state.activeCampaign
  const anyLoading = Object.values(loading).some(Boolean)

  const value = {
    ...state,
    loading: anyLoading,
    loadingMap: loading,
    loadedMap,
    error,
    refresh,
    loadCard, loadProducts, loadBatches, loadSettings, loadUsers, loadAudit, loadReports, loadAdminRewards, loadAdminCards,
    activeCampaign,
    session: auth.user ? { role: auth.user.role, name: auth.user.name, username: auth.user.username, id: auth.user.id } : null,
    setSession: () => {},
    logout: auth.logout,

    async addProduct(product) { await apiClient.post('/products', product); await loadProducts(true) },
    async updateProduct(id, patch) { await apiClient.patch(`/products/${id}`, patch); await loadProducts(true) },
    async createBatch(batch) { const res = await apiClient.post('/batches', batch); await loadBatches(true); return res.batch },
    async updateBatch(id, patch) { const res = await apiClient.patch(`/batches/${id}`, patch); await loadBatches(true); return res.batch },
    async deleteBatch(id) { await apiClient.delete(`/batches/${id}`); await loadBatches(true) },
    async duplicateBatch(id) { const res = await apiClient.post(`/batches/${id}/duplicate`); await loadBatches(true); return res.batch },
    async setBatchStatus(id, status) { await apiClient.post(`/batches/${id}/status`, { status }); await loadBatches(true) },
    async stopBatch(id) { await apiClient.post(`/batches/${id}/status`, { status: 'paused' }); await loadBatches(true) },
    async addCashier(cashier) { await apiClient.post('/users', cashier); await loadUsers(true) },
    async toggleUser(id) { await apiClient.post(`/users/${id}/toggle`); await loadUsers(true) },
    async updateSettings(patch) {
      const next = { ...state.settings, ...patch }
      await apiClient.patch('/settings', next)
      setState((prev) => ({ ...prev, settings: next }))
      markLoaded('settings')
    },
    async setSetting(key, value) {
      const next = { ...state.settings, [key]: value }
      await apiClient.patch('/settings', next)
      setState((prev) => ({ ...prev, settings: next }))
      markLoaded('settings')
    },

    async scan(code) {
      try {
        const deviceId = getDeviceId()
        const data = await apiClient.post('/scan', { code, deviceId, deviceLabel: navigator.userAgent?.slice(0, 60) || 'جهاز العميل' })
        if (data.deviceId) setDeviceId(data.deviceId)
        await loadCard(true)
        return data
      } catch (e) {
        return { status: e.status === 403 ? 'suspended' : 'invalid', message: e.message }
      }
    },

    async previewReward(code) {
      try {
        return await apiClient.get(`/rewards/preview?code=${encodeURIComponent(code)}`)
      } catch {
        return { status: 'invalid' }
      }
    },

    async redeemReward(code) {
      try {
        const data = await apiClient.post('/rewards/confirm', { code })
        await Promise.all([loadCard(true), isLoaded('audit') ? loadAudit(true) : Promise.resolve()])
        return data
      } catch (e) {
        return { status: 'invalid', message: e.message }
      }
    },

    async generateRecoveryCode() {
      const data = await apiClient.post('/card/recovery-code')
      setState((prev) => ({ ...prev, card: { ...prev.card, recoveryCode: data.code, hasRecoveryCode: true, savedMethod: 'recovery' } }))
      return data.code
    },

    async createTransfer() {
      const data = await apiClient.post('/card/transfer')
      return data
    },

    async claimTransfer(code) {
      try {
        const deviceId = getDeviceId()
        const data = await apiClient.post('/card/transfer/claim', { code, deviceId, deviceLabel: navigator.userAgent?.slice(0, 60) || 'جهاز جديد' })
        if (data.deviceId) setDeviceId(data.deviceId)
        await loadCard(true)
        return { ok: true }
      } catch (e) {
        return { ok: false, message: e.message }
      }
    },

    async recoverCard(code) {
      try {
        const deviceId = getDeviceId()
        const data = await apiClient.post('/card/recover', { code, deviceId, deviceLabel: navigator.userAgent?.slice(0, 60) || 'جهاز العميل' })
        if (data.deviceId) setDeviceId(data.deviceId)
        await loadCard(true)
        return { status: 'success', code: data.code }
      } catch (e) {
        const payload = e.payload?.data || e.payload || {}
        if (payload.status === 'locked' || e.status === 429) {
          return { status: 'locked', message: payload.message, remainingAttempts: payload.remainingAttempts ?? 0, lockedUntil: payload.lockedUntil }
        }
        return { status: 'invalid', message: payload.message, remainingAttempts: payload.remainingAttempts }
      }
    },

    async saveCard(method) {
      await apiClient.post('/card/save', { method })
      await loadCard(true)
    },

    async revokeDevice(id) {
      const deviceId = getDeviceId()
      await apiClient.delete(`/card/devices/${id}`, { headers: deviceId ? { 'x-device-id': deviceId } : {} })
      await loadCard(true)
    },

    async clearNewDeviceBanner() {
      await apiClient.post('/card/banner/clear')
      setState((prev) => ({ ...prev, card: { ...prev.card, newDeviceBanner: false } }))
    },

    markCelebrated: () => {},
    async voidReward(id, reason) { await apiClient.post(`/rewards/${id}/void`, { reason }); await Promise.all([loadAdminRewards(true), loadCard(true)]) },
    async reissueReward(id, reason) { await apiClient.post(`/rewards/${id}/reissue`, { reason }); await Promise.all([loadAdminRewards(true), loadCard(true)]) },
    async suspendCard(cardId, status) { await apiClient.post(`/card/admin/${cardId}/suspend`, { status }); await loadAdminCards(true) },
    async transferFrozenStamps(cardId) { await apiClient.post(`/card/admin/${cardId}/transfer-frozen`); await loadAdminCards(true) },
    async freezeCardStamps(cardId) { const res = await apiClient.post(`/card/admin/${cardId}/freeze-stamps`); await loadAdminCards(true); return res.frozen || 0 },
    async grantGoodwill(cardId, count) { const res = await apiClient.post(`/card/admin/${cardId}/goodwill`, { count }); await loadAdminCards(true); return res.added || 0 },
    addAudit: () => {},
    startCampaign: () => {},
    endCampaign: () => {},
  }

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
