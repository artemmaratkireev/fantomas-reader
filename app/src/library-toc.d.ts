declare module 'virtual:library-toc' {
  const books: {
    id: string
    title: string
    authors: string[]
    chapters: { id: string; number: number; title: string }[]
  }[]
  export default books
}
