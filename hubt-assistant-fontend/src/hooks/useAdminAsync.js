import { useCallback, useEffect, useState } from 'react'

export default function useAdminAsync(loader, dependencies = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await loader())
    } catch (err) {
      setError(err?.response?.data?.message || (err?.response?.status ? `Backend trả HTTP ${err.response.status}.` : err?.message || 'Không tải được dữ liệu.'))
    } finally {
      setLoading(false)
    }
  }, dependencies)

  useEffect(() => { load() }, [load])
  return { data, loading, error, reload: load }
}
