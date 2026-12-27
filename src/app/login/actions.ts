'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getBaseUrl } from '@/utils/url'

export async function login(formData: FormData) {
    const supabase = await createClient()

    // type-safe way to get form data
    const data = {
        email: formData.get('email') as string,
        password: formData.get('password') as string,
    }

    const { error } = await supabase.auth.signInWithPassword(data)

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/', 'layout')
    return { success: true }
}

const ALLOWED_PUBLIC_ROLES = new Set(['user', 'rider', 'errand_worker', 'driver'])

export async function signup(formData: FormData) {
    const supabase = await createClient()

    const rawRole = (formData.get('role') as string) || 'user'
    const safeRole = ALLOWED_PUBLIC_ROLES.has(rawRole) ? rawRole : 'user'

    const data = {
        email: formData.get('email') as string,
        password: formData.get('password') as string,
        full_name: formData.get('fullName') as string,
        phone: formData.get('phone') as string,
        role: safeRole,
    }

    const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
            data: {
                full_name: data.full_name,
                phone: data.phone,
                role: data.role,
            },
            emailRedirectTo: `${getBaseUrl()}/auth/callback`,
        },
    })

    if (error) {
        return { error: error.message }
    }

    if (authData?.user) {
        await supabase.from('profiles').upsert({
            id: authData.user.id,
            email: data.email,
            full_name: data.full_name,
            phone: data.phone,
            role: data.role,
            is_admin: false,
        }, { onConflict: 'id' })
    }

    revalidatePath('/', 'layout')
    return { success: true }
}

export async function signOut() {
    const supabase = await createClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/', 'layout')
    redirect('/')
}

export async function forgotPassword(formData: FormData) {
    const supabase = await createClient()
    const email = formData.get('email') as string

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${getBaseUrl()}/auth/callback?next=/reset-password`,
    })

    if (error) {
        return { error: error.message }
    }

    return { success: 'Reset link sent! Check your email.' }
}

export async function updatePassword(formData: FormData) {
    const supabase = await createClient()
    const password = formData.get('password') as string

    const { error } = await supabase.auth.updateUser({
        password: password,
    })

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/', 'layout')
    return { success: 'Password updated successfully!' }
}
