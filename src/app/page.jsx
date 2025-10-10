import { redirect } from 'next/navigation';

export default function HomePage() {
  // Redirect root to the main dashboard
  redirect('/dashboard');
}
