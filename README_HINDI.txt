NEXA - SETUP GUIDE

1) config.js kholen.
2) Supabase Dashboard > Project Settings > API me jayen.
3) Project URL ko SUPABASE_URL me paste karein.
4) Publishable key (ya legacy anon public key) ko SUPABASE_ANON_KEY me paste karein.
   IMPORTANT: service_role / secret key kabhi yahan na dalein aur kisi ko share na karein.

5) Is folder ko HTTPS hosting par upload karein. GitHub Pages ek free option hai.
   GitHub par naya public repository banayein, is folder ki files upload karein,
   Settings > Pages > Deploy from a branch > main / root select karein.
   Hosting URL milne ke baad dono Android phones par Chrome me kholen.
6) Chrome menu (3 dots) > Install app ya Add to Home screen.

LOGIN:
Dono phones par pehle se banaye gaye do Supabase Auth email/password accounts se login karein.

DATABASE / SECURITY:
- App aapke pehle banaye public.messages aur private chat-photos bucket ko use karta hai.
- Messages ke liye RLS policies aur allowed_users membership zaroori hai.
- Storage ke liye aapki INSERT/SELECT policies zaroori hain.
- Supabase Realtime publication me public.messages enabled hona chahiye.

IMPORTANT SECURITY CHECK BEFORE USING:
Aapke allowed_users table me dono user IDs hone chahiye.
Supabase SQL Editor me check:
select count(*) from public.allowed_users;
Expected: 2

Messages par SELECT aur INSERT policies sirf allowed_users members ko allow karni chahiye.
Storage policies sirf chat-photos bucket aur allowed_users members ko allow karein.
Public bucket OFF rakhein.

LIMITATIONS:
- Yeh starter PWA hai, Play Store APK nahi.
- Photo limit app me 5 MB hai.
- Supabase free quotas / inactivity pause apply hote hain.
- Browser notifications, end-to-end encryption, typing status aur calls is starter me included nahi hain.
- Supabase dashboard me project URL aur public/publishable key hi client me use karein; secret/service_role key nahi.
