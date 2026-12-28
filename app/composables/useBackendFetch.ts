export function useBackendFetch<T>(target: 'study' | 'progress', path: string | (() => string)) {
  const headers = useRequestHeaders(['cookie'])

  return useFetch<T>(() => backendUrl(target, typeof path === 'function' ? path() : path), {
    headers
  })
}
