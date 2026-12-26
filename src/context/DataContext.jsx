import { createContext, useContext, useState, useEffect, useRef } from 'react'
import { apiUrl } from '../utils/api'

const DataContext = createContext(null)

// Fire-and-forget API call; failures are logged but never break the UI
const apiRequest = async (path, options = {}) => {
  try {
    const response = await fetch(apiUrl(path), {
      headers: { 'Content-Type': 'application/json' },
      ...options
    })
    if (!response.ok) {
      console.error(`API ${options.method || 'GET'} ${path} failed:`, response.status)
      return null
    }
    return await response.json()
  } catch (error) {
    console.error(`API ${options.method || 'GET'} ${path} error:`, error)
    return null
  }
}

const apiGet = (path) => apiRequest(path)
const apiPost = (path, body) => apiRequest(path, { method: 'POST', body: JSON.stringify(body) })
const apiPut = (path, body) => apiRequest(path, { method: 'PUT', body: JSON.stringify(body) })
const apiPatch = (path) => apiRequest(path, { method: 'PATCH' })
const apiDelete = (path) => apiRequest(path, { method: 'DELETE' })

// Guards against React StrictMode double-mounting effects in dev
let didHydrate = false

const normalizeDevotional = (devotional) => {
  const baseFields = ['title', 'scripture', 'scriptureText', 'reflection', 'prayer', 'action', 'author']
  const fallback = Object.fromEntries(baseFields.map((field) => [field, devotional?.[field] || '']))
  // furtherReadings is an array — keep it as a shared fallback for locales
  fallback.furtherReadings = Array.isArray(devotional?.furtherReadings) ? devotional.furtherReadings : []
  const translations = devotional?.translations && typeof devotional.translations === 'object' ? devotional.translations : {}

  return {
    ...devotional,
    ...fallback,
    translations: Object.fromEntries(
      Object.entries(translations).map(([locale, value]) => [
        locale,
        {
          ...fallback,
          ...(value && typeof value === 'object' ? value : {})
        }
      ])
    )
  }
}

const normalizeDevotionals = (items = []) => items.map(normalizeDevotional)

