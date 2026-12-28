// The addresses the app uses for accounts. These three values are public, so they are safe here.
// While supabaseUrl is empty, accounts are off and the game works as it did before: no sign-up, nothing sent.
// Fill it in by hand, or run: node supabase/make-config.js (it reads .env).
window.MathsConfig = { supabaseUrl: 'https://tyiugvpbfswcweojxqhj.supabase.co', supabaseKey: 'sb_publishable_S4NgAVhSvWESVtPavXd2ig_tAcHTHhA', vapidPublicKey: 'BDmerWs1ScaW-iZEcmWIm_1AEatLQLKfK8GTg2q-eabCkqmTFF0XK8pCzjDWA2H3XWwyrlxO-GxVE-9BCsjLyJQ' };
// Set this to false to hide the leaderboard in the iPhone and iPad app only. The website and the Android app keep it.
window.MathsConfig.iphoneLeaderboard = true;
// Races in the iPhone and iPad app only. Apple rates an app 13+ when it has frequent contests, and races can be played at any time.
window.MathsConfig.iphoneRaces = false;
// Set this to false to leave the brain puzzles out. The website follows at once. Installed phone apps carry their own copy of this file, so they need a new build.
// To turn them off everywhere at once, run supabase/switches/puzzles-off.sql instead.
window.MathsConfig.brainPuzzles = true;
// true means a grown-up must sign up before a child can start a quiz. Each kind of app has its own switch.
// With accounts off (an empty supabaseUrl above), nobody is ever asked.
window.MathsConfig.webSignUpFirst = true;
window.MathsConfig.androidSignUpFirst = true;
window.MathsConfig.iphoneSignUpFirst = false;
// Where the read-aloud voice comes from (api/voice.py). Leave it empty and the app reads with the device's own voice.
window.MathsConfig.voiceUrl = 'https://mathsride.com/api/voice';
