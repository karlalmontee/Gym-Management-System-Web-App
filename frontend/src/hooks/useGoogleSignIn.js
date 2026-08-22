import { useCallback, useEffect, useRef, useState } from 'react'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

/**
 * Hook to initialize Google Identity Services and trigger sign-in.
 * Re-initializes on every mount so SPA navigation doesn't break it.
 * @param {function} onSuccess - Called with the credential (id_token) on success
 * @param {function} onError - Called with error message on failure
 */
export function useGoogleSignIn(onSuccess, onError) {
  const onSuccessRef = useRef(onSuccess)
  const onErrorRef = useRef(onError)
  const [gisReady, setGisReady] = useState(false)
  const mountedRef = useRef(true)

  useEffect(() => { onSuccessRef.current = onSuccess }, [onSuccess])
  useEffect(() => { onErrorRef.current = onError }, [onError])

  useEffect(() => {
    mountedRef.current = true
    if (!GOOGLE_CLIENT_ID) return

    function initGIS() {
      if (!mountedRef.current) return
      if (!window.google?.accounts?.id) return false

      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            if (response.credential) {
              onSuccessRef.current?.(response.credential)
            } else {
              onErrorRef.current?.('Google sign-in failed. No credential received.')
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        })
        if (mountedRef.current) setGisReady(true)
      } catch (e) {
        console.error('GIS init error:', e)
      }
      return true
    }

    if (initGIS()) return

    // Poll until the GIS script loads
    const interval = setInterval(() => {
      if (initGIS()) clearInterval(interval)
    }, 250)
    const timeout = setTimeout(() => clearInterval(interval), 20000)

    return () => {
      mountedRef.current = false
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, []) // Re-runs on each mount (component remount on navigation)

  const triggerGoogleSignIn = useCallback(() => {
    if (!GOOGLE_CLIENT_ID) {
      onErrorRef.current?.('Google Client ID is not configured. Please set VITE_GOOGLE_CLIENT_ID in your .env file.')
      return
    }

    // If GIS hasn't loaded yet, try to load it now
    if (!window.google?.accounts?.id) {
      // Try loading the script dynamically as a last resort
      if (!document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
        const script = document.createElement('script')
        script.src = 'https://accounts.google.com/gsi/client'
        script.onload = () => {
          onErrorRef.current?.('Google Sign-In just loaded. Please click the Google button again.')
        }
        document.head.appendChild(script)
      } else {
        onErrorRef.current?.('Google Sign-In is still loading. Please wait a moment and try again.')
      }
      return
    }

    // Re-initialize before prompting to ensure fresh callback refs
    try {
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) {
            onSuccessRef.current?.(response.credential)
          } else {
            onErrorRef.current?.('Google sign-in failed. No credential received.')
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
      })
    } catch (e) {
      console.error('GIS re-init error:', e)
      onErrorRef.current?.('Google Sign-In configuration error. Please check your Google Client ID and authorized origins.')
      return
    }

    // Use One Tap prompt
    window.google.accounts.id.prompt((notification) => {
      if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
        const reason = notification.getNotDisplayedReason?.() || notification.getSkippedReason?.() || ''
        // If origin is not allowed or opt_out_or_no_session, show a helpful message
        if (reason === 'opt_out_or_no_session' || reason === 'unregistered_origin') {
          onErrorRef.current?.('Google Sign-In is not available. Please ensure your domain is registered in the Google Cloud Console for this Client ID.')
          return
        }
        // One Tap was blocked/skipped — open the standard Google popup
        // by creating a temporary visible button and clicking it
        const container = document.createElement('div')
        container.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:99999;'
        document.body.appendChild(container)

        window.google.accounts.id.renderButton(container, {
          type: 'standard',
          size: 'large',
          theme: 'outline',
          text: 'signin_with',
        })

        // Click the rendered button automatically
        setTimeout(() => {
          const btn = container.querySelector('[role="button"]')
            || container.querySelector('div[aria-labelledby]')
            || container.querySelector('iframe')
          if (btn) {
            btn.click()
          }
          // Clean up after a delay
          setTimeout(() => {
            if (container.parentNode) container.parentNode.removeChild(container)
          }, 1000)
        }, 100)
      }
    })
  }, [])

  return { triggerGoogleSignIn, isAvailable: !!GOOGLE_CLIENT_ID }
}

export default useGoogleSignIn
