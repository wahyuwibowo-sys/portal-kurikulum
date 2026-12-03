# Security Specification — Portal Kurikulum Sekolah

## 1. Data Invariants
1. **Default-Deny Catch-All**: Semua path yang tidak didefinisikan secara eksplisit ditolak (`allow read, write: if false`).
2. **Verified Bootstrapped Admin + RBAC**: Hanya admin terverifikasi (`request.auth.token.email_verified == true` dan email `wahyu.wibowo@smkn1sidayu.sch.id` atau dokumen terdaftar pada `/admins/{request.auth.uid}`) yang diizinkan menulis ke `/portalConfig`, `/categories`, dan `/apps`.
3. **Referential Integrity**: Setiap dokumen `/apps/{appId}` wajib mereferensikan `categoryId` yang benar-benar ada di `/categories/{categoryId}` (`exists(...)`) saat pembuatan maupun pembaruan.
4. **Immutable Ownership & Temporal Integrity**: Field `id`, `createdBy`, dan `createdAt` tidak dapat diubah setelah dokumen dibuat; `createdAt` saat create dan `updatedAt` saat create/update wajib sama dengan `request.time` (server timestamp).
5. **No Shadow Fields & Strict Bounds**: Semua koleksi memeriksa `keys().hasAll(...) && keys().hasOnly(...)` saat create, `affectedKeys().hasOnly(...)` saat update, serta batas panjang string dan format ID (`^[a-zA-Z0-9_\\-]+$`).
6. **PII Isolation & Query Enforcement**: `/admins/{adminId}` berisi `email` sehingga hanya dapat dibaca (`get`) oleh pemilik UID atau bootstrapped admin, dan `list` dilarang (`if false`). Koleksi publik `/categories` dan `/apps` mewajibkan `resource.data.isPublic == true` pada `allow list` tanpa `get()`/`exists()`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write to Apps**: User anonim/unauthenticated mengirim `setDoc('/apps/app-1', ...)` -> ditolak karena `!isAdmin()`.
2. **Unverified Email Admin Spoof**: User dengan email `wahyu.wibowo@smkn1sidayu.sch.id` namun `email_verified: false` mencoba menulis ke `/portalConfig/identity` -> ditolak oleh `request.auth.token.email_verified == true`.
3. **Non-Admin Signed-In User Write**: Guru dengan akun Google terverifikasi biasa mencoba membuat dokumen di `/categories/cat-x` -> ditolak karena bukan admin.
4. **Self-Assigned Admin Escalation**: User biasa mencoba `setDoc('/admins/' + uid, { role: 'admin', ... })` -> ditolak karena hanya `isBootstrappedAdmin()` yang boleh menulis `/admins`.
5. **PII Blanket Read on Admins**: User biasa mencoba `getDoc('/admins/other-uid')` atau `getDocs('/admins')` -> ditolak oleh isolasi PII dan `allow list: if false`.
6. **Shadow / Ghost Field Injection**: Admin mencoba `setDoc('/apps/app-1', { ..., extraFlag: true })` -> ditolak oleh `keys().hasOnly(...)`.
7. **ID Poisoning**: Admin mencoba `setDoc('/apps/' + 'a'.repeat(300), ...)` atau ID mengandung spasi/karakter ilegal -> ditolak oleh `isValidId()`.
8. **Orphaned App Write (Missing Category)**: Admin membuat `/apps/app-1` dengan `categoryId: 'cat-nonexistent'` -> ditolak oleh `exists(/databases/$(database)/documents/categories/$(incoming().categoryId))`.
9. **Client Timestamp Forgery**: Admin mengirim `createdAt: new Date(0)` atau `updatedAt: new Date('2099-01-01')` -> ditolak oleh `incoming().createdAt == request.time` / `incoming().updatedAt == request.time`.
10. **Immutable Field Tampering**: Admin mencoba mengubah `createdBy` atau `createdAt` atau `id` saat `update` pada `/apps/app-1` -> ditolak oleh `affectedKeys().hasOnly(...)` dan immutability check.
11. **Invalid URL Protocol (XSS URI)**: Admin mengirim `url: 'javascript:alert(1)'` pada `/apps/app-1` -> ditolak oleh `data.url.matches('^https?://.+')`.
12. **Unscoped List Query on Apps/Categories**: Klien mencoba `getDocs(collection(db, 'apps'))` tanpa filter `where('isPublic', '==', true)` -> ditolak karena `allow list: if existing().isPublic == true;` gagal mengevaluasi query yang tidak dibatasi.
