import { useState, useCallback, useEffect, useRef } from 'react'
import type { QueryState } from '@/types'

interface UseQueryOptions<T> {
  queryFn: () => Promise<T>
  enabled?: boolean
  onSuccess?: (data: T) => void
  onError?: (error: Error) => void
}

interface UseQueryResult<T> {
  data: T | null
  error: Error | null
  state: QueryState
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  isSuccess: boolean
  execute: () => Promise<void>
  reset: () => void
}

export function useQuery<T>(options: UseQueryOptions<T>): UseQueryResult<T> {
  const { queryFn, enabled = false, onSuccess, onError } = options
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [state, setState] = useState<QueryState>('idle')
  const [isFetching, setIsFetching] = useState(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const execute = useCallback(async () => {
    if (data === null) {
      setState('loading')
    }
    setIsFetching(true)
    setError(null)
    try {
      const result = await queryFn()
      if (!mountedRef.current) return
      setData(result)
      setState('success')
      onSuccess?.(result)
    } catch (err) {
      if (!mountedRef.current) return
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
      setState('error')
      onError?.(error)
    } finally {
      if (mountedRef.current) {
        setIsFetching(false)
      }
    }
  }, [queryFn, onSuccess, onError, data])

  const reset = useCallback(() => {
    setData(null)
    setError(null)
    setState('idle')
    setIsFetching(false)
  }, [])

  useEffect(() => {
    if (enabled) {
      execute()
    }
  }, [enabled, execute])

  return {
    data,
    error,
    state,
    isLoading: state === 'loading' && data === null,
    isFetching,
    isError: state === 'error',
    isSuccess: state === 'success',
    execute,
    reset,
  }
}