export const DataProvider = ({ children }) => {
  // Initial data - only used if localStorage is empty
  const initialDevotionals = []

  const initialBranches = []

  const initialMembers = []

  const initialDonations = []

  const initialMemberApplications = []

  const initialVisitRequests = []

  const initialSubscriptions = []

  const initialReadingPlan = {
    title: 'Current Reading Plan',
    description: 'Follow our daily devotional reading plan',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    devotionals: []
  }

  // Load data from localStorage on mount, otherwise use initial data
  const [devotionals, setDevotionals] = useState(() => {
    const stored = localStorage.getItem('heavenlife_devotionals')
    const loaded = stored ? JSON.parse(stored) : initialDevotionals
    return normalizeDevotionals(loaded)
  })

  const [branches, setBranches] = useState(() => {
    const stored = localStorage.getItem('heavenlife_branches')
    return stored ? JSON.parse(stored) : initialBranches
  })

  const [members, setMembers] = useState(() => {
    const stored = localStorage.getItem('heavenlife_members')
    return stored ? JSON.parse(stored) : initialMembers
  })

  const [donations, setDonations] = useState(() => {
    const stored = localStorage.getItem('heavenlife_donations')
    return stored ? JSON.parse(stored) : initialDonations
  })

  const [memberApplications, setMemberApplications] = useState(() => {
    const stored = localStorage.getItem('heavenlife_member_applications')
    return stored ? JSON.parse(stored) : initialMemberApplications
  })

  const [visitRequests, setVisitRequests] = useState(() => {
    const stored = localStorage.getItem('heavenlife_visit_requests')
    return stored ? JSON.parse(stored) : initialVisitRequests
  })

  const [subscriptions, setSubscriptions] = useState(() => {
    const stored = localStorage.getItem('heavenlife_subscriptions')
    return stored ? JSON.parse(stored) : initialSubscriptions
  })

  const [readingPlan, setReadingPlan] = useState(() => {
    const stored = localStorage.getItem('heavenlife_reading_plan')
    console.log('Loading reading plan from localStorage:', stored)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        console.log('Parsed reading plan:', parsed)
        // Ensure the parsed object has all required properties
        return {
          ...initialReadingPlan,
          ...parsed
        }
      } catch (e) {
        console.error('Error parsing reading plan:', e)
        return initialReadingPlan
      }
    }
    return initialReadingPlan
  })

  // Save data to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('heavenlife_devotionals', JSON.stringify(devotionals))
  }, [devotionals])

  useEffect(() => {
    localStorage.setItem('heavenlife_branches', JSON.stringify(branches))
  }, [branches])

  useEffect(() => {
    localStorage.setItem('heavenlife_members', JSON.stringify(members))
  }, [members])

  useEffect(() => {
    localStorage.setItem('heavenlife_donations', JSON.stringify(donations))
  }, [donations])

  useEffect(() => {
    localStorage.setItem('heavenlife_member_applications', JSON.stringify(memberApplications))
  }, [memberApplications])

  useEffect(() => {
    localStorage.setItem('heavenlife_visit_requests', JSON.stringify(visitRequests))
  }, [visitRequests])

  useEffect(() => {
    localStorage.setItem('heavenlife_subscriptions', JSON.stringify(subscriptions))
  }, [subscriptions])

  useEffect(() => {
    console.log('Saving reading plan to localStorage:', readingPlan)
    localStorage.setItem('heavenlife_reading_plan', JSON.stringify(readingPlan))
  }, [readingPlan])

  // Hydrate collections from the backend so all visitors and the admin share
  // the same data. localStorage remains as an offline cache/fallback.
  useEffect(() => {
    if (didHydrate) return
    didHydrate = true

    const hydrate = async () => {
      const collections = [
        { key: 'devotionals', path: '/api/devotionals', local: devotionals, set: setDevotionals, normalize: normalizeDevotional },
        { key: 'branches', path: '/api/branches', local: branches, set: setBranches },
        { key: 'members', path: '/api/members', local: members, set: setMembers },
        { key: 'donations', path: '/api/donations', local: donations, set: setDonations },
        { key: 'memberApplications', path: '/api/member-applications', local: memberApplications, set: setMemberApplications },
        { key: 'visitRequests', path: '/api/visit-requests', local: visitRequests, set: setVisitRequests }
      ]

      // The server is the source of truth — always adopt the remote state,
      // even when empty, so deletions are not resurrected by stale caches.
      await Promise.all(collections.map(async ({ path, set, normalize }) => {
        const remote = await apiGet(path)
        if (Array.isArray(remote)) {
          set(normalize ? remote.map(normalize) : remote)
        }
      }))

      // Reading plan is a single server-side document
      const remotePlan = await apiGet('/api/reading-plan')
      if (remotePlan && typeof remotePlan === 'object') {
        setReadingPlan(prev => ({ ...prev, ...remotePlan, devotionals: Array.isArray(remotePlan.devotionals) ? remotePlan.devotionals : [] }))
      }
      readingPlanReady.current = true
    }

    hydrate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist reading plan changes to the server once hydration is done
  const readingPlanReady = useRef(false)
  useEffect(() => {
    if (!readingPlanReady.current) return
    apiPut('/api/reading-plan', readingPlan)
  }, [readingPlan])

  // Listen for localStorage changes from other tabs/windows
  useEffect(() => {
    const handleStorageChange = (e) => {
      // Only update if the new value exists and is not null
      if (e.key === 'heavenlife_devotionals' && e.newValue) {
        setDevotionals(JSON.parse(e.newValue))
      }
      if (e.key === 'heavenlife_branches' && e.newValue) {
        setBranches(JSON.parse(e.newValue))
      }
      if (e.key === 'heavenlife_members' && e.newValue) {
        setMembers(JSON.parse(e.newValue))
      }
      if (e.key === 'heavenlife_donations' && e.newValue) {
        setDonations(JSON.parse(e.newValue))
      }
      if (e.key === 'heavenlife_member_applications' && e.newValue) {
        setMemberApplications(JSON.parse(e.newValue))
      }
      if (e.key === 'heavenlife_visit_requests' && e.newValue) {
        setVisitRequests(JSON.parse(e.newValue))
      }
      if (e.key === 'heavenlife_subscriptions' && e.newValue) {
        setSubscriptions(JSON.parse(e.newValue))
      }
      if (e.key === 'heavenlife_reading_plan' && e.newValue) {
        setReadingPlan(JSON.parse(e.newValue))
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [])

  // CRUD operations for devotionals
  const addDevotional = (devotional) => {
    const newDevotional = normalizeDevotional({ ...devotional, id: Date.now() })
    setDevotionals([...devotionals, newDevotional])
    apiPost('/api/devotionals', newDevotional)
  }

  const updateDevotional = (id, updatedDevotional) => {
    const merged = normalizeDevotional({ ...devotionals.find(d => d.id === id), ...updatedDevotional })
    setDevotionals(devotionals.map(d => d.id === id ? merged : d))
    apiPut(`/api/devotionals/${id}`, merged)
  }

  const deleteDevotional = (id) => {
    setDevotionals(devotionals.filter(d => d.id !== id))
    setReadingPlan(prev => ({ ...prev, devotionals: (prev.devotionals || []).filter(d => d !== id) }))
    apiDelete(`/api/devotionals/${id}`)
  }

  // CRUD operations for branches
  const addBranch = (branch) => {
    const newBranch = { ...branch, id: Date.now() }
    setBranches([...branches, newBranch])
    apiPost('/api/branches', newBranch)
  }

  const updateBranch = (id, updatedBranch) => {
    const merged = { ...branches.find(b => b.id === id), ...updatedBranch }
    setBranches(branches.map(b => b.id === id ? merged : b))
    apiPut(`/api/branches/${id}`, merged)
  }

  const deleteBranch = (id) => {
    setBranches(branches.filter(b => b.id !== id))
    apiDelete(`/api/branches/${id}`)
  }

  // CRUD operations for members
  const addMember = (member, { skipApi = false } = {}) => {
    const newMember = { ...member, id: member.id || Date.now(), status: member.status || 'pending', joinDate: member.joinDate || new Date().toISOString().split('T')[0] }
    setMembers([...members, newMember])
    if (!skipApi) apiPost('/api/members', newMember)
  }

  const updateMember = (id, updatedMember) => {
    const merged = { ...members.find(m => m.id === id), ...updatedMember }
    setMembers(members.map(m => m.id === id ? merged : m))
    apiPut(`/api/members/${id}`, merged)
  }

  const deleteMember = (id) => {
    setMembers(members.filter(m => m.id !== id))
    apiDelete(`/api/members/${id}`)
  }

  const approveMember = (id) => {
    setMembers(members.map(m => m.id === id ? { ...m, status: 'approved' } : m))
    apiPatch(`/api/members/${id}/approve`)
  }

  // CRUD operations for donations
  // NOTE: donations created via the Give form are already persisted server-side
  // by /api/donations/create-payment, so addDonation stays local-only to avoid
  // duplicate records.
  const addDonation = (donation) => {
    const newDonation = { ...donation, id: Date.now(), status: donation.status || 'completed', date: new Date().toISOString().split('T')[0] }
    setDonations([...donations, newDonation])
  }

  const updateDonation = (id, updatedDonation) => {
    const merged = { ...donations.find(d => d.id === id), ...updatedDonation }
    setDonations(donations.map(d => d.id === id ? merged : d))
    apiPut(`/api/donations/${id}`, merged)
  }

  const deleteDonation = (id) => {
    setDonations(donations.filter(d => d.id !== id))
    apiDelete(`/api/donations/${id}`)
  }

  // CRUD operations for member applications
  const addMemberApplication = (application) => {
    const newApplication = { ...application, id: Date.now(), status: 'pending', submittedDate: new Date().toISOString().split('T')[0] }
    setMemberApplications([...memberApplications, newApplication])
    apiPost('/api/member-applications', newApplication)
  }

  const updateMemberApplication = (id, updatedApplication) => {
    const merged = { ...memberApplications.find(a => a.id === id), ...updatedApplication }
    setMemberApplications(memberApplications.map(a => a.id === id ? merged : a))
    apiPut(`/api/member-applications/${id}`, merged)
  }

  const deleteMemberApplication = (id) => {
    setMemberApplications(memberApplications.filter(a => a.id !== id))
    apiDelete(`/api/member-applications/${id}`)
  }

  const approveMemberApplication = (id) => {
    const application = memberApplications.find(a => a.id === id)
    if (application) {
      setMemberApplications(memberApplications.map(a => a.id === id ? { ...a, status: 'approved' } : a))
      // The server also creates an approved member record, so skip the API call locally
      addMember(application, { skipApi: true })
      apiPatch(`/api/member-applications/${id}/approve`)
    }
  }

  // CRUD operations for visit requests
  const addVisitRequest = (request) => {
    const newRequest = { ...request, id: Date.now(), status: 'pending', submittedDate: new Date().toISOString().split('T')[0] }
    setVisitRequests([...visitRequests, newRequest])
    apiPost('/api/visit-requests', newRequest)
  }

  const updateVisitRequest = (id, updatedRequest) => {
    const merged = { ...visitRequests.find(r => r.id === id), ...updatedRequest }
    setVisitRequests(visitRequests.map(r => r.id === id ? merged : r))
    apiPut(`/api/visit-requests/${id}`, merged)
  }

  const deleteVisitRequest = (id) => {
    setVisitRequests(visitRequests.filter(r => r.id !== id))
    apiDelete(`/api/visit-requests/${id}`)
  }

  const approveVisitRequest = (id) => {
    setVisitRequests(visitRequests.map(r => r.id === id ? { ...r, status: 'approved' } : r))
    apiPatch(`/api/visit-requests/${id}/approve`)
  }

  // CRUD operations for subscriptions
  const addSubscription = (subscription) => {
    // If subscription already has an id (from backend), use it as-is
    const newSubscription = subscription.id ? subscription : { 
      ...subscription, 
      id: Date.now(), 
      status: 'active', 
      subscribedDate: new Date().toISOString().split('T')[0] 
    }
    setSubscriptions([...subscriptions, newSubscription])
  }

  const setSubscriptionsFromBackend = (backendSubscriptions) => {
    setSubscriptions(backendSubscriptions)
  }

  const updateSubscription = (id, updatedSubscription) => {
    setSubscriptions(subscriptions.map(s => s.id === id ? { ...s, ...updatedSubscription } : s))
  }

  const deleteSubscription = (id) => {
    setSubscriptions(subscriptions.filter(s => s.id !== id))
  }

  // CRUD operations for reading plan
  const updateReadingPlan = (updatedPlan) => {
    console.log('Updating reading plan:', updatedPlan)
    setReadingPlan(prev => ({
      ...prev,
      ...updatedPlan
    }))
  }

  const addDevotionalToReadingPlan = (devotionalId) => {
    console.log('Adding devotional to reading plan:', devotionalId)
    setReadingPlan(prev => ({
      ...prev,
      devotionals: [...prev.devotionals, devotionalId]
    }))
  }

  const removeDevotionalFromReadingPlan = (devotionalId) => {
    console.log('Removing devotional from reading plan:', devotionalId)
    setReadingPlan(prev => ({
      ...prev,
      devotionals: prev.devotionals.filter(id => id !== devotionalId)
    }))
  }

  const reorderDevotionalInReadingPlan = (devotionalId, direction) => {
    console.log('Reordering devotional:', devotionalId, direction)
    setReadingPlan(prev => {
      const currentIndex = prev.devotionals.indexOf(devotionalId)
      if (currentIndex === -1) return prev

      const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1
      if (newIndex < 0 || newIndex >= prev.devotionals.length) return prev

      const newDevotionals = [...prev.devotionals]
      const temp = newDevotionals[currentIndex]
      newDevotionals[currentIndex] = newDevotionals[newIndex]
      newDevotionals[newIndex] = temp

      return {
        ...prev,
        devotionals: newDevotionals
      }
    })
  }

  return (
    <DataContext.Provider value={{
      devotionals,
      branches,
      members,
      donations,
      memberApplications,
      visitRequests,
      subscriptions,
      readingPlan,
      addDevotional,
      updateDevotional,
      deleteDevotional,
      addBranch,
      updateBranch,
      deleteBranch,
      addMember,
      updateMember,
      deleteMember,
      approveMember,
      addDonation,
      updateDonation,
      deleteDonation,
      addMemberApplication,
      updateMemberApplication,
      deleteMemberApplication,
      approveMemberApplication,
      addVisitRequest,
      updateVisitRequest,
      deleteVisitRequest,
      approveVisitRequest,
      addSubscription,
      setSubscriptionsFromBackend,
      updateSubscription,
      deleteSubscription,
      updateReadingPlan,
      addDevotionalToReadingPlan,
      removeDevotionalFromReadingPlan,
      reorderDevotionalInReadingPlan
    }}>
      {children}
    </DataContext.Provider>
  )
}

export const useData = () => {
  const context = useContext(DataContext)
  if (!context) {
    throw new Error('useData must be used within a DataProvider')
  }
  return context
}
