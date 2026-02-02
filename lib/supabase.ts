import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hnkyfkbuzhiviiipbnym.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhua3lma2J1emhpdmlpaXBibnltIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk4MDIxNTAsImV4cCI6MjA4NTM3ODE1MH0.Kq05iSNIZLpKBBaIDlkC4V-cBVsdDlaRNZSI9winWhw';

export const supabase = createClient(supabaseUrl, supabaseKey);