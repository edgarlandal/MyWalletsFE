import { Suspense } from 'react';
import { AuthForm } from '@/modules/identity/presentation/auth-form';

export default function LoginPage() { return <Suspense><AuthForm mode="login" /></Suspense>; }
