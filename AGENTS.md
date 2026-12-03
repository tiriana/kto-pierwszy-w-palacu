# Zasady projektu

## UI

Przesuwanie layoutu jest niedopuszczalne: żaden element nie może zmieniać wysokości ani pozycji w trakcie gry. Dynamiczną treść (dziennik, wyniki symulacji, pytania) trzymaj w kontenerze o stałej wysokości z własnym przewijaniem, rezerwuj miejsce na tekst, który pojawia się i znika, a nowe panele dodawaj na końcu kolumny, żeby ich wzrost nikogo nie przesuwał.
