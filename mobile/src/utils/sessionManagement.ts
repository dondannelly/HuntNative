import { supabase } from '../lib/supabase/client'
import { SkiSession } from '../types'

/**
 * Gets or creates a ski session for today
 */
export async function getOrCreateSession(userId: string, resortId: string): Promise<string | null> {
  try {
    // Use the database function to get or create session
    const { data, error } = await supabase.rpc('get_or_create_session', {
      p_user_id: userId,
      p_resort_id: resortId,
    })

    if (error) {
      console.error('Error getting/creating session:', error)
      return null
    }

    return data as string
  } catch (err) {
    console.error('Error getting/creating session:', err)
    return null
  }
}

/**
 * Gets the active session for a user and resort
 */
export async function getActiveSession(userId: string, resortId: string): Promise<SkiSession | null> {
  try {
    const { data, error } = await supabase
      .from('ski_sessions')
      .select('*')
      .eq('user_id', userId)
      .eq('resort_id', resortId)
      .eq('session_date', new Date().toISOString().split('T')[0])
      .eq('is_active', true)
      .maybeSingle()

    if (error) {
      console.error('Error getting active session:', error)
      return null
    }

    return data as SkiSession | null
  } catch (err) {
    console.error('Error getting active session:', err)
    return null
  }
}

/**
 * Ends a ski session
 */
export async function endSession(sessionId: string, userId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('ski_sessions')
      .update({
        is_active: false,
        ended_at: new Date().toISOString(),
      })
      .eq('id', sessionId)
      .eq('user_id', userId)

    if (error) {
      console.error('Error ending session:', error)
      return false
    }

    return true
  } catch (err) {
    console.error('Error ending session:', err)
    return false
  }
}



