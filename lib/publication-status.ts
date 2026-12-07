import {cache} from 'react';
import {createClient} from '@supabase/supabase-js';
import {SUPABASE_PUBLIC_URL, SUPABASE_PUBLIC_KEY} from './supabase/public-config';

export type PublicationStatus = {
  speakers: boolean;
  abstracts: boolean;
};

export const getPublicationStatus = cache(async (): Promise<PublicationStatus> => {
  const db = createClient(SUPABASE_PUBLIC_URL, SUPABASE_PUBLIC_KEY, {
    auth: {persistSession: false, autoRefreshToken: false},
    global: {fetch: (input, init) => fetch(input, {...init, next: {revalidate: 60}})}
  });
  const [speakers, abstracts] = await Promise.all([
    db.from('speakers').select('id').eq('published', true).limit(1),
    db.from('public_abstracts').select('id').limit(1)
  ]);
  return {
    speakers: Boolean(speakers.data?.length),
    abstracts: Boolean(abstracts.data?.length)
  };
});
