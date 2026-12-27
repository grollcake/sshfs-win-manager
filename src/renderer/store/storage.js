import { app } from 'electron'
import Store from 'electron-store'

const STATE_KEY = 'state'
const RETRY_INTERVAL = 100
const MAX_RETRIES = 100

/**
 * Storage for the persisted state. Every process has its own copy of the Vuex
 * store, but they all share one file. Only the main process writes to it, as it
 * applies every mutation anyway. Concurrent writes fail on Windows (EPERM) and
 * may overwrite newer data.
 */
export default function createStorage () {
  const file = new Store({ name: 'vuex' })

  if (process.type === 'renderer') {
    return {
      get: key => file.get(key),
      set () {},
      delete () {}
    }
  }

  let retryTimer = null
  let unsavedState = null

  const save = (state, retries = MAX_RETRIES) => {
    clearTimeout(retryTimer)

    try {
      file.set(STATE_KEY, state)

      unsavedState = null
    } catch (error) {
      // Other programs, like an antivirus, may lock the file for a moment
      unsavedState = state

      if (retries > 0) {
        retryTimer = setTimeout(() => save(state, retries - 1), RETRY_INTERVAL)
      } else {
        console.error('Unable to save the settings:', error)
      }
    }
  }

  app.on('will-quit', () => {
    if (unsavedState) {
      save(unsavedState, 0)
    }
  })

  return {
    get: key => file.get(key),

    // vuex-electron also writes a test key on startup, which isn't needed
    set (key, value) {
      if (key === STATE_KEY) {
        save(value)
      }
    },

    delete () {}
  }
}
