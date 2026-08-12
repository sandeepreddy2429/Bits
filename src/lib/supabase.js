import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://sfrwkwfinyvymnqfiknl.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNmcndrd2Zpbnl2eW1ucWZpa25sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5ODA2MTYsImV4cCI6MjA5MzU1NjYxNn0.q0U4tkrxhDtWMTmTC_euEDxKfI8SoFlpkY8I0Nkfvfs'

export const supabase = createClient(supabaseUrl, supabaseKey)
