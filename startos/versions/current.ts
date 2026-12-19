import { VersionInfo } from '@start9labs/start-sdk'

const upstreamReleaseNotes =
  '[1.58.0](https://git.warppool.org/dvb-projekt/dvb-WarpPool/releases/tag/v1.58.0)'

export const current = VersionInfo.of({
  version: '1.58.0:0',
  releaseNotes: {
    en_US: `Updated dvb-WarpPool to 1.58.0.

- New action Reset Two-Factor Login: if both the authenticator app and the recovery codes are lost, the pool switches the admin's two-factor login off at its next start; the admin password stays the same.
- The self-signed Stratum TLS certificate now contains the server's LAN names and addresses, so firmware that checks the host name accepts the .local name and the IP address. The key fingerprint that miners pin stays the same.
- A LAN address that goes away no longer restarts the pool; a new one restarts it once.
- Saving the IPC fee delta under Admin → Bitcoin Core no longer changes the template source.
- A miner set to one of the pool's IPv6 addresses written in another form (fd00::0059 instead of fd00::59) now counts as mining here.
- The Devices page shows dvb-WarpTune's verdicts on silent core groups (requires dvb-WarpTune 1.58.0).
- The instructions now say that Bitcoin IPC is off after installation and what switching it on gains.

Upstream release notes: ${upstreamReleaseNotes}`,
    es_ES: `dvb-WarpPool se ha actualizado a la versión 1.58.0.

- Nueva acción «Restablecer la autenticación de dos factores»: si se han perdido tanto la app de autenticación como los códigos de recuperación, el pool desactiva la autenticación de dos factores del administrador en su siguiente arranque; la contraseña de administrador no cambia.
- El certificado TLS autofirmado de Stratum incluye ahora los nombres y las direcciones del servidor en la red local, de modo que el firmware que comprueba el nombre de host acepta el nombre .local y la dirección IP. La huella de la clave que fijan los mineros sigue siendo la misma.
- Si desaparece una dirección de la red local, el pool ya no se reinicia; una dirección nueva lo reinicia una sola vez.
- Guardar el delta de comisión de IPC en Admin → Bitcoin Core ya no cambia la fuente de plantillas de bloque.
- Un minero configurado con una de las direcciones IPv6 del pool escrita de otra forma (fd00::0059 en lugar de fd00::59) ahora se cuenta como minero de este pool.
- La página «Dispositivos» muestra los veredictos de dvb-WarpTune sobre los grupos de núcleos en silencio (requiere dvb-WarpTune 1.58.0).
- Las instrucciones indican ahora que Bitcoin IPC está desactivado tras la instalación y qué se gana al activarlo.

Notas de la versión original: ${upstreamReleaseNotes}`,
    de_DE: `dvb-WarpPool wurde auf 1.58.0 aktualisiert.

- Neue Aktion „Zwei-Faktor-Anmeldung zurücksetzen“: Sind Authenticator-App und Wiederherstellungscodes beide verloren, schaltet der Pool beim nächsten Start die Zwei-Faktor-Anmeldung des Admins ab; das Admin-Passwort bleibt gleich.
- Das selbstsignierte Stratum-TLS-Zertifikat enthält jetzt die LAN-Namen und -Adressen des Servers, sodass Firmware, die den Hostnamen prüft, den .local-Namen und die IP-Adresse akzeptiert. Der Schlüssel-Fingerabdruck, den Miner pinnen, bleibt gleich.
- Fällt eine LAN-Adresse weg, startet der Pool nicht mehr neu; eine neue Adresse startet ihn einmal neu.
- Das Speichern des IPC-Gebühren-Deltas unter Admin → Bitcoin Core ändert die Template-Quelle nicht mehr.
- Ein Miner, der auf eine IPv6-Adresse des Pools in anderer Schreibweise eingestellt ist (fd00::0059 statt fd00::59), zählt jetzt als Miner dieses Pools.
- Die Seite „Geräte“ zeigt die Urteile von dvb-WarpTune über stumme Kerngruppen (benötigt dvb-WarpTune 1.58.0).
- Die Anleitung erklärt jetzt, dass Bitcoin IPC nach der Installation aus ist und was das Einschalten bringt.

Upstream-Versionshinweise: ${upstreamReleaseNotes}`,
    pl_PL: `Zaktualizowano dvb-WarpPool do wersji 1.58.0.

- Nowa akcja „Zresetuj uwierzytelnianie dwuskładnikowe”: jeśli utracono zarówno aplikację uwierzytelniającą, jak i kody odzyskiwania, pool przy następnym uruchomieniu wyłącza uwierzytelnianie dwuskładnikowe administratora; hasło administratora pozostaje bez zmian.
- Samopodpisany certyfikat TLS dla Stratum zawiera teraz nazwy i adresy serwera w sieci lokalnej, dzięki czemu firmware sprawdzający nazwę hosta akceptuje nazwę .local i adres IP. Odcisk klucza przypięty w koparkach pozostaje bez zmian.
- Zniknięcie adresu w sieci lokalnej nie powoduje już ponownego uruchomienia poola; nowy adres uruchamia go ponownie jeden raz.
- Zapisanie delty opłaty IPC w Admin → Bitcoin Core nie zmienia już źródła szablonów bloków.
- Koparka ustawiona na jeden z adresów IPv6 poola zapisany w innej postaci (fd00::0059 zamiast fd00::59) jest teraz liczona jako kopiąca w tym poolu.
- Strona Devices pokazuje werdykty dvb-WarpTune dotyczące milczących grup rdzeni (wymaga dvb-WarpTune 1.58.0).
- Instrukcja informuje teraz, że połączenie Bitcoin IPC jest po instalacji wyłączone, i wyjaśnia, co daje jego włączenie.

Informacje o wydaniach projektu: ${upstreamReleaseNotes}`,
    fr_FR: `dvb-WarpPool a été mis à jour vers la version 1.58.0.

- Nouvelle action « Réinitialiser l'authentification à deux facteurs » : si l'application d'authentification et les codes de récupération sont tous deux perdus, le pool désactive l'authentification à deux facteurs de l'administrateur à son prochain démarrage ; le mot de passe administrateur reste le même.
- Le certificat TLS Stratum autosigné contient désormais les noms et adresses du serveur sur le réseau local : un firmware qui vérifie le nom d'hôte accepte ainsi le nom .local et l'adresse IP. L'empreinte de clé épinglée par les mineurs reste la même.
- La disparition d'une adresse du réseau local ne redémarre plus le pool ; une nouvelle adresse le redémarre une seule fois.
- Enregistrer le delta de frais IPC sous Admin → Bitcoin Core ne modifie plus la source des modèles de bloc.
- Un mineur configuré sur l'une des adresses IPv6 du pool écrite sous une autre forme (fd00::0059 au lieu de fd00::59) est désormais compté parmi les mineurs de ce pool.
- La page « Appareils » affiche les verdicts de dvb-WarpTune sur les groupes de cœurs silencieux (nécessite dvb-WarpTune 1.58.0).
- Les instructions indiquent désormais que Bitcoin IPC est désactivé après l'installation et ce qu'apporte son activation.

Notes de publication du projet : ${upstreamReleaseNotes}`,
  },
  migrations: {
    // 1.58.0 changes neither the database nor config.toml.
    up: async () => {},
    down: async () => {},
  },
})
