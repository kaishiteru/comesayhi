export type PageParams<T = Record<string, never>> = {
  params: Promise<T>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}
