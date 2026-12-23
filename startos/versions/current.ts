import { VersionInfo } from '@start9labs/start-sdk'

const upstreamReleaseNotes =
  '[1.59.0](https://git.warppool.org/dvb-projekt/dvb-WarpPool/releases/tag/v1.59.0)'

export const current = VersionInfo.of({
  version: '1.59.0:0',
  releaseNotes: {
    en_US: `Updated dvb-WarpPool to 1.59.0, a security release. Updating is recommended.

- Security: closes the findings of an external review. The release notes linked below list them.
- API tokens with the scope read no longer reach the admin API. A script that reads /api/admin/* needs an admin token.
- With the Devices tab hidden, /metrics gives the figures of individual miners only with a read token.
- The times of a time-of-use tariff can have their own time zone: Admin → Profile offers your browser's ("Use … now"). If you entered the times in UTC so far, change them to local time after setting the zone.
- The energy display can count every device in the house, not only the miners on this pool (Admin → Profile, off by default).
- Numbers and dates follow the language of the page, and every page fits a phone screen.

Upstream release notes: ${upstreamReleaseNotes}`,
    es_ES: `dvb-WarpPool se ha actualizado a la versión 1.59.0, una versión de seguridad. Se recomienda actualizar.

- Seguridad: corrige los hallazgos de una revisión externa. Se detallan en las notas de la versión enlazadas abajo.
- Los tokens de API con el permiso read ya no acceden a la API de administración. Un script que lea /api/admin/* necesita un token admin.
- Con la pestaña «Dispositivos» oculta, /metrics solo muestra los datos de cada minero con un token read.
- Las franjas de una tarifa horaria pueden tener su propia zona horaria: Admin → Perfil ofrece la de tu navegador («Usar … ahora»). Si hasta ahora introducías las horas en UTC, cámbialas a la hora local después de fijar la zona.
- El consumo de energía puede incluir todos los dispositivos de la casa, no solo los mineros de este pool (Admin → Perfil, desactivado de forma predeterminada).
- Los números y las fechas siguen el idioma de la página, y todas las páginas caben en la pantalla de un móvil.

Notas de la versión original: ${upstreamReleaseNotes}`,
    de_DE: `dvb-WarpPool wurde auf 1.59.0 aktualisiert, ein Sicherheits-Release. Das Update wird empfohlen.

- Sicherheit: Die Funde einer externen Prüfung sind behoben. Die unten verlinkten Versionshinweise führen sie auf.
- API-Tokens mit dem Recht read erreichen die Admin-API nicht mehr. Ein Skript, das /api/admin/* liest, braucht einen admin-Token.
- Ist der Tab „Geräte“ ausgeblendet, gibt /metrics die Werte einzelner Miner nur noch mit einem read-Token aus.
- Die Zeiten eines zeitvariablen Tarifs können eine eigene Zeitzone haben: Admin → Profil bietet die deines Browsers an („… jetzt verwenden“). Hast du die Zeiten bisher in UTC eingetragen, stelle sie nach dem Setzen der Zeitzone auf Ortszeit um.
- Die Energieanzeige kann alle Geräte im Haus zählen, nicht nur die Miner an diesem Pool (Admin → Profil, standardmäßig aus).
- Zahlen und Datumsangaben folgen der Sprache der Seite, und jede Seite passt auf den Handybildschirm.

Upstream-Versionshinweise: ${upstreamReleaseNotes}`,
    pl_PL: `Zaktualizowano dvb-WarpPool do wersji 1.59.0. To wydanie bezpieczeństwa, aktualizacja jest zalecana.

- Bezpieczeństwo: usunięto problemy wykryte podczas zewnętrznego przeglądu. Ich lista znajduje się w informacjach o wydaniu, do których link jest poniżej.
- Tokeny API z uprawnieniem read nie mają już dostępu do API administratora. Skrypt odczytujący /api/admin/* potrzebuje tokenu admin.
- Gdy karta Devices jest ukryta, /metrics podaje dane poszczególnych koparek tylko z tokenem read.
- Godziny taryfy strefowej mogą mieć własną strefę czasową: Admin → Profile proponuje strefę przeglądarki („Use … now”). Jeśli godziny były dotąd wpisane w UTC, po ustawieniu strefy zmień je na czas lokalny.
- Wskazania energii mogą obejmować wszystkie urządzenia w domu, a nie tylko koparki tej puli (Admin → Profile, domyślnie wyłączone).
- Liczby i daty są zapisywane zgodnie z językiem strony, a każda strona mieści się na ekranie telefonu.

Informacje o wydaniach projektu: ${upstreamReleaseNotes}`,
    fr_FR: `dvb-WarpPool a été mis à jour vers la version 1.59.0, une version de sécurité. La mise à jour est recommandée.

- Sécurité : les problèmes relevés par un audit externe sont corrigés. Les notes de publication en lien ci-dessous les détaillent.
- Les jetons d'API de portée read n'accèdent plus à l'API d'administration. Un script qui lit /api/admin/* a besoin d'un jeton admin.
- Quand l'onglet « Appareils » est masqué, /metrics ne donne les valeurs de chaque mineur qu'avec un jeton read.
- Les plages d'un tarif horaire peuvent avoir leur propre fuseau horaire : Admin → Profil propose celui de votre navigateur (« Utiliser … maintenant »). Si vous saisissiez jusqu'ici les heures en UTC, passez-les en heure locale après avoir défini le fuseau.
- L'affichage de l'énergie peut compter tous les appareils de la maison, et pas seulement les mineurs de ce pool (Admin → Profil, désactivé par défaut).
- Les nombres et les dates suivent la langue de la page, et chaque page tient sur l'écran d'un téléphone.

Notes de publication du projet : ${upstreamReleaseNotes}`,
  },
  migrations: {
    // 1.59.0 changes neither the database schema nor existing keys in config.toml.
    up: async () => {},
    down: async () => {},
  },
})
