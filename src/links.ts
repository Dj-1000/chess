export function shareLink(id: string): string {
  return `${location.origin}${import.meta.env.BASE_URL}?game=${id}`
}

export function gameFromUrl(): string | null {
  const id = new URLSearchParams(location.search).get('game')
  return id && /^[a-z0-9]{6,12}$/.test(id) ? id : null
}

export function setUrlGame(id: string | null) {
  const url = new URL(location.href)
  if (id) url.searchParams.set('game', id)
  else url.searchParams.delete('game')
  history.replaceState(null, '', url)
}