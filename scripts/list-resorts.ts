/**
 * Quick script to list all resorts
 */
import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import { join } from 'path'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function listResorts() {
  console.log('\n🏔️  Available Resorts\n')
  
  const { data, error } = await supabase
    .from('resorts')
    .select('id, name, slug')
    .order('created_at', { ascending: false })
  
  if (error) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
  
  if (!data || data.length === 0) {
    console.log('No resorts found. Create one first with: npx tsx scripts/create-resort.ts')
    return
  }
  
  data.forEach((resort, idx) => {
    console.log(`${idx + 1}. ${resort.name}`)
    console.log(`   Slug: ${resort.slug}`)
    console.log(`   ID:   ${resort.id}`)
    console.log('')
  })
}

listResorts()




