# TNT Games

Dostlarla brauzerdə oyun platforması: Şahmat, Şaşki, Nərd, Domino Telefon 3D, 8 Ball Bilyard, Son Kart və Okey.

**Oyna:** https://tanat97.github.io/TNT-Games/

## İmkanlar
- Pulsuz qeydiyyat: ad, soyad, təkrarsız nikneym, e-poçt. Qeydiyyatsız oynamaq mümkün deyil.
- Hər oyunda ayrıca səviyyə (XP) və reytinq (Elo), ümumi və oyun üzrə reytinq cədvəlləri.
- Profil: məlumatları, e-poçtu, şifrəni dəyişmək, profil şəkli əlavə etmək / dəyişmək.
- Dostluq: nikneymlə axtarış, dostluq sorğusu, qəbul / rədd, onlayn status.
- Oyuna dost dəvəti: oyunun öz dəvət linki ilə yanaşı, "Dosta dəvət et" düyməsi dosta platformada bildiriş göndərir.

## Quruluş
| Fayl | Nə edir |
|---|---|
| `index.html` | Platformanın səhifəsi və dizaynı |
| `app.js` | Qeydiyyat, profil, dostluq, dəvət, reytinq (Firebase) |
| `tnt.js` | Oyunlarla platforma arasında körpü (nəticə və otaq xəbərləri) |
| `firebase-config.js` | Firebase layihəsinin veb açarı (gizli deyil) |
| `firestore.rules` | Verilənlər bazasının təhlükəsizlik qaydaları (Firebase konsolunda dərc olunub) |
| `sahmat/`, `sashki/`, `nerd/`, `domino/`, `bilyard/`, `kart/`, `okey/` | Oyunlar |

Yeni oyun əlavə etmək üçün: oyunu ayrıca qovluğa qoyun, sonuna `<script src="../tnt.js"></script>` əlavə edin, oyun bitəndə `TNT.report('id', {result, mode, level})`, onlayn otaq yarananda `TNT.room('#KOD')` çağırın, sonra `tnt.js`-dəki `GAMES` siyahısına və `app.js`-dəki `cover()` funksiyasına əlavə edin.
