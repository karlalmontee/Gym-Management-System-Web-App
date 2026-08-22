import { useCallback, useRef } from 'react'
import { signInWithPopup, signInWithCredential, linkWithCredential, GoogleAuthProvider, OAuthProvider } from 'firebase/auth'
import { auth, googleProvider, facebookProvider } from '../config/firebase'

/**
 * Hook for Firebase authentication (Google + Facebook).
 * Returns Firebase ID token that the backend can verify.
 * Handles auto-linking when the same email exists with a different provider.
 * @param {function} onSuccess - Called with (idToken, provider) on success
 * @param {function} onError - Called with error message on failure
 */
export function useFirebaseAuth(onSuccess, onError) {
  const onSuccessRef = useRef(onSuccess)
  const onErrorRef = useRef(onError)
  onSuccessRef.current = onSuccess
  onErrorRef.current = onError

  const signInWithGoogle = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider)
      const idToken = await result.user.getIdToken()
      onSuccessRef.current?.(idToken, 'google')
    } catch (error) {
      console.error('Google sign-in error:', error)
      if (error.code === 'auth/popup-closed-by-user') return
      if (error.code === 'auth/cancelled-popup-request') return

      // Handle case where email exists with Facebook — auto-link
      if (error.code === 'auth/account-exists-with-different-credential') {
        try {
          const pendingCred = GoogleAuthProvider.credentialFromError(error)
          // Sign in with Facebook first (existing provider), then link Google
          const fbResult = await signInWithPopup(auth, facebookProvider)
          if (pendingCred) {
            await linkWithCredential(fbResult.user, pendingCred)
          }
          const idToken = await fbResult.user.getIdToken()
          onSuccessRef.current?.(idToken, 'google')
          return
        } catch (linkError) {
          console.error('Account linking error:', linkError)
          onErrorRef.current?.('An account already exists with this email. Try signing in with Facebook instead.')
          return
        }
      }

      onErrorRef.current?.(error.message || 'Google sign-in failed.')
    }
  }, [])

  const signInWithFacebook = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, facebookProvider)
      const idToken = await result.user.getIdToken()
      onSuccessRef.current?.(idToken, 'facebook')
    } catch (error) {
      console.error('Facebook sign-in error:', error)
      if (error.code === 'auth/popup-closed-by-user') return
      if (error.code === 'auth/cancelled-popup-request') return

      // Handle case where email exists with Google — auto-link
      if (error.code === 'auth/account-exists-with-different-credential') {
        try {
          // Get the pending Facebook credential from the error
          const pendingCred = OAuthProvider.credentialFromError(error)
          
          // Sign in with Google first (the existing provider)
          const googleResult = await signInWithPopup(auth, googleProvider)
          
          // Link the Facebook credential to the existing Google account
          if (pendingCred) {
            await linkWithCredential(googleResult.user, pendingCred)
          }
          
          // Get the ID token and continue
          const idToken = await googleResult.user.getIdToken()
          onSuccessRef.current?.(idToken, 'facebook')
          return
        } catch (linkError) {
          console.error('Account linking error:', linkError)
          onErrorRef.current?.('An account already exists with this email. Try signing in with Google instead.')
          return
        }
      }

      onErrorRef.current?.(error.message || 'Facebook sign-in failed.')
    }
  }, [])

  return {
    signInWithGoogle,
    signInWithFacebook,
  }
}

export default useFirebaseAuth
