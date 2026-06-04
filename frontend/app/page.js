'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      router.replace('/login');
      return;
    }

    const user = JSON.parse(userData);
    if (user.role === 'admin') router.replace('/admin');
    else if (user.role === 'waiter') router.replace('/waiter');
    else if (user.role === 'kitchen') router.replace('/kitchen');
    else router.replace('/login');
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
      <p className="text-gray-400">Yönlendiriliyor...</p>
    </div>
  );
}
