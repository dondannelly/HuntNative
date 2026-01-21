import { redirect } from 'next/navigation'

export default async function ResortPage({
  params,
}: {
  params: Promise<{ 'resort-slug': string }>
}) {
  const resolvedParams = await params
  // Redirect to admin page
  redirect(`/${resolvedParams['resort-slug']}/admin`)
}
