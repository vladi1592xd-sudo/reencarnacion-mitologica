# MAP-01 — continuidad técnica

Rama: mapa-exploracion-map01. Código: 69ef14a7c89676f75bb9be1359e81f84304a116c

Mapa SVG centrado en coordenadas del juego, costa existente, ruta persistente, zoom y escala. Partidas antiguas conservan distancia; no se reconstruyen pasos previos. Verificaciones estructurales: {"routeBeforePosition":true,"blockedBeforeRoute":true,"legacyMigration":true,"newGame":true,"mapScale":true,"storage":true}

Pendiente: pruebas reales navegador móvil, rendimiento, marcadores de hallazgos, publicación main y consolidación del respaldo maestro integral. No se modifican combate ni catálogo.

## MAP-01.04
Marcadores de hallazgo activo y hogar, distancia y rumbo incluso fuera del mapa, actualización tras acciones SHIA. Cinco comprobaciones estructurales: {"finding":true,"home":true,"refresh":true,"distance":true,"finite":true}. Commit 9cc12cc24fc91218721f95dcd2f647e98ed47a05. Botín de combate y pruebas de navegador pendientes; no publicado.

## MAP-01.05
Botín persistente en mapa, actualización al recoger, tolerancia a rutas vacías o puntos inválidos y listado de lugares bajo demanda. Commit 4a3724a843e9c4c7cfce94e754c45fc1da330831. Pruebas reales y medición de rendimiento pendientes. Sin publicación.
