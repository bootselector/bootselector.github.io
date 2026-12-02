// アイコン定義（必要に応じてファイル名・パスを調整してください）
const ICON_BASE_URL = 'https://bootselector.github.io/icon/';
const POINT_ICONS = {
  SE: `${ICON_BASE_URL}se.png`,
  S: `${ICON_BASE_URL}s.png`,
  E: `${ICON_BASE_URL}e.png`,
  B: `${ICON_BASE_URL}b.png`,
};
const MOUNTAIN_ICON = `${ICON_BASE_URL}banner.png`;

function applyGeoJsonStyle(map, geojsonUrl) {
  const isMountainFile = geojsonUrl.includes('mountain');

  map.data.setStyle((feature) => {
    const geomType = feature.getGeometry().getType();
    const name = feature.getProperty('name') || '';
    const desc = feature.getProperty('description') || '';

    if (geomType === 'Point') {
      let iconUrl = POINT_ICONS[name];
      if (!iconUrl && (isMountainFile || desc !== '')) {
        iconUrl = MOUNTAIN_ICON;
      }
      return {
        icon: iconUrl ? { url: iconUrl } : undefined,
      };
    }

    if (geomType === 'LineString') {
      return {
        strokeColor: '#FF0000',
        strokeOpacity: 0.45,
        strokeWeight: 3,
      };
    }

    return {};
  });
}

function loadRouteGeoJson(map, routeName) {
  const url = `../geojson/${routeName}.geojson`;
  applyGeoJsonStyle(map, url);
  map.data.loadGeoJson(url);
}

// クリック時に name / description を InfoWindow で表示する例
function initDataLayerEvents(map) {
  const infoWindow = new google.maps.InfoWindow();

  map.data.addListener('click', (event) => {
    const name = event.feature.getProperty('name') || '';
    const desc = event.feature.getProperty('description') || '';
    if (!name && !desc) return;

    const content = `<div><strong>${name}</strong>${desc ? `<div>${desc}</div>` : ''}</div>`;
    infoWindow.setContent(content);
    infoWindow.setPosition(event.latLng);
    infoWindow.open(map);
  });
}