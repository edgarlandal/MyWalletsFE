import { Suspense } from 'react';
import { AuthForm } from '@/modules/identity/presentation/auth-form';

export default function RegisterPage() { return <Suspense><AuthForm mode="register" /></Suspense>; }
