# Bilgon shop app

Stock, price aur sales ki app. Phone aur computer dono par install hoti hai.

## 1. Config

`config.js` mein `bilgon-shop` Firebase project ka config bhara hua hai. App kholte hi login screen aayegi.

## 2. Firebase setup

Saara kaam **bilgon-shop** project mein karo. Attendace project (factory aur attendance app) ke rules mat chhedo.

1. **Authentication > Sign-in method** mein Email/Password on karo.
2. **Authentication > Users** mein har insaan ka email aur password add karo.
3. **Firestore Database** banao: production mode, location Mumbai (asia-south1).
4. `firestore.rules` file mein `owner@example.com` aur `papa@example.com` ki jagah asli emails likho (chhote letters mein). Poora text **Firestore > Rules** mein paste karke Publish karo.

Config online dikhna normal hai. Data ko rules aur login bachate hain, isliye step 4 mat chhodo. List mein jo email hai, use sab kuch dikhta hai, buy price bhi.

## 3. Online daalo

**Netlify:** https://app.netlify.com/drop par yeh poora folder drag karo.

**GitHub Pages:** nayi repository mein saari files upload karo, phir Settings > Pages > Deploy from branch > main.

Folder ke andar ki files ko sabse upar rakho, `index.html` kisi aur folder ke andar na ho.

## 4. Phone mein install karo

- **Android:** link Chrome mein kholo > menu > Add to Home screen > Install.
- **iPhone:** link Safari mein kholo > Share > Add to Home Screen.
- **Computer:** Chrome mein address bar ka install icon dabao.

APK chahiye to apna live link https://www.pwabuilder.com par daalo aur Android package download karo.

## Backup

App mein neeche "Download backup" hai. Restore backup ki purani values wapas likhta hai, isliye chalti shop mein sirf zaroorat par karo.

## Files

| File | Kaam |
|---|---|
| `index.html` | Poori app |
| `config.js` | Shop ka naam aur Firebase config |
| `backend.js` | Data save, login, backup |
| `firestore.rules` | Kaun data dekh sakta hai |
| `manifest.webmanifest`, `sw.js`, `icons/` | Phone par install aur offline |
| `lib/` | Firebase library, ise mat badlo |

Logo badalna ho to `icons/` mein same naam aur size ki PNG daal do.
