export interface SearchEntry {
  url: string
  title: string
  labels: string
  text: string
}

export interface Hit {
  url: string
  content: string
  meta: { title: string; preview: string }
  excerpt?: string
}

export interface Pagefind {
  search(query: string): Promise<{
    results: { data(): Promise<Hit> }[]
  }>
}
