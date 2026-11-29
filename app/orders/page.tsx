import { redirect } from 'next/navigation'

// "My books" moved to /books in S8 (v2 shelf). Old links still work.
export default function OrdersPage() {
  redirect('/books')
}
